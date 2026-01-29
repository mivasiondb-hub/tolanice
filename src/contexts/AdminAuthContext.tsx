import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AdminPermissions {
  users: { view: boolean; edit: boolean; delete: boolean; ban: boolean; verify: boolean };
  content: { view: boolean; edit: boolean; delete: boolean; moderate: boolean };
  reports: { view: boolean; resolve: boolean };
  analytics: { view: boolean; export: boolean };
  settings: { view: boolean; edit: boolean };
  admins: { view: boolean; create: boolean; edit: boolean; delete: boolean };
}

interface Admin {
  id: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'moderator' | 'support_admin' | 'analytics_admin';
  permissions: AdminPermissions;
}

interface AdminAuthContextType {
  admin: Admin | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (category: keyof AdminPermissions, action: string) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const AdminAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('adminToken'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const validateSession = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/api/admin/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.ok) {
          const data = await res.json();
          setAdmin(data);
        } else {
          localStorage.removeItem('adminToken');
          setToken(null);
        }
      } catch {
        localStorage.removeItem('adminToken');
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    validateSession();
  }, [token]);

  const login = async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Login failed');
    }

    const data = await res.json();
    localStorage.setItem('adminToken', data.token);
    setToken(data.token);
    setAdmin(data.admin);
  };

  const logout = async () => {
    if (token) {
      try {
        await fetch(`${API_URL}/api/admin/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch {}
    }
    localStorage.removeItem('adminToken');
    setToken(null);
    setAdmin(null);
  };

  const hasPermission = (category: keyof AdminPermissions, action: string): boolean => {
    if (!admin) return false;
    return admin.permissions?.[category]?.[action as keyof AdminPermissions[typeof category]] ?? false;
  };

  return (
    <AdminAuthContext.Provider value={{ admin, token, isLoading, login, logout, hasPermission }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return context;
};
