import { useEffect, useState } from 'react';
import { adminApi } from '../lib/adminApi';
import { useAdminAuth } from '../contexts/AdminAuthContext';

interface Admin {
  _id: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

const Admins = () => {
  const { hasPermission } = useAdminAuth();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ show: boolean; adminId: string | null; adminName: string }>({
    show: false,
    adminId: null,
    adminName: ''
  });
  const [successModal, setSuccessModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });
  const [errorModal, setErrorModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    displayName: '',
    role: 'moderator'
  });

  useEffect(() => {
    if (hasPermission('admins', 'view')) {
      loadAdmins();
    } else {
      setLoading(false);
      setError('You do not have permission to view admins');
    }
  }, [hasPermission]);

  const loadAdmins = () => {
    setError(null);
    adminApi.getAdmins()
      .then(setAdmins)
      .catch((err) => {
        console.error('Admins error:', err);
        setError(err.message || 'Failed to load admins');
      })
      .finally(() => setLoading(false));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('admins', 'create')) return;
    
    try {
      await adminApi.createAdmin(formData);
      setShowCreateForm(false);
      setFormData({ email: '', password: '', displayName: '', role: 'moderator' });
      loadAdmins();
      setSuccessModal({ 
        show: true, 
        message: 'Admin created successfully' 
      });
      setTimeout(() => setSuccessModal({ show: false, message: '' }), 3000);
    } catch (error: any) {
      console.error('Failed to create admin:', error);
      setErrorModal({ 
        show: true, 
        message: error.message || 'Failed to create admin. Please try again.' 
      });
    }
  };

  const handleDelete = async () => {
    if (!hasPermission('admins', 'delete') || !deleteModal.adminId) return;
    
    const adminId = deleteModal.adminId;
    setDeleting(adminId);
    setDeleteModal({ show: false, adminId: null, adminName: '' });
    
    try {
      await adminApi.deleteAdmin(adminId);
      setAdmins(admins.filter(a => a._id !== adminId));
      setSuccessModal({ 
        show: true, 
        message: 'Admin deleted successfully' 
      });
      setTimeout(() => setSuccessModal({ show: false, message: '' }), 3000);
    } catch (error: any) {
      console.error('Failed to delete admin:', error);
      setErrorModal({ 
        show: true, 
        message: error.message || 'Failed to delete admin. Please try again.' 
      });
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Admin Management</h2>
        <div className="flex items-center gap-3">
          {hasPermission('admins', 'create') && (
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              {showCreateForm ? 'Cancel' : 'Create Admin'}
            </button>
          )}
          <button
            onClick={() => {
              setLoading(true);
              loadAdmins();
            }}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors flex items-center gap-2"
            title="Refresh admin list"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Success Modal */}
      {successModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-8 max-w-sm w-full text-center animate-scale-in">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Success!</h3>
            <p className="text-slate-300">{successModal.message}</p>
          </div>
        </div>
      )}

      {/* Error Modal */}
      {errorModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-8 max-w-sm w-full text-center">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Error</h3>
            <p className="text-slate-300 mb-6">{errorModal.message}</p>
            <button
              onClick={() => setErrorModal({ show: false, message: '' })}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4">Delete Admin?</h3>
            <p className="text-slate-300 mb-2">
              Are you sure you want to delete <span className="font-semibold text-white">{deleteModal.adminName}</span>?
            </p>
            <p className="text-slate-400 text-sm mb-6">
              This action cannot be undone. The admin will lose all access immediately.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
              >
                Delete Admin
              </button>
              <button
                onClick={() => setDeleteModal({ show: false, adminId: null, adminName: '' })}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateForm && (
        <form onSubmit={handleCreate} className="bg-slate-800 rounded-lg p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Display Name</label>
            <input
              type="text"
              required
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Role</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="moderator">Moderator</option>
              <option value="support_admin">Support Admin</option>
              <option value="analytics_admin">Analytics Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Create Admin
          </button>
        </form>
      )}

      <div className="bg-slate-800 rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase">Admin</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase">Last Login</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {admins.map((admin) => (
              <tr key={admin._id} className="hover:bg-slate-700/50">
                <td className="px-6 py-4">
                  <div>
                    <div className="text-sm font-medium text-white">{admin.displayName}</div>
                    <div className="text-sm text-slate-400">{admin.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 text-xs font-medium bg-blue-600/20 text-blue-400 rounded capitalize">
                    {admin.role.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 text-xs font-medium rounded ${
                    admin.isActive 
                      ? 'bg-green-600/20 text-green-400' 
                      : 'bg-red-600/20 text-red-400'
                  }`}>
                    {admin.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-slate-300">
                  {admin.lastLogin ? new Date(admin.lastLogin).toLocaleDateString() : 'Never'}
                </td>
                <td className="px-6 py-4">
                  {hasPermission('admins', 'delete') && (
                    <button
                      onClick={() => setDeleteModal({ 
                        show: true, 
                        adminId: admin._id, 
                        adminName: admin.displayName 
                      })}
                      disabled={deleting === admin._id}
                      className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded transition-colors text-sm"
                    >
                      {deleting === admin._id ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Admins;
