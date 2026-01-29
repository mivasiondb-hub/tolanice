import { useState, useRef, useEffect, useMemo } from "react";
import { Heart, MessageCircle, Share2, Bookmark, Volume2, VolumeX, Play, Send, X, ArrowLeft, Copy, RefreshCw } from "lucide-react";
import { useCurrentUser } from "@/contexts/UserContext";
import { usePosts, useLikePost, useSavePost, useAddComment, useDeleteComment, useSharePost, useCreatePost } from "@/hooks/usePosts";
import { useUsers } from "@/hooks/useUsers";
import { useHighlightFromUrl } from "@/hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useNavigate, useSearchParams } from "react-router-dom";
import BottomNav from "@/components/layout/BottomNav";

const Vins = () => {
  const [searchParams] = useSearchParams();
  const videoIdFromUrl = searchParams.get('id');
  const commentIdFromUrl = searchParams.get('comment');
  
  // Enhanced highlighting from notifications
  const { highlightType, applyHighlight, clearHighlightParams } = useHighlightFromUrl();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true); // Start muted for autoplay
  const [isPaused, setIsPaused] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showShareToFriend, setShowShareToFriend] = useState(false);
  const [friendSearchQuery, setFriendSearchQuery] = useState("");
  const [initialIndexSet, setInitialIndexSet] = useState(false);
  const [isVideoLoading, setIsVideoLoading] = useState(true);
  
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { currentUser, setCurrentUser } = useCurrentUser();
  const { data: allPosts = [], isLoading: isLoadingPosts, refetch } = usePosts();
  const { data: allUsers = [] } = useUsers(friendSearchQuery);
  const likeMutation = useLikePost();
  const saveMutation = useSavePost();
  const addCommentMutation = useAddComment();
  const deleteCommentMutation = useDeleteComment();
  const shareMutation = useSharePost();
  const createPostMutation = useCreatePost();
  const navigate = useNavigate();

  // Filter only video posts - memoized for performance
  const videoPosts = useMemo(() => {
    return allPosts.filter(post => 
      post.mediaType === 'video' || 
      post.type === 'video' || 
      post.mediaUrl?.includes('.mp4') || 
      post.mediaUrl?.includes('.webm')
    );
  }, [allPosts]);

  // Set initial index based on URL parameter (deep linking)
  useEffect(() => {
    if (videoIdFromUrl && videoPosts.length > 0 && !initialIndexSet) {
      const index = videoPosts.findIndex(post => post._id === videoIdFromUrl);
      if (index !== -1) {
        setCurrentIndex(index);
        
        // If coming from a comment notification, open comments panel
        if (commentIdFromUrl || highlightType === 'comment') {
          setTimeout(() => {
            setShowComments(true);
          }, 500);
        }
      }
      setInitialIndexSet(true);
    }
  }, [videoIdFromUrl, videoPosts, initialIndexSet, commentIdFromUrl, highlightType]);

  // Handle comment highlighting when comments panel opens
  useEffect(() => {
    if (showComments && commentIdFromUrl && highlightType === 'comment') {
      const timer = setTimeout(() => {
        const commentElement = document.getElementById(`comment-${commentIdFromUrl}`);
        if (commentElement) {
          commentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          commentElement.classList.add('comment-highlight');
          setTimeout(() => {
            commentElement.classList.remove('comment-highlight');
            clearHighlightParams();
          }, 3000);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [showComments, commentIdFromUrl, highlightType, clearHighlightParams]);

  const currentPost = videoPosts[currentIndex];
  const isLiked = currentPost?.likes?.includes(currentUser?._id || '') || false;
  const isSaved = currentUser?.savedPosts?.includes(currentPost?._id || '') || false;

  // Filter friends for share
  const filteredFriends = allUsers.filter(
    (user) => user._id !== currentUser?._id
  );

  // Initial autoplay on mount
  useEffect(() => {
    if (videoPosts.length > 0 && !showComments && !showShareModal) {
      const timer = setTimeout(() => {
        const currentVideo = videoRefs.current[currentIndex];
        if (currentVideo && !isPaused) {
          currentVideo.muted = true; // Must be muted for autoplay to work
          currentVideo.play().catch((err) => {
            console.log('Initial autoplay blocked:', err);
          });
        }
      }, 100); // Small delay to ensure video element is ready
      return () => clearTimeout(timer);
    }
  }, [videoPosts.length]); // Only run when posts are loaded

  // Handle video autoplay when index changes
  useEffect(() => {
    // Don't autoplay if any modal is open
    if (showComments || showShareModal) return;
    
    videoRefs.current.forEach((video, index) => {
      if (video) {
        if (index === currentIndex && !isPaused) {
          video.currentTime = 0;
          video.muted = isMuted;
          video.play().catch((err) => {
            console.log('Autoplay blocked:', err);
            setIsPaused(true);
          });
        } else {
          video.pause();
          if (index !== currentIndex) {
            video.currentTime = 0;
          }
        }
      }
    });
  }, [currentIndex, showComments, showShareModal, isPaused, isMuted]);

  // Handle mute/unmute - control via JavaScript for better autoplay support
  useEffect(() => {
    const currentVideo = videoRefs.current[currentIndex];
    if (currentVideo) {
      // Only unmute if user explicitly clicked unmute
      if (!isMuted) {
        currentVideo.muted = false;
      }
    }
  }, [isMuted, currentIndex]);

  // Handle play/pause state
  useEffect(() => {
    const currentVideo = videoRefs.current[currentIndex];
    if (currentVideo) {
      // Pause video when modals are open
      if (isPaused || showComments || showShareModal) {
        currentVideo.pause();
      } else {
        currentVideo.play().catch(() => {
          // Silently handle - user can tap to play
        });
      }
    }
  }, [isPaused, currentIndex, showComments, showShareModal]);

  // Handle visibility change (pause when tab is hidden)
  useEffect(() => {
    const handleVisibilityChange = () => {
      const currentVideo = videoRefs.current[currentIndex];
      if (currentVideo) {
        if (document.hidden || showComments || showShareModal) {
          currentVideo.pause();
        } else if (!isPaused) {
          currentVideo.play().catch(() => {});
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [currentIndex, isPaused, showComments, showShareModal]);

  // Toggle play/pause on single tap
  const togglePlayPause = () => {
    setIsPaused(!isPaused);
  };

  // Handle swipe/scroll navigation
  const handleScroll = (e: React.WheelEvent) => {
    // Don't navigate videos when comments or share modal is open
    if (showComments || showShareModal) return;
    
    if (e.deltaY > 0 && currentIndex < videoPosts.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (e.deltaY < 0 && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Touch handling for mobile
  const touchStartY = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    // Don't navigate videos when comments or share modal is open
    if (showComments || showShareModal) return;
    
    const touchEndY = e.changedTouches[0].clientY;
    const diff = touchStartY.current - touchEndY;

    if (Math.abs(diff) > 50) {
      if (diff > 0 && currentIndex < videoPosts.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else if (diff < 0 && currentIndex > 0) {
        setCurrentIndex(currentIndex - 1);
      }
    }
  };

  // Double tap to like, single tap to play/pause
  const lastTap = useRef(0);
  const tapTimeout = useRef<NodeJS.Timeout | null>(null);
  const [showHeartAnimation, setShowHeartAnimation] = useState(false);

  const handleTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (tapTimeout.current) {
      clearTimeout(tapTimeout.current);
      tapTimeout.current = null;
    }

    if (now - lastTap.current < DOUBLE_TAP_DELAY) {
      // Double tap - like
      handleLike();
      setShowHeartAnimation(true);
      setTimeout(() => setShowHeartAnimation(false), 1000);
    } else {
      // Single tap - wait to see if it's a double tap
      tapTimeout.current = setTimeout(() => {
        togglePlayPause();
      }, DOUBLE_TAP_DELAY);
    }
    lastTap.current = now;
  };

  const handleLike = () => {
    if (!currentPost || !currentUser) return;
    
    likeMutation.mutate(
      { postId: currentPost._id, userId: currentUser._id },
      {
        onSuccess: (data) => {
          if (data.liked && currentPost.user._id !== currentUser._id) {
            // Create notification for post owner
            const postOwnerNotifs = localStorage.getItem(`notifications_${currentPost.user._id}`);
            const existingNotifs = postOwnerNotifs ? JSON.parse(postOwnerNotifs) : [];
            
            const newNotif = {
              id: `like_${currentPost._id}_${Date.now()}`,
              type: 'like',
              user: {
                name: currentUser.displayName,
                username: currentUser.username,
                avatar: currentUser.avatar
              },
              message: 'liked your video',
              time: new Date().toISOString(),
              read: false,
            };
            
            const updatedNotifs = [newNotif, ...existingNotifs].slice(0, 50);
            localStorage.setItem(`notifications_${currentPost.user._id}`, JSON.stringify(updatedNotifs));
          }
        }
      }
    );
  };

  const handleSave = () => {
    if (!currentPost || !currentUser) return;
    
    saveMutation.mutate(
      { postId: currentPost._id, userId: currentUser._id },
      {
        onSuccess: (data) => {
          if (currentUser) {
            const updatedSavedPosts = data.saved 
              ? [...(currentUser.savedPosts || []), currentPost._id]
              : (currentUser.savedPosts || []).filter(id => id !== currentPost._id);
            setCurrentUser({
              ...currentUser,
              savedPosts: updatedSavedPosts
            });
          }
          toast.success(data.saved ? "Saved to favorites! 🔖" : "Removed from favorites");
        }
      }
    );
  };

  const handleShare = () => {
    setShowShareModal(true);
  };

  // Share to timeline (repost)
  const handleShareToTimeline = async () => {
    if (!currentPost || !currentUser) return;
    
    try {
      // Create a new post that references the original
      await createPostMutation.mutateAsync({
        userId: currentUser._id,
        mediaUrl: currentPost.mediaUrl,
        caption: `Shared from @${currentPost.user.username}: ${currentPost.caption || ''}`,
        type: 'video',
      });
      
      // Increment share count on original post
      await shareMutation.mutateAsync(currentPost._id);
      
      toast.success("Shared to your timeline! 🔄");
      setShowShareModal(false);
    } catch (error) {
      console.error('Failed to share to timeline:', error);
      toast.error("Failed to share");
    }
  };

  // Share to friend (DM)
  const handleShareToFriend = (friend: any) => {
    if (!currentPost || !currentUser) return;
    
    const chatKey = [currentUser._id, friend._id].sort().join("_");
    const existingMessages = JSON.parse(localStorage.getItem(`chat_${chatKey}`) || '[]');
    
    const newMessage = {
      id: Date.now().toString(),
      senderId: currentUser._id,
      text: `Check out this video from @${currentPost.user.username}! 🎬\n\n"${currentPost.caption?.slice(0, 100) || 'No caption'}${currentPost.caption?.length > 100 ? '...' : ''}"`,
      image: currentPost.mediaUrl,
      timestamp: new Date().toISOString(),
      status: "sent",
      isSharedPost: true,
      sharedPostId: currentPost._id,
    };
    
    localStorage.setItem(`chat_${chatKey}`, JSON.stringify([...existingMessages, newMessage]));
    shareMutation.mutate(currentPost._id);
    
    toast.success(`Shared to ${friend.displayName}! 📤`);
    setShowShareToFriend(false);
    setShowShareModal(false);
    setFriendSearchQuery("");
  };

  // Share to social media
  const handleShareToSocial = (platform: string) => {
    if (!currentPost) return;
    
    const postUrl = `${window.location.origin}/vins/${currentPost._id}`;
    const text = `Check out this video on Tolanice: "${currentPost.caption?.slice(0, 100) || 'Amazing video!'}"`;
    
    let shareUrl = '';
    
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}&quote=${encodeURIComponent(text)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + postUrl)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(text)}`;
        break;
      case 'instagram':
        // Instagram doesn't have a direct share URL, copy link instead
        navigator.clipboard.writeText(postUrl);
        toast.success("Link copied! Open Instagram and paste in your story 📸");
        shareMutation.mutate(currentPost._id);
        setShowShareModal(false);
        return;
      case 'tiktok':
        // TikTok doesn't have a direct share URL, copy link instead
        navigator.clipboard.writeText(postUrl);
        toast.success("Link copied! Open TikTok and paste 🎵");
        shareMutation.mutate(currentPost._id);
        setShowShareModal(false);
        return;
      case 'copy':
        navigator.clipboard.writeText(postUrl);
        toast.success("Link copied to clipboard! 📋");
        shareMutation.mutate(currentPost._id);
        setShowShareModal(false);
        return;
      default:
        if (navigator.share) {
          navigator.share({
            title: `Video by ${currentPost.user.username}`,
            text: text,
            url: postUrl,
          });
          shareMutation.mutate(currentPost._id);
          setShowShareModal(false);
          return;
        }
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
      shareMutation.mutate(currentPost._id);
    }
    
    setShowShareModal(false);
  };

  const handleComment = async () => {
    if (!commentText.trim() || !currentPost || !currentUser) return;

    try {
      await addCommentMutation.mutateAsync({
        postId: currentPost._id,
        userId: currentUser._id,
        text: commentText.trim(),
      });

      // Create notification for post owner
      if (currentPost.user._id !== currentUser._id) {
        const postOwnerNotifs = localStorage.getItem(`notifications_${currentPost.user._id}`);
        const existingNotifs = postOwnerNotifs ? JSON.parse(postOwnerNotifs) : [];
        
        const newNotif = {
          id: `comment_${currentPost._id}_${Date.now()}`,
          type: 'comment',
          user: {
            name: currentUser.displayName,
            username: currentUser.username,
            avatar: currentUser.avatar
          },
          message: `commented on your video: "${commentText.slice(0, 30)}${commentText.length > 30 ? '...' : ''}"`,
          time: new Date().toISOString(),
          read: false,
        };
        
        const updatedNotifs = [newNotif, ...existingNotifs].slice(0, 50);
        localStorage.setItem(`notifications_${currentPost.user._id}`, JSON.stringify(updatedNotifs));
      }

      setCommentText("");
      setReplyingTo(null);
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!currentPost || !currentUser) return;
    
    try {
      await deleteCommentMutation.mutateAsync({
        postId: currentPost._id,
        commentId: commentId,
        userId: currentUser._id,
      });
    } catch (error) {
      console.error('Failed to delete comment:', error);
    }
  };

  if (isLoadingPosts) {
    return (
      <div className="h-screen bg-black flex flex-col relative lg:pl-16">
        {/* Back Button */}
        <div className="absolute top-4 left-4 z-50 lg:left-20">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Loading Skeleton */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-3 border-white/30 border-t-white rounded-full mx-auto mb-4"
            />
            <p className="text-white/70 text-sm">Loading videos...</p>
          </div>
        </div>
        
        <BottomNav />
      </div>
    );
  }

  if (!currentPost) {
    return (
      <div className="h-screen bg-background flex flex-col relative lg:pl-16">
        {/* Back Button */}
        <div className="absolute top-4 left-4 z-50 lg:left-20">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center hover:bg-accent/20 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Empty State */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Play className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-foreground font-medium">No videos available</p>
            <p className="text-muted-foreground text-sm">Be the first to post a video!</p>
          </div>
        </div>
        
        <BottomNav />
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="h-screen bg-black overflow-hidden relative lg:pl-16"
      onWheel={handleScroll}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Video Container */}
      <div className="h-full w-full relative">
        {videoPosts.map((post, index) => (
          <div
            key={post._id}
            className={cn(
              "absolute inset-0 transition-transform duration-300",
              index === currentIndex ? "translate-y-0" : 
              index < currentIndex ? "-translate-y-full" : "translate-y-full"
            )}
          >
            {/* Only render videos that are near current index for performance */}
            {Math.abs(index - currentIndex) <= 1 && (
              <video
                ref={(el) => (videoRefs.current[index] = el)}
                src={post.mediaUrl}
                className="h-full w-full object-cover"
                loop
                playsInline
                muted
                preload={index === currentIndex ? "auto" : "metadata"}
                autoPlay={index === currentIndex}
                onClick={handleTap}
                onLoadStart={() => index === currentIndex && setIsVideoLoading(true)}
                onCanPlay={() => index === currentIndex && setIsVideoLoading(false)}
                onLoadedData={(e) => {
                  setIsVideoLoading(false);
                  // Auto-play when video data is loaded
                  if (index === currentIndex && !isPaused) {
                    (e.target as HTMLVideoElement).play().catch(() => {});
                  }
                }}
              />
            )}
          </div>
        ))}

        {/* Video Loading Indicator */}
        <AnimatePresence>
          {isVideoLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-25"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-10 h-10 border-3 border-white/30 border-t-white rounded-full"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pause Indicator */}
        <AnimatePresence>
          {isPaused && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
            >
              <div className="w-20 h-20 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
                <Play className="w-10 h-10 text-white ml-1" fill="white" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Double Tap Heart Animation */}
        <AnimatePresence>
          {showHeartAnimation && (
            <motion.div
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-50"
            >
              <Heart className="w-32 h-32 text-white fill-white" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Info Bar */}
        <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent z-20">
          <div className="flex items-center justify-between">
            {/* Back Button */}
            <button
              onClick={() => navigate('/')}
              className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/30 transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>

            <div className="flex items-center gap-3 flex-1 justify-center">
              <img
                src={currentPost.user?.avatar}
                alt={currentPost.user?.username}
                className="w-10 h-10 rounded-full border-2 border-white object-cover"
              />
              <div>
                <p className="text-white font-semibold">{currentPost.user?.username}</p>
                <p className="text-white/70 text-xs">
                  {formatDistanceToNow(new Date(currentPost.createdAt), { addSuffix: true })}
                </p>
              </div>
            </div>
            
            <div className="w-10" /> {/* Spacer for balance */}
          </div>
        </div>

        {/* Right Side Actions */}
        <div className="absolute right-4 bottom-24 flex flex-col items-center gap-5 z-20">
          {/* Like */}
          <button onClick={handleLike} className="flex flex-col items-center gap-1">
            <div className={cn(
              "w-12 h-12 rounded-full backdrop-blur-md flex items-center justify-center transition-all",
              isLiked ? "bg-red-500/30" : "bg-white/20"
            )}>
              <Heart className={cn(
                "w-7 h-7 transition-all",
                isLiked ? "fill-red-500 text-red-500" : "text-white"
              )} />
            </div>
            <span className="text-white text-xs font-medium">{currentPost.likes?.length || 0}</span>
          </button>

          {/* Comment */}
          <button onClick={() => setShowComments(true)} className="flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
              <MessageCircle className="w-7 h-7 text-white" />
            </div>
            <span className="text-white text-xs font-medium">{currentPost.comments?.length || 0}</span>
          </button>

          {/* Share */}
          <button onClick={handleShare} className="flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Share2 className="w-7 h-7 text-white" />
            </div>
            <span className="text-white text-xs font-medium">{currentPost.shares || 0}</span>
          </button>

          {/* Save */}
          <button onClick={handleSave} className="flex flex-col items-center gap-1">
            <div className={cn(
              "w-12 h-12 rounded-full backdrop-blur-md flex items-center justify-center transition-all",
              isSaved ? "bg-yellow-500/30" : "bg-white/20"
            )}>
              <Bookmark className={cn(
                "w-7 h-7 transition-all",
                isSaved ? "fill-yellow-500 text-yellow-500" : "text-white"
              )} />
            </div>
          </button>

          {/* Mute Toggle */}
          <button onClick={() => setIsMuted(!isMuted)} className="flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
              {isMuted ? (
                <VolumeX className="w-7 h-7 text-white" />
              ) : (
                <Volume2 className="w-7 h-7 text-white" />
              )}
            </div>
          </button>
        </div>

        {/* Bottom Caption */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent z-20">
          <p className="text-white text-sm leading-relaxed">
            {currentPost.caption}
          </p>
          {currentPost.location && (
            <p className="text-white/70 text-xs mt-1">📍 {currentPost.location}</p>
          )}
        </div>
      </div>

      {/* Comments Sheet - TikTok Style Bottom Sheet */}
      <AnimatePresence>
        {showComments && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-[100]"
              onClick={() => setShowComments(false)}
            />
            
            {/* Bottom Sheet */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed bottom-0 right-0 left-0 lg:left-16 h-[60vh] bg-background rounded-t-3xl z-[101] flex flex-col"
              onWheel={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
            >
              {/* Handle Bar */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 bg-muted-foreground/30 rounded-full" />
              </div>
              
              {/* Header */}
              <div className="px-4 py-2 border-b border-border flex items-center justify-center relative">
                <h3 className="text-base font-semibold text-foreground">
                  {currentPost?.comments?.length || 0} gossips
                </h3>
                <button 
                  onClick={() => setShowComments(false)}
                  className="absolute right-4 w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center"
                >
                  <X className="w-5 h-5 text-foreground" />
                </button>
              </div>

              {/* Gossips List */}
              <div 
                className="flex-1 overflow-y-auto px-4 py-3 overscroll-contain"
                onWheel={(e) => e.stopPropagation()}
              >
                {(currentPost?.comments || []).length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                    <MessageCircle className="w-12 h-12 mb-2 opacity-50" />
                    <p className="text-sm">No gossips yet</p>
                    <p className="text-xs">Be the first to gossip!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {(currentPost?.comments || []).map((comment: any) => (
                      <div key={comment._id} className="flex gap-3">
                        <img
                          src={comment.user?.avatar || '/defaultprofile.jpg'}
                          alt={comment.user?.username || 'User'}
                          className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-foreground">{comment.user?.username || 'User'}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          <p className="text-sm text-foreground mt-0.5">{comment.text}</p>
                          <div className="flex items-center gap-4 mt-1.5">
                            <button 
                              onClick={() => setReplyingTo(comment._id)}
                              className="text-xs text-muted-foreground hover:text-foreground"
                            >
                              Reply
                            </button>
                            {(comment.user?._id === currentUser?._id || currentPost?.user?._id === currentUser?._id) && (
                              <button 
                                onClick={() => handleDeleteComment(comment._id)}
                                className="text-xs text-muted-foreground hover:text-destructive"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          
                          {/* Replies */}
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="mt-3 space-y-3 pl-2 border-l-2 border-border">
                              {comment.replies.map((reply: any) => (
                                <div key={reply._id} className="flex gap-2">
                                  <img
                                    src={reply.user?.avatar || '/defaultprofile.jpg'}
                                    alt={reply.user?.username || 'User'}
                                    className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-medium text-foreground">{reply.user?.username || 'User'}</span>
                                    </div>
                                    <p className="text-xs text-foreground mt-0.5">{reply.text}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Comment Input - Fixed at bottom */}
              <div className="p-3 border-t border-border bg-background">
                {replyingTo && (
                  <div className="mb-2 px-3 py-1.5 bg-secondary/50 rounded-lg flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      Replying to @{currentPost?.comments?.find((c: any) => c._id === replyingTo)?.user?.username}
                    </p>
                    <button onClick={() => setReplyingTo(null)}>
                      <X className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <img
                    src={currentUser?.avatar || '/defaultprofile.jpg'}
                    alt="You"
                    className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                  />
                  <div className="flex-1 flex items-center bg-secondary rounded-full px-4 py-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Add comment..."
                      className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
                      onKeyPress={(e) => e.key === 'Enter' && handleComment()}
                    />
                  </div>
                  {commentText.trim() && (
                    <button
                      onClick={handleComment}
                      className="text-accent font-semibold text-sm px-2"
                    >
                      Post
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Share Modal */}
      <AnimatePresence>
        {showShareModal && currentPost && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4"
              onClick={() => { setShowShareModal(false); setShowShareToFriend(false); }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="w-full max-w-[380px] max-h-[80vh] bg-card rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="px-4 py-3 border-b border-border flex items-center justify-between flex-shrink-0">
                  <h3 className="text-base font-bold text-foreground">Share Video</h3>
                  <button
                    onClick={() => { setShowShareModal(false); setShowShareToFriend(false); }}
                    className="w-7 h-7 rounded-full hover:bg-secondary flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-foreground" />
                  </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto">
                  {/* Post Preview */}
                  <div className="px-4 py-3 border-b border-border">
                    <div className="flex items-center gap-3">
                      <img
                        src={currentPost.user?.avatar}
                        alt={currentPost.user?.username}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-foreground">{currentPost.user?.displayName}</p>
                        <p className="text-xs text-muted-foreground truncate">{currentPost.caption?.slice(0, 40) || 'No caption'}</p>
                      </div>
                    </div>
                  </div>

                  {!showShareToFriend ? (
                    <div className="p-4 space-y-2">
                      {/* Share to Timeline */}
                      <button
                        onClick={handleShareToTimeline}
                        className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/50 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                          <RefreshCw className="w-5 h-5 text-accent" />
                        </div>
                        <div className="text-left">
                          <p className="font-medium text-sm text-foreground">Share to Timeline</p>
                          <p className="text-xs text-muted-foreground">Repost this to your feed</p>
                        </div>
                      </button>

                      {/* Share to Friend */}
                      <button
                        onClick={() => setShowShareToFriend(true)}
                        className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/50 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                          <Send className="w-5 h-5 text-blue-500" />
                        </div>
                        <div className="text-left">
                          <p className="font-medium text-sm text-foreground">Share to Friend</p>
                          <p className="text-xs text-muted-foreground">Send as a direct message</p>
                        </div>
                      </button>

                      {/* Share to Social */}
                      <div className="pt-4 border-t border-border mt-2">
                        <p className="text-sm font-medium text-muted-foreground mb-3">Share to other platforms</p>
                        {/* First row */}
                        <div className="grid grid-cols-4 gap-2 mb-2">
                          <button
                            onClick={() => handleShareToSocial('facebook')}
                            className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-full bg-[#1877F2] flex items-center justify-center">
                              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                              </svg>
                            </div>
                            <span className="text-[10px] text-foreground">Facebook</span>
                          </button>

                          <button
                            onClick={() => handleShareToSocial('instagram')}
                            className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#FFDC80] via-[#F56040] to-[#C13584] flex items-center justify-center">
                              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                              </svg>
                            </div>
                            <span className="text-[10px] text-foreground">Instagram</span>
                          </button>

                          <button
                            onClick={() => handleShareToSocial('tiktok')}
                            className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z"/>
                              </svg>
                            </div>
                            <span className="text-[10px] text-foreground">TikTok</span>
                          </button>

                          <button
                            onClick={() => handleShareToSocial('whatsapp')}
                            className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center">
                              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                              </svg>
                            </div>
                            <span className="text-[10px] text-foreground">WhatsApp</span>
                          </button>
                        </div>
                        
                        {/* Second row */}
                        <div className="grid grid-cols-4 gap-2">
                          <button
                            onClick={() => handleShareToSocial('twitter')}
                            className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                              </svg>
                            </div>
                            <span className="text-[10px] text-foreground">X</span>
                          </button>

                          <button
                            onClick={() => handleShareToSocial('copy')}
                            className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                              <Copy className="w-5 h-5 text-foreground" />
                            </div>
                            <span className="text-[10px] text-foreground">Copy Link</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col">
                      {/* Search */}
                      <div className="p-3 border-b border-border">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setShowShareToFriend(false)}
                            className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center flex-shrink-0"
                          >
                            <ArrowLeft className="w-4 h-4 text-foreground" />
                          </button>
                          <input
                            type="text"
                            value={friendSearchQuery}
                            onChange={(e) => setFriendSearchQuery(e.target.value)}
                            placeholder="Search friends..."
                            className="flex-1 px-4 py-2 bg-secondary rounded-full text-sm text-foreground placeholder:text-muted-foreground outline-none"
                            autoFocus
                          />
                        </div>
                      </div>

                      {/* Friends List */}
                      <div className="flex-1 overflow-y-auto p-3 min-h-[200px] max-h-[300px]">
                        {filteredFriends.length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground text-sm">
                            {friendSearchQuery ? 'No users found' : 'Search for friends'}
                          </div>
                        ) : (
                          <div className="space-y-1">
                            {filteredFriends.map((friend) => (
                              <button
                                key={friend._id}
                                onClick={() => handleShareToFriend(friend)}
                                className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-secondary/50 transition-colors"
                              >
                                <img
                                  src={friend.avatar}
                                  alt={friend.displayName}
                                  className="w-10 h-10 rounded-full object-cover"
                                />
                                <div className="text-left flex-1 min-w-0">
                                  <p className="font-medium text-sm text-foreground truncate">{friend.displayName}</p>
                                  <p className="text-xs text-muted-foreground truncate">@{friend.username}</p>
                                </div>
                                <Send className="w-5 h-5 text-accent flex-shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      
      {/* Bottom Navigation - Desktop only since mobile uses full screen */}
      <div className="hidden lg:block">
        <BottomNav />
      </div>
    </div>
  );
};

export default Vins;
