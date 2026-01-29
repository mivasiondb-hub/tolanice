const API_BASE = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin`;
console.log('Admin API Base URL:', API_BASE);

const getToken = () => localStorage.getItem('adminToken');

const headers = () => ({
  'Content-Type': 'application/json',
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {})
});

const handleResponse = async (res: Response) => {
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    console.error('API Error:', { status: res.status, error });
    throw new Error(error.error || 'Request failed');
  }
  return res.json();
};

export const adminApi = {
  // Auth
  login: (email: string, password: string) => {
    console.log('Admin API Login:', { url: `${API_BASE}/auth/login`, email });
    return fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    }).then(handleResponse);
  },

  logout: () =>
    fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: headers()
    }).then(handleResponse),

  getMe: () =>
    fetch(`${API_BASE}/auth/me`, { headers: headers() }).then(handleResponse),

  // Dashboard
  getStats: () =>
    fetch(`${API_BASE}/dashboard/stats`, { headers: headers() }).then(handleResponse),

  // Users
  getUsers: (params: Record<string, string>) =>
    fetch(`${API_BASE}/users?${new URLSearchParams(params)}`, { headers: headers() }).then(handleResponse),

  getUser: (id: string) =>
    fetch(`${API_BASE}/users/${id}`, { headers: headers() }).then(handleResponse),

  updateUser: (id: string, data: Record<string, unknown>) =>
    fetch(`${API_BASE}/users/${id}`, {
      method: 'PATCH',
      headers: headers(),
      body: JSON.stringify(data)
    }).then(handleResponse),

  deleteUser: (id: string) =>
    fetch(`${API_BASE}/users/${id}`, {
      method: 'DELETE',
      headers: headers()
    }).then(handleResponse),

  banUser: (id: string, reason: string, duration?: number) =>
    fetch(`${API_BASE}/users/${id}/ban`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ reason, duration })
    }).then(handleResponse),

  unbanUser: (id: string) =>
    fetch(`${API_BASE}/users/${id}/unban`, {
      method: 'POST',
      headers: headers()
    }).then(handleResponse),

  // Posts
  getPosts: (params: Record<string, string>) =>
    fetch(`${API_BASE}/posts?${new URLSearchParams(params)}`, { headers: headers() }).then(handleResponse),

  deletePost: (id: string) =>
    fetch(`${API_BASE}/posts/${id}`, {
      method: 'DELETE',
      headers: headers()
    }).then(handleResponse),

  // Reports
  getReports: (params: Record<string, string>) =>
    fetch(`${API_BASE}/reports?${new URLSearchParams(params)}`, { headers: headers() }).then(handleResponse),

  resolveReport: (id: string, action: string, notes: string) =>
    fetch(`${API_BASE}/reports/${id}/resolve`, {
      method: 'PATCH',
      headers: headers(),
      body: JSON.stringify({ action, notes })
    }).then(handleResponse),

  dismissReport: (id: string, notes: string) =>
    fetch(`${API_BASE}/reports/${id}/dismiss`, {
      method: 'PATCH',
      headers: headers(),
      body: JSON.stringify({ notes })
    }).then(handleResponse),

  replyToReport: (id: string, message: string) =>
    fetch(`${API_BASE}/reports/${id}/reply`, {
      method: 'PATCH',
      headers: headers(),
      body: JSON.stringify({ message })
    }).then(handleResponse),

  // Admins
  getAdmins: () =>
    fetch(`${API_BASE}/admins`, { headers: headers() }).then(handleResponse),

  createAdmin: (data: { email: string; password: string; displayName: string; role: string }) =>
    fetch(`${API_BASE}/admins`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(data)
    }).then(handleResponse),

  deleteAdmin: (id: string) =>
    fetch(`${API_BASE}/admins/${id}`, {
      method: 'DELETE',
      headers: headers()
    }).then(handleResponse),

  // Audit Logs
  getAuditLogs: (params: Record<string, string>) =>
    fetch(`${API_BASE}/audit-logs?${new URLSearchParams(params)}`, { headers: headers() }).then(handleResponse)
};
