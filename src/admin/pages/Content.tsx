import { useEffect, useState } from 'react';
import { adminApi } from '../lib/adminApi';
import { useAdminAuth } from '../contexts/AdminAuthContext';

interface Post {
  _id: string;
  caption: string;
  user: { username: string; displayName: string; avatar?: string };
  mediaUrl?: string;
  type: string;
  location?: string;
  createdAt: string;
  likes: string[] | number;
  comments: any[] | number;
}

const Content = () => {
  const { hasPermission } = useAdminAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ show: boolean; postId: string | null; postUser: string }>({
    show: false,
    postId: null,
    postUser: ''
  });
  const [successModal, setSuccessModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });
  const [errorModal, setErrorModal] = useState<{ show: boolean; message: string }>({
    show: false,
    message: ''
  });

  const loadPosts = async () => {
    try {
      const data = await adminApi.getPosts({ page: page.toString(), limit: '20' });
      setPosts(data.posts || []);
      if (data.pagination) {
        setTotalPages(data.pagination.pages);
        setTotal(data.pagination.total);
      }
      setError(null);
    } catch (err: any) {
      console.error('Content error:', err);
      setError(err.message || 'Failed to load content');
    }
  };

  useEffect(() => {
    if (hasPermission('content', 'view')) {
      setLoading(true);
      loadPosts().finally(() => setLoading(false));
    } else {
      setLoading(false);
      setError('You do not have permission to view content');
    }
  }, [hasPermission, page]);

  // Auto-refresh every 30 seconds to show new posts
  useEffect(() => {
    if (!hasPermission('content', 'view')) return;
    
    const interval = setInterval(() => {
      loadPosts(); // Silently refresh without loading state
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [hasPermission, page]);

  const handleDeletePost = async () => {
    if (!hasPermission('content', 'delete') || !deleteModal.postId) return;
    
    const postId = deleteModal.postId;
    setDeleting(postId);
    setDeleteModal({ show: false, postId: null, postUser: '' });

    try {
      await adminApi.deletePost(postId);
      setPosts(posts.filter(p => p._id !== postId));
      setSuccessModal({ 
        show: true, 
        message: 'Post deleted successfully' 
      });
      setTimeout(() => setSuccessModal({ show: false, message: '' }), 3000);
    } catch (error: any) {
      console.error('Failed to delete post:', error);
      setErrorModal({ 
        show: true, 
        message: error.message || 'Failed to delete post. Please try again.' 
      });
    } finally {
      setDeleting(null);
    }
  };

  const filteredPosts = posts.filter(p => 
    (p.caption || '').toLowerCase().includes(search.toLowerCase()) ||
    p.user.username.toLowerCase().includes(search.toLowerCase())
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
        <h2 className="text-2xl font-bold text-white">Content Moderation</h2>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search posts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={() => {
              setLoading(true);
              loadPosts().finally(() => setLoading(false));
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2"
            title="Refresh content list"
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
            <h3 className="text-xl font-bold text-white mb-4">Delete Post?</h3>
            <p className="text-slate-300 mb-2">
              Are you sure you want to delete this post by <span className="font-semibold text-white">{deleteModal.postUser}</span>?
            </p>
            <p className="text-slate-400 text-sm mb-6">
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDeletePost}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
              >
                Delete Post
              </button>
              <button
                onClick={() => setDeleteModal({ show: false, postId: null, postUser: '' })}
                className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {filteredPosts.map((post) => {
          const likeCount = Array.isArray(post.likes) ? post.likes.length : post.likes;
          const commentCount = Array.isArray(post.comments) ? post.comments.length : post.comments;
          
          return (
            <div key={post._id} className="bg-slate-800 rounded-lg overflow-hidden flex flex-col hover:ring-2 hover:ring-blue-500 transition-all">
              {/* Media Preview - Smaller */}
              {post.mediaUrl && (
                <div className="relative aspect-square bg-slate-900">
                  {post.type === 'video' || post.type === 'reel' ? (
                    <video 
                      src={post.mediaUrl} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img 
                      src={post.mediaUrl} 
                      alt="Post media" 
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute top-1.5 right-1.5">
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-black/70 text-white rounded capitalize">
                      {post.type}
                    </span>
                  </div>
                </div>
              )}
              
              {/* Post Info - Compact */}
              <div className="p-2.5 flex-1 flex flex-col">
                {/* User Info - Smaller */}
                <div className="flex items-center gap-1.5 mb-2">
                  {post.user.avatar ? (
                    <img 
                      src={post.user.avatar} 
                      alt={post.user.displayName}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-white text-[10px]">
                      {post.user.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-xs truncate">{post.user.displayName}</p>
                    <p className="text-slate-400 text-[10px] truncate">@{post.user.username}</p>
                  </div>
                </div>
                
                {/* Caption - Single line */}
                {post.caption && (
                  <p className="text-slate-300 text-xs mb-1.5 line-clamp-1">{post.caption}</p>
                )}
                
                {/* Stats - Compact */}
                <div className="flex items-center gap-2 text-slate-400 text-[10px] mb-2">
                  <span>❤️ {likeCount}</span>
                  <span>💬 {commentCount}</span>
                  <span className="ml-auto">{new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </div>
                
                {/* Actions - Smaller button */}
                {hasPermission('content', 'delete') && (
                  <button
                    onClick={() => setDeleteModal({ 
                      show: true, 
                      postId: post._id, 
                      postUser: post.user.displayName 
                    })}
                    disabled={deleting === post._id}
                    className="w-full px-2 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded transition-colors text-xs font-medium"
                  >
                    {deleting === post._id ? 'Deleting...' : 'Delete'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredPosts.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          No posts found
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-slate-800 rounded-lg px-6 py-4">
          <div className="text-slate-400 text-sm">
            Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} posts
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

export default Content;
