import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { adminApi } from '../lib/adminApi';

interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  permissions: Record<string, Record<string, boolean>>;
}

interface AdminAuthContextType {
  admin: AdminUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (category: string, action: string) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

export const AdminAuthProvider = ({ children }: { children: ReactNode }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      adminApi.getMe()
        .then(setAdmin)
        .catch(() => localStorage.removeItem('adminToken'))
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const { token, admin: adminData } = await adminApi.login(email, password);
    localStorage.setItem('adminToken', token);
    setAdmin(adminData);
  };

  const logout = async () => {
    try {
      await adminApi.logout();
    } finally {
      localStorage.removeItem('adminToken');
      setAdmin(null);
    }
  };

  const hasPermission = (category: string, action: string) => {
    if (!admin) return false;
    return admin.permissions?.[category]?.[action] ?? false;
  };

  return (
    <AdminAuthContext.Provider value={{ admin, isLoading, login, logout, hasPermission }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return context;
};
