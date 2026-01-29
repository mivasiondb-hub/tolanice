import { useEffect, useState } from 'react';
import { adminApi } from '../lib/adminApi';
import { useAdminAuth } from '../contexts/AdminAuthContext';

interface User {
  _id: string;
  username: string;
  email: string;
  displayName: string;
  isVerified: boolean;
  isBanned: boolean;
  createdAt: string;
  lastActive: string;
}

const Users = () => {
  const { hasPermission } = useAdminAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [banModal, setBanModal] = useState<{ show: boolean; userId: string | null; username: string }>({
    show: false,
    userId: null,
    username: ''
  });
  const [unbanModal, setUnbanModal] = useState<{ show: boolean; userId: string | null; username: string }>({
    show: false,
    userId: null,
    username: ''
  });
  const [successModal, setSuccessModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });
  const [errorModal, setErrorModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });
  const [banReason, setBanReason] = useState('');
  const [banDuration, setBanDuration] = useState<number | ''>('');

  const loadUsers = async () => {
    try {
      const data = await adminApi.getUsers({ page: page.toString(), limit: '20' });
      setUsers(data.users || []);
      if (data.pagination) {
        setTotalPages(data.pagination.pages);
        setTotal(data.pagination.total);
      }
      setError(null);
    } catch (err: any) {
      console.error('Users error:', err);
      setError(err.message || 'Failed to load users');
    }
  };

  useEffect(() => {
    if (hasPermission('users', 'view')) {
      setLoading(true);
      loadUsers().finally(() => setLoading(false));
    } else {
      setLoading(false);
      setError('You do not have permission to view users');
    }
  }, [hasPermission, page]);

  const handleBanUser = async () => {
    if (!hasPermission('users', 'ban') || !banModal.userId) return;
    if (!banReason.trim()) {
      setErrorModal({ 
        show: true, 
        message: 'Please provide a reason for the ban' 
      });
      return;
    }

    const userId = banModal.userId;
    const username = banModal.username;
    
    // Optimistic update - update UI immediately
    setUsers(prevUsers => 
      prevUsers.map(u => 
        u._id === userId 
          ? { ...u, isBanned: true }
          : u
      )
    );
    
    // Close modal and show success immediately
    setBanModal({ show: false, userId: null, username: '' });
    setBanReason('');
    setBanDuration('');
    setSuccessModal({ 
      show: true, 
      message: `${username} has been banned successfully` 
    });
    setTimeout(() => setSuccessModal({ show: false, message: '' }), 3000);

    // Make API call in background
    try {
      await adminApi.banUser(userId, banReason, banDuration || undefined);
      // Silently refresh to ensure data is in sync
      await loadUsers();
    } catch (error: any) {
      console.error('Failed to ban user:', error);
      // Revert optimistic update on error
      await loadUsers();
      setErrorModal({ 
        show: true, 
        message: error.message || 'Failed to ban user. Please try again.' 
      });
    }
  };

  const handleUnbanUser = async () => {
    if (!hasPermission('users', 'ban') || !unbanModal.userId) return;
    
    const userId = unbanModal.userId;
    const username = unbanModal.username;
    
    // Optimistic update - update UI immediately
    setUsers(prevUsers => 
      prevUsers.map(u => 
        u._id === userId 
          ? { ...u, isBanned: false }
          : u
      )
    );
    
    // Close modal and show success immediately
    setUnbanModal({ show: false, userId: null, username: '' });
    setSuccessModal({ 
      show: true, 
      message: `${username} has been unbanned successfully` 
    });
    setTimeout(() => setSuccessModal({ show: false, message: '' }), 3000);

    // Make API call in background
    try {
      await adminApi.unbanUser(userId);
      // Silently refresh to ensure data is in sync
      await loadUsers();
    } catch (error: any) {
      console.error('Failed to unban user:', error);
      // Revert optimistic update on error
      await loadUsers();
      setErrorModal({ 
        show: true, 
        message: error.message || 'Failed to unban user. The user may already be unbanned. Please refresh.' 
      });
    }
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.displayName.toLowerCase().includes(search.toLowerCase())
  );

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
        <h2 className="text-2xl font-bold text-white">Users</h2>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={() => {
              setLoading(true);
              loadUsers().finally(() => setLoading(false));
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2"
            title="Refresh user list"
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

      {/* Unban Confirmation Modal */}
      {unbanModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4">Unban User</h3>
            <p className="text-slate-300 mb-6">
              Are you sure you want to unban <span className="font-semibold text-white">{unbanModal.username}</span>? 
              They will be able to access their account immediately.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleUnbanUser}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
              >
                Yes, Unban
              </button>
              <button
                onClick={() => setUnbanModal({ show: false, userId: null, username: '' })}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ban Modal */}
      {banModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-4">Ban User: {banModal.username}</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Reason for Ban *
                </label>
                
                {/* Quick Select Reasons */}
                <div className="mb-3">
                  <p className="text-xs text-slate-400 mb-2">Quick select common violations:</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Spam or misleading content',
                      'Harassment or bullying',
                      'Hate speech or discrimination',
                      'Inappropriate or explicit content',
                      'Impersonation',
                      'Sharing private information',
                      'Violence or threats',
                      'Scam or fraud',
                      'Copyright violation',
                      'Multiple policy violations'
                    ].map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setBanReason(reason)}
                        className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                          banReason === reason
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }`}
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Select a reason above or type your own..."
                  rows={3}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Ban Duration (days)
                </label>
                
                {/* Quick Select Durations */}
                <div className="mb-3">
                  <p className="text-xs text-slate-400 mb-2">Quick select duration:</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: '1 day', value: 1 },
                      { label: '3 days', value: 3 },
                      { label: '7 days', value: 7 },
                      { label: '14 days', value: 14 },
                      { label: '30 days', value: 30 },
                      { label: 'Permanent', value: 0 }
                    ].map((duration) => (
                      <button
                        key={duration.label}
                        type="button"
                        onClick={() => setBanDuration(duration.value === 0 ? '' : duration.value)}
                        className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                          (duration.value === 0 && banDuration === '') || banDuration === duration.value
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }`}
                      >
                        {duration.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="number"
                  value={banDuration}
                  onChange={(e) => setBanDuration(e.target.value ? parseInt(e.target.value) : '')}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Or enter custom number of days"
                  min="1"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Leave empty for permanent ban, or specify number of days
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleBanUser}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                >
                  Confirm Ban
                </button>
                <button
                  onClick={() => {
                    setBanModal({ show: false, userId: null, username: '' });
                    setBanReason('');
                    setBanDuration('');
                  }}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Joined</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {filteredUsers.map((user) => (
                <tr key={user._id} className="hover:bg-slate-700/50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-white">{user.displayName}</div>
                      <div className="text-sm text-slate-400">@{user.username}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-2">
                      {user.isVerified && (
                        <span className="px-2 py-1 text-xs font-medium bg-green-600/20 text-green-400 rounded">
                          Verified
                        </span>
                      )}
                      {user.isBanned && (
                        <span className="px-2 py-1 text-xs font-medium bg-red-600/20 text-red-400 rounded">
                          Banned
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-300">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {hasPermission('users', 'ban') && (
                      user.isBanned ? (
                        <button
                          onClick={() => setUnbanModal({ show: true, userId: user._id, username: user.username })}
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
                        >
                          Unban
                        </button>
                      ) : (
                        <button
                          onClick={() => setBanModal({ show: true, userId: user._id, username: user.username })}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                        >
                          Ban
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          No users found
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-slate-800 rounded-lg px-6 py-4">
          <div className="text-slate-400 text-sm">
            Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} users
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              Previous
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-10 h-10 rounded-lg transition-colors ${
                      page === pageNum
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
