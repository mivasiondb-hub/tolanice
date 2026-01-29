import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, X, ThumbsUp, Reply } from "lucide-react";
import { useCurrentUser } from "@/contexts/UserContext";
import { useLikePost, useSavePost, useAddComment, useDeleteComment, useAddReply, useDeleteReply } from "@/hooks/usePosts";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import BottomNav from "@/components/layout/BottomNav";

const API_BASE = "http://localhost:5000/api";

interface Reply {
  _id: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
  };
  text: string;
  likes?: string[];
  createdAt: string;
}

interface Comment {
  _id: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
  };
  text: string;
  likes?: string[];
  replies?: Reply[];
  createdAt: string;
}

interface Post {
  _id: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
  };
  mediaUrl: string;
  type: string;
  caption: string;
  likes: string[];
  comments: Comment[];
  createdAt: string;
}

const PostDetail = () => {
  const { postId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser, setCurrentUser } = useCurrentUser();
  
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState<{ commentId: string; username: string } | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());
  
  const commentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // URL params for highlighting
  const highlightedCommentId = searchParams.get('comment');
  const highlightedReplyId = searchParams.get('reply');
  const highlightType = searchParams.get('highlight');
  
  const likeMutation = useLikePost();
  const saveMutation = useSavePost();
  const addCommentMutation = useAddComment();
  const deleteCommentMutation = useDeleteComment();
  const addReplyMutation = useAddReply();
  const deleteReplyMutation = useDeleteReply();

  // Fetch post data
  useEffect(() => {
    const fetchPost = async () => {
      if (!postId) return;
      
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/posts/${postId}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            setError("This post is no longer available");
          } else {
            setError("Failed to load post");
          }
          return;
        }
        
        const data = await response.json();
        setPost(data);
      } catch (err) {
        setError("Failed to load post");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchPost();
  }, [postId]);

  // Handle highlighting from notifications
  useEffect(() => {
    if (!post || loading) return;
    
    const applyHighlight = () => {
      // Handle post highlight (for likes)
      if (highlightType === 'post') {
        const postElement = document.getElementById(`post-content`);
        if (postElement) {
          postElement.classList.add('post-highlight');
          setTimeout(() => {
            postElement.classList.remove('post-highlight');
            clearHighlightParams();
          }, 3000);
        }
      }
      
      // Handle comment highlight
      if (highlightedCommentId) {
        // Expand replies if highlighting a reply
        if (highlightedReplyId) {
          setExpandedReplies(prev => new Set([...prev, highlightedCommentId]));
        }
        
        setTimeout(() => {
          const targetId = highlightedReplyId 
            ? `reply-${highlightedReplyId}` 
            : `comment-${highlightedCommentId}`;
          const element = document.getElementById(targetId);
          
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('comment-highlight');
            setTimeout(() => {
              element.classList.remove('comment-highlight');
              clearHighlightParams();
            }, 3000);
          }
        }, 300);
      }
    };
    
    // Delay to ensure DOM is ready
    const timer = setTimeout(applyHighlight, 500);
    return () => clearTimeout(timer);
  }, [post, loading, highlightType, highlightedCommentId, highlightedReplyId]);

  const clearHighlightParams = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('highlight');
    newParams.delete('comment');
    newParams.delete('reply');
    setSearchParams(newParams, { replace: true });
  };

  const isLiked = post?.likes?.includes(currentUser?._id || '') || false;
  const isSaved = currentUser?.savedPosts?.includes(post?._id || '') || false;

  const handleLike = () => {
    if (!post || !currentUser) return;
    
    likeMutation.mutate(
      { postId: post._id, userId: currentUser._id },
      {
        onSuccess: (data) => {
          setPost(prev => prev ? {
            ...prev,
            likes: data.liked 
              ? [...prev.likes, currentUser._id]
              : prev.likes.filter(id => id !== currentUser._id)
          } : null);
        }
      }
    );
  };

  const handleSave = () => {
    if (!post || !currentUser) return;
    
    saveMutation.mutate(
      { postId: post._id, userId: currentUser._id },
      {
        onSuccess: (data) => {
          if (currentUser) {
            const updatedSavedPosts = data.saved 
              ? [...(currentUser.savedPosts || []), post._id]
              : (currentUser.savedPosts || []).filter(id => id !== post._id);
            setCurrentUser({
              ...currentUser,
              savedPosts: updatedSavedPosts
            });
          }
          toast.success(data.saved ? "Saved!" : "Removed from saved");
        }
      }
    );
  };

  const handleSubmitComment = async () => {
    if (!commentText.trim() || !post || !currentUser) return;

    try {
      if (replyingTo) {
        // Add reply
        const result = await addReplyMutation.mutateAsync({
          postId: post._id,
          commentId: replyingTo.commentId,
          userId: currentUser._id,
          text: commentText.trim(),
        });
        
        // Update local state
        setPost(prev => {
          if (!prev) return null;
          return {
            ...prev,
            comments: prev.comments.map(c => 
              c._id === replyingTo.commentId 
                ? { ...c, replies: [...(c.replies || []), (result as any).reply] }
                : c
            )
          };
        });
        
        // Expand replies to show the new one
        setExpandedReplies(prev => new Set([...prev, replyingTo.commentId]));
        setReplyingTo(null);
        toast.success("Reply added!");
      } else {
        // Add comment
        const result = await addCommentMutation.mutateAsync({
          postId: post._id,
          userId: currentUser._id,
          text: commentText.trim(),
        });

        setPost(prev => prev ? {
          ...prev,
          comments: [...prev.comments, (result as any).comment]
        } : null);
        
        toast.success("Comment added!");
      }
      
      setCommentText("");
    } catch (error) {
      toast.error("Failed to add comment");
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!post || !currentUser) return;
    
    try {
      await deleteCommentMutation.mutateAsync({
        postId: post._id,
        commentId,
        userId: currentUser._id,
      });
      
      setPost(prev => prev ? {
        ...prev,
        comments: prev.comments.filter(c => c._id !== commentId)
      } : null);
      
      toast.success("Comment deleted");
    } catch (error) {
      toast.error("Failed to delete comment");
    }
  };

  const handleDeleteReply = async (commentId: string, replyId: string) => {
    if (!post || !currentUser) return;
    
    try {
      await deleteReplyMutation.mutateAsync({
        postId: post._id,
        commentId,
        replyId,
        userId: currentUser._id,
      });
      
      setPost(prev => {
        if (!prev) return null;
        return {
          ...prev,
          comments: prev.comments.map(c => 
            c._id === commentId 
              ? { ...c, replies: (c.replies || []).filter(r => r._id !== replyId) }
              : c
          )
        };
      });
      
      toast.success("Reply deleted");
    } catch (error) {
      toast.error("Failed to delete reply");
    }
  };

  const handleReply = (commentId: string, username: string) => {
    setReplyingTo({ commentId, username });
    setCommentText(`@${username} `);
    inputRef.current?.focus();
  };

  const toggleReplies = (commentId: string) => {
    setExpandedReplies(prev => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-background pb-20 lg:pb-0 lg:pl-20">
        <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-semibold text-foreground">Post</h1>
          </div>
        </div>
        
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
            <X className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium text-foreground mb-1">{error || "Post not found"}</h3>
          <p className="text-sm text-muted-foreground mb-4">
            This content may have been removed or is no longer available.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-accent text-white rounded-full font-medium"
          >
            Go to Feed
          </button>
        </div>
        
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0 lg:pl-20 pt-14 lg:pt-0">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 lg:left-20 z-40 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-semibold text-foreground">Post</h1>
          </div>
          <button className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center">
            <MoreHorizontal className="w-5 h-5 text-foreground" />
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto overflow-y-auto">
        {/* Post Content */}
        <div id="post-content">
          {/* Post Author */}
          <div className="p-4 flex items-center gap-3">
            <img
              src={post.user.avatar}
              alt={post.user.displayName}
              className="w-10 h-10 rounded-full object-cover cursor-pointer"
              onClick={() => navigate(`/profile/${post.user._id}`)}
            />
            <div className="flex-1">
              <p 
                className="font-semibold text-foreground cursor-pointer hover:underline"
                onClick={() => navigate(`/profile/${post.user._id}`)}
              >
                {post.user.displayName}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
              </p>
            </div>
          </div>

          {/* Caption */}
          {post.caption && (
            <div className="px-4 pb-3">
              <p className="text-foreground">{post.caption}</p>
            </div>
          )}

          {/* Post Media */}
          {post.mediaUrl && (
            <div className="w-full">
              {post.type === 'video' ? (
                <video
                  src={post.mediaUrl}
                  className="w-full max-h-[500px] object-contain bg-black"
                  controls
                  playsInline
                />
              ) : (
                <img
                  src={post.mediaUrl}
                  alt="Post"
                  className="w-full max-h-[500px] object-contain bg-black"
                />
              )}
            </div>
          )}

          {/* Actions */}
          <div className="p-4 flex items-center justify-between border-b border-border">
            <div className="flex items-center gap-6">
              <button onClick={handleLike} className="flex items-center gap-2 group">
                <div className={cn(
                  "p-2 rounded-full transition-colors",
                  isLiked ? "bg-red-500/10" : "group-hover:bg-secondary"
                )}>
                  <Heart className={cn(
                    "w-5 h-5 transition-all",
                    isLiked ? "fill-red-500 text-red-500" : "text-foreground"
                  )} />
                </div>
                <span className="text-sm text-foreground">{post.likes.length}</span>
              </button>
              <button className="flex items-center gap-2 group">
                <div className="p-2 rounded-full group-hover:bg-secondary transition-colors">
                  <MessageCircle className="w-5 h-5 text-foreground" />
                </div>
                <span className="text-sm text-foreground">{post.comments.length}</span>
              </button>
              <button className="group">
                <div className="p-2 rounded-full group-hover:bg-secondary transition-colors">
                  <Share2 className="w-5 h-5 text-foreground" />
                </div>
              </button>
            </div>
            <button onClick={handleSave} className="group">
              <div className={cn(
                "p-2 rounded-full transition-colors",
                isSaved ? "bg-accent/10" : "group-hover:bg-secondary"
              )}>
                <Bookmark className={cn(
                  "w-5 h-5 transition-all",
                  isSaved ? "fill-accent text-accent" : "text-foreground"
                )} />
              </div>
            </button>
          </div>
        </div>

        {/* Comments Section */}
        <div ref={commentRef} className="pb-20">
          <h3 className="px-4 py-3 font-semibold text-foreground border-b border-border">
            Comments ({post.comments.length})
          </h3>
          
          {post.comments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No comments yet</p>
              <p className="text-sm">Be the first to comment!</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {post.comments.map((comment) => (
                <div key={comment._id} className="px-4 py-3">
                  {/* Main Comment */}
                  <div
                    id={`comment-${comment._id}`}
                    className={cn(
                      "flex gap-3 p-2 -mx-2 rounded-lg transition-all duration-500"
                    )}
                  >
                    <img
                      src={comment.user?.avatar || '/defaultprofile.jpg'}
                      alt={comment.user?.username}
                      className="w-9 h-9 rounded-full object-cover cursor-pointer flex-shrink-0"
                      onClick={() => navigate(`/profile/${comment.user._id}`)}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="bg-secondary/50 rounded-2xl px-3 py-2">
                        <p 
                          className="font-semibold text-sm text-foreground cursor-pointer hover:underline"
                          onClick={() => navigate(`/profile/${comment.user._id}`)}
                        >
                          {comment.user?.displayName || comment.user?.username}
                        </p>
                        <p className="text-sm text-foreground mt-0.5">{comment.text}</p>
                      </div>
                      
                      {/* Comment Actions */}
                      <div className="flex items-center gap-4 mt-1 ml-3">
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: false })}
                        </span>
                        <button 
                          onClick={() => handleReply(comment._id, comment.user?.username)}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          Reply
                        </button>
                        {(comment.user?._id === currentUser?._id || post.user._id === currentUser?._id) && (
                          <button 
                            onClick={() => handleDeleteComment(comment._id)}
                            className="text-xs text-muted-foreground hover:text-destructive"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Replies */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="ml-12 mt-2">
                      {/* Show/Hide Replies Button */}
                      {!expandedReplies.has(comment._id) && (
                        <button
                          onClick={() => toggleReplies(comment._id)}
                          className="flex items-center gap-2 text-xs font-medium text-accent hover:underline mb-2"
                        >
                          <div className="w-8 h-px bg-border" />
                          View {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                        </button>
                      )}
                      
                      {expandedReplies.has(comment._id) && (
                        <>
                          <button
                            onClick={() => toggleReplies(comment._id)}
                            className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground mb-2"
                          >
                            <div className="w-8 h-px bg-border" />
                            Hide replies
                          </button>
                          
                          <div className="space-y-2">
                            {comment.replies.map((reply) => (
                              <div
                                key={reply._id}
                                id={`reply-${reply._id}`}
                                className={cn(
                                  "flex gap-2 p-2 -mx-2 rounded-lg transition-all duration-500"
                                )}
                              >
                                <img
                                  src={reply.user?.avatar || '/defaultprofile.jpg'}
                                  alt={reply.user?.username}
                                  className="w-7 h-7 rounded-full object-cover cursor-pointer flex-shrink-0"
                                  onClick={() => navigate(`/profile/${reply.user._id}`)}
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="bg-secondary/30 rounded-2xl px-3 py-2">
                                    <p 
                                      className="font-semibold text-xs text-foreground cursor-pointer hover:underline"
                                      onClick={() => navigate(`/profile/${reply.user._id}`)}
                                    >
                                      {reply.user?.displayName || reply.user?.username}
                                    </p>
                                    <p className="text-sm text-foreground mt-0.5">{reply.text}</p>
                                  </div>
                                  
                                  <div className="flex items-center gap-4 mt-1 ml-3">
                                    <span className="text-xs text-muted-foreground">
                                      {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: false })}
                                    </span>
                                    <button 
                                      onClick={() => handleReply(comment._id, reply.user?.username)}
                                      className="text-xs font-medium text-muted-foreground hover:text-foreground"
                                    >
                                      Reply
                                    </button>
                                    {(reply.user?._id === currentUser?._id || post.user._id === currentUser?._id) && (
                                      <button 
                                        onClick={() => handleDeleteReply(comment._id, reply._id)}
                                        className="text-xs text-muted-foreground hover:text-destructive"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comment Input */}
        <div className="fixed bottom-16 lg:bottom-0 left-0 right-0 lg:left-20 p-3 bg-background border-t border-border">
          <div className="max-w-2xl mx-auto">
            {replyingTo && (
              <div className="flex items-center justify-between px-3 py-1.5 mb-2 bg-secondary/50 rounded-lg">
                <span className="text-xs text-muted-foreground">
                  Replying to <span className="font-medium text-foreground">@{replyingTo.username}</span>
                </span>
                <button 
                  onClick={() => { setReplyingTo(null); setCommentText(""); }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-3">
              <img
                src={currentUser?.avatar || '/defaultprofile.jpg'}
                alt="You"
                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
              />
              <div className="flex-1 flex items-center bg-secondary rounded-full px-4 py-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={replyingTo ? "Write a reply..." : "Write a comment..."}
                  className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
                  onKeyPress={(e) => e.key === 'Enter' && handleSubmitComment()}
                />
              </div>
              {commentText.trim() && (
                <button
                  onClick={handleSubmitComment}
                  className="text-accent font-semibold text-sm hover:text-accent/80"
                >
                  Post
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default PostDetail;
