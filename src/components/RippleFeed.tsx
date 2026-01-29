import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MoreHorizontal, Trash2, Flag, EyeOff, Link, Edit2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { useLikePost, useSavePost, useDeletePost, Post } from "@/hooks/usePosts";
import { useCurrentUser } from "@/contexts/UserContext";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import ReportModal from "./ReportModal";

interface RippleFeedProps {
  posts: Post[];
  onOpenShare: (post: Post) => void;
  onOpenComments: (post: Post, index: number) => void;
}

const RippleFeed = ({ posts, onOpenShare, onOpenComments }: RippleFeedProps) => {
  const { currentUser, setCurrentUser } = useCurrentUser();
  const navigate = useNavigate();
  const likeMutation = useLikePost();
  const saveMutation = useSavePost();
  const deleteMutation = useDeletePost();
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
  const [localLikes, setLocalLikes] = useState<Set<string>>(new Set());
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportPost, setReportPost] = useState<Post | null>(null);
  
  // Delete countdown state
  const [deleteConfirmPostId, setDeleteConfirmPostId] = useState<string | null>(null);
  const [deleteCountdown, setDeleteCountdown] = useState(5);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  // Handle countdown timer
  useEffect(() => {
    if (deleteConfirmPostId && deleteCountdown > 0) {
      countdownRef.current = setTimeout(() => {
        setDeleteCountdown(prev => prev - 1);
      }, 1000);
    } else if (deleteConfirmPostId && deleteCountdown === 0) {
      // Execute delete when countdown reaches 0
      handleConfirmDelete(deleteConfirmPostId);
    }
    
    return () => {
      if (countdownRef.current) {
        clearTimeout(countdownRef.current);
      }
    };
  }, [deleteConfirmPostId, deleteCountdown]);

  const handleConfirmDelete = (postId: string) => {
    deleteMutation.mutate(postId, {
      onSuccess: () => {
        toast.success("Gossip deleted! 🗑️");
        setDeleteConfirmPostId(null);
        setDeleteCountdown(5);
        setMenuPostId(null);
      },
      onError: () => {
        toast.error("Failed to delete gossip");
        setDeleteConfirmPostId(null);
        setDeleteCountdown(5);
      }
    });
  };

  const handleCancelDelete = () => {
    if (countdownRef.current) {
      clearTimeout(countdownRef.current);
    }
    setDeleteConfirmPostId(null);
    setDeleteCountdown(5);
    toast.success("Delete cancelled");
  };

  const handleStartDelete = (postId: string) => {
    setMenuPostId(null);
    setDeleteConfirmPostId(postId);
    setDeleteCountdown(5);
  };

  const handleLike = (post: Post, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;
    
    const isCurrentlyLiked = post.likes?.includes(currentUser._id) || localLikes.has(post._id);
    
    // Toggle local like state
    setLocalLikes(prev => {
      const newSet = new Set(prev);
      if (isCurrentlyLiked) {
        newSet.delete(post._id);
      } else {
        newSet.add(post._id);
      }
      return newSet;
    });
    
    likeMutation.mutate({ postId: post._id, userId: currentUser._id });
  };

  const handleSave = (post: Post, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;
    saveMutation.mutate(
      { postId: post._id, userId: currentUser._id },
      {
        onSuccess: (data) => {
          if (currentUser) {
            const updatedSavedPosts = data.saved
              ? [...(currentUser.savedPosts || []), post._id]
              : (currentUser.savedPosts || []).filter((id) => id !== post._id);
            setCurrentUser({ ...currentUser, savedPosts: updatedSavedPosts });
          }
          toast.success(data.saved ? "Saved! 🔖" : "Removed from saved");
        },
      }
    );
  };

  const handleCopyLink = (postId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
    toast.success("Link copied!");
    setMenuPostId(null);
  };

  const handleReport = (post: Post) => {
    setReportPost(post);
    setShowReportModal(true);
    setMenuPostId(null);
  };

  // Generate gradient for posts
  const getGradient = (index: number) => {
    const gradients = [
      'linear-gradient(135deg, #667eea, #764ba2)',
      'linear-gradient(135deg, #f093fb, #f5576c)',
      'linear-gradient(135deg, #4facfe, #00f2fe)',
      'linear-gradient(135deg, #43e97b, #38f9d7)',
      'linear-gradient(135deg, #fa709a, #fee140)',
      'linear-gradient(135deg, #a8edea, #fed6e3)',
    ];
    return gradients[index % gradients.length];
  };

  // Check if post is liked (from server data or local state)
  const isPostLiked = (post: Post) => {
    if (!currentUser) return false;
    const serverLiked = post.likes?.includes(currentUser._id);
    const localToggled = localLikes.has(post._id);
    // XOR logic: if server says liked and we toggled, it's now unliked, and vice versa
    return serverLiked ? !localToggled : localToggled;
  };

  if (posts.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">No posts yet</p>
      </div>
    );
  }

  return (
    <div className="ripple-feed-container">
      <style>{`
        .ripple-feed-container {
          min-height: 100vh;
          overflow-x: hidden;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          padding: 16px;
          padding-top: 70px;
          padding-bottom: 100px;
          background: hsl(var(--background));
        }
        
        .post-card {
          background: hsl(var(--card));
          border-radius: 24px;
          margin-bottom: 20px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          transform: translateY(0);
          transition: all 0.3s ease;
          position: relative;
          border: 1px solid hsl(var(--border));
        }
        
        .post-card:active {
          transform: scale(0.98);
        }
        
        .post-header {
          padding: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .avatar {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 18px;
          object-fit: cover;
        }
        
        .post-info {
          flex: 1;
        }
        
        .username {
          font-weight: 600;
          font-size: 15px;
          color: hsl(var(--foreground));
        }
        
        .timestamp {
          font-size: 12px;
          color: hsl(var(--muted-foreground));
        }
        
        .post-content {
          padding: 0 16px 12px 16px;
          font-size: 14px;
          line-height: 1.5;
          color: hsl(var(--foreground));
        }
        
        .post-media {
          position: relative;
          overflow: hidden;
          background: hsl(var(--secondary));
          aspect-ratio: 1;
        }
        
        .media-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.6s ease;
        }
        
        .post-card:hover .media-img {
          transform: scale(1.02);
        }
        
        .ripple-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: radial-gradient(circle at center, transparent 0%, rgba(139, 92, 246, 0.2) 100%);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
        }
        
        .post-card:active .ripple-overlay {
          opacity: 1;
        }
        
        .engagement-bar {
          display: flex;
          justify-content: space-around;
          padding: 16px;
          border-top: 1px solid hsl(var(--border));
        }
        
        .engage-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          background: none;
          border: none;
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
        }
        
        .engage-icon {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        
        .ripple-btn .engage-icon {
          background: linear-gradient(135deg, #8b5cf6, #a855f7);
        }
        
        .expand-btn .engage-icon {
          background: linear-gradient(135deg, #ec4899, #f472b6);
        }
        
        .connect-btn .engage-icon {
          background: linear-gradient(135deg, #3b82f6, #60a5fa);
        }
        
        .save-btn .engage-icon {
          background: linear-gradient(135deg, #10b981, #34d399);
        }
        
        .engage-btn:active .engage-icon {
          transform: scale(0.85);
        }
        
        .engage-label {
          font-size: 10px;
          font-weight: 600;
          color: hsl(var(--muted-foreground));
        }
        
        .ripple-count {
          position: absolute;
          top: -4px;
          right: -4px;
          background: #ef4444;
          color: white;
          border-radius: 10px;
          padding: 2px 6px;
          font-size: 10px;
          font-weight: bold;
          min-width: 18px;
          text-align: center;
        }
        
        .expanded-content {
          max-height: 0;
          overflow: hidden;
          transition: max-height 0.5s cubic-bezier(0.4, 0, 0.2, 1);
          background: hsl(var(--secondary));
        }
        
        .expanded-content.active {
          max-height: 500px;
        }
        
        .expanded-inner {
          padding: 16px;
        }
        
        .thread-item {
          background: hsl(var(--card));
          padding: 12px;
          border-radius: 12px;
          margin-bottom: 8px;
          border-left: 3px solid #8b5cf6;
        }
        
        .thread-author {
          font-weight: 600;
          color: #8b5cf6;
          margin-bottom: 4px;
          font-size: 13px;
        }
        
        .thread-text {
          color: hsl(var(--muted-foreground));
          font-size: 13px;
          line-height: 1.4;
        }
      `}</style>

      {posts.map((post, index) => {
        const isLiked = isPostLiked(post);
        const isSaved = currentUser?.savedPosts?.includes(post._id) || false;
        const isExpanded = expandedPosts.has(post._id);
        const gradient = getGradient(index);
        const hasMedia = post.mediaUrl && !post.mediaUrl.includes('gossip.png');
        const isOwnPost = post.user._id === currentUser?._id;

        return (
          <motion.div
            key={post._id}
            className="post-card"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            {/* Header */}
            <div 
              className="post-header"
              onClick={() => navigate(`/profile/${post.user._id}`)}
            >
              <img
                src={post.user.avatar}
                alt={post.user.username}
                className="avatar"
                style={{ background: gradient }}
              />
              <div className="post-info">
                <div className="username">{post.user.displayName || post.user.username}</div>
                <div className="timestamp">
                  {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                </div>
              </div>
              <button 
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuPostId(menuPostId === post._id ? null : post._id);
                }}
              >
                <MoreHorizontal className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Post Menu */}
            <AnimatePresence>
              {menuPostId === post._id && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-4 top-16 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden min-w-[180px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => handleCopyLink(post._id)}
                    className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary transition-colors text-foreground text-sm"
                  >
                    <Link className="w-4 h-4" />
                    Copy link
                  </button>
                  {isOwnPost ? (
                    <>
                      <button
                        onClick={() => {
                          setMenuPostId(null);
                          navigate(`/post/${post._id}?edit=true`);
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary transition-colors text-foreground text-sm"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit gossip
                      </button>
                      <button
                        onClick={() => setDeleteConfirmPostId(post._id)}
                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary transition-colors text-red-400 text-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete gossip
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleReport(post)}
                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary transition-colors text-foreground text-sm"
                      >
                        <Flag className="w-4 h-4" />
                        Report
                      </button>
                      <button
                        onClick={() => {
                          toast.success("Gossip hidden");
                          setMenuPostId(null);
                        }}
                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary transition-colors text-foreground text-sm"
                      >
                        <EyeOff className="w-4 h-4" />
                        Hide gossip
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Content */}
            {post.caption && (
              <div className="post-content">
                {post.caption}
              </div>
            )}

            {/* Media */}
            <div 
              className="post-media"
              onClick={() => navigate(`/post/${post._id}`)}
            >
              {hasMedia ? (
                post.mediaType === 'video' || post.mediaUrl?.includes('.mp4') ? (
                  <video
                    src={post.mediaUrl}
                    className="media-img"
                    muted
                    loop
                    playsInline
                  />
                ) : (
                  <img
                    src={post.mediaUrl}
                    alt={post.caption || 'Post'}
                    className="media-img"
                  />
                )
              ) : (
                <div 
                  className="media-img flex items-center justify-center p-6"
                  style={{ background: gradient }}
                >
                  <p className="text-white text-xl font-medium text-center leading-relaxed">
                    {post.caption}
                  </p>
                </div>
              )}
              <div className="ripple-overlay" />
            </div>

            {/* Engagement Bar */}
            <div className="engagement-bar">
              <button 
                className="engage-btn ripple-btn"
                onClick={(e) => handleLike(post, e)}
              >
                <div className="engage-icon">
                  {isLiked ? '❤️' : '💫'}
                </div>
                <div className="engage-label">{isLiked ? 'Liked' : 'Ripple'}</div>
                {(post.likeCount || 0) > 0 && (
                  <div className="ripple-count">{post.likeCount}</div>
                )}
              </button>

              <button 
                className="engage-btn expand-btn"
                onClick={() => onOpenComments(post, index)}
              >
                <div className="engage-icon">🔮</div>
                <div className="engage-label">Gossip</div>
                {(post.commentCount || 0) > 0 && (
                  <div className="ripple-count">{post.commentCount}</div>
                )}
              </button>

              <button 
                className="engage-btn connect-btn"
                onClick={() => onOpenShare(post)}
              >
                <div className="engage-icon">🤝</div>
                <div className="engage-label">Share</div>
                {(post.shares || 0) > 0 && (
                  <div className="ripple-count">{post.shares}</div>
                )}
              </button>

              <button 
                className="engage-btn save-btn"
                onClick={(e) => handleSave(post, e)}
              >
                <div className="engage-icon">
                  {isSaved ? '⭐' : '🔖'}
                </div>
                <div className="engage-label">{isSaved ? 'Saved' : 'Save'}</div>
              </button>
            </div>

            {/* Expanded Comments */}
            <div className={cn("expanded-content", isExpanded && "active")}>
              <div className="expanded-inner">
                {post.comments && post.comments.length > 0 ? (
                  post.comments.slice(0, 3).map((comment: any) => (
                    <div key={comment._id} className="thread-item">
                      <div className="thread-author">
                        {comment.user?.displayName || comment.user?.username || 'User'}
                      </div>
                      <div className="thread-text">{comment.text}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    No gossips yet. Be the first! 💬
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
      
      {/* Report Modal */}
      {reportPost && (
        <ReportModal
          isOpen={showReportModal}
          onClose={() => {
            setShowReportModal(false);
            setReportPost(null);
          }}
          contentId={reportPost._id}
          contentType="Post"
          contentDescription={reportPost.caption || 'Post content'}
        />
      )}
    </div>
  );
};

export default RippleFeed;
