import { useState, useEffect, useRef } from "react";
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Music, Play, X, Smile, Image as ImageIcon, Trash2, Share2, Users, Edit2, Check, Sparkles, Minus, Plus, RefreshCw, EyeOff, Globe, Copy, Facebook, Twitter, ArrowLeft, Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import BottomNav from "@/components/layout/BottomNav";
import RippleFeed from "@/components/RippleFeed";
import Stories from "@/components/Stories";
import ReportModal from "@/components/ReportModal";
import { usePosts, useLikePost, useSavePost, useDeletePost, useAddComment, useDeleteComment, useEditComment, useAddReply, useDeleteReply, useSharePost, useCreatePost, Post } from "@/hooks/usePosts";
import { useFollowUser, useUsers } from "@/hooks/useUsers";
import { useCurrentUser } from "@/contexts/UserContext";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const Feed = () => {
  // Hooks must be called at the top level
  const { currentUser, setCurrentUser } = useCurrentUser();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState<"foryou" | "followed">("foryou");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showGossipDialog, setShowGossipDialog] = useState(false);
  const [gossipText, setGossipText] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharePost, setSharePost] = useState<any>(null);
  const [showShareToFriend, setShowShareToFriend] = useState(false);
  const [friendSearchQuery, setFriendSearchQuery] = useState("");
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [editCaption, setEditCaption] = useState("");
  const [showDesktopMoreMenu, setShowDesktopMoreMenu] = useState<string | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [deleteConfirmPostId, setDeleteConfirmPostId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewPost, setPreviewPost] = useState<any>(null);
  const [nicedUsers, setNicedUsers] = useState<Set<string>>(new Set());
  const [animatingNice, setAnimatingNice] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [commentImage, setCommentImage] = useState<string | null>(null);
  const [commentImageFile, setCommentImageFile] = useState<File | null>(null);
  const [gossipMenuId, setGossipMenuId] = useState<string | null>(null);
  const [editingGossip, setEditingGossip] = useState<any>(null);
  const [editGossipText, setEditGossipText] = useState("");
  const [hiddenGossips, setHiddenGossips] = useState<Set<string>>(new Set());
  const [deleteConfirmGossip, setDeleteConfirmGossip] = useState<string | null>(null);
  const [deletingGossipId, setDeletingGossipId] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportPost, setReportPost] = useState<any>(null);
  
  // Author profile picture preview states
  const [showAuthorPicture, setShowAuthorPicture] = useState(false);
  const [authorPictureUser, setAuthorPictureUser] = useState<any>(null);
  const [authorPicZoom, setAuthorPicZoom] = useState(1);
  const [authorPicLiked, setAuthorPicLiked] = useState(false);
  const [authorPicLikes, setAuthorPicLikes] = useState(0);
  const [authorPicComments, setAuthorPicComments] = useState<Array<{id: string; username: string; avatar: string; text: string; createdAt: string}>>([]);
  const [authorPicCommentText, setAuthorPicCommentText] = useState('');
  
  // Load profile picture data when modal opens
  useEffect(() => {
    if (showAuthorPicture && authorPictureUser && currentUser) {
      const storageKey = `profilePic_${authorPictureUser._id}`;
      const savedData = localStorage.getItem(storageKey);
      if (savedData) {
        const data = JSON.parse(savedData);
        setAuthorPicLikes(data.likes || 0);
        setAuthorPicComments(data.comments || []);
        setAuthorPicLiked(data.likedBy?.includes(currentUser._id) || false);
      } else {
        setAuthorPicLikes(0);
        setAuthorPicComments([]);
        setAuthorPicLiked(false);
      }
    }
  }, [showAuthorPicture, authorPictureUser, currentUser]);

  // Save profile picture data helper
  const saveAuthorPicData = (likes: number, comments: any[], likedBy: string[]) => {
    if (!authorPictureUser) return;
    const storageKey = `profilePic_${authorPictureUser._id}`;
    localStorage.setItem(storageKey, JSON.stringify({ likes, comments, likedBy }));
  };

  // Handle like for author profile picture
  const handleAuthorPicLike = () => {
    if (!currentUser || !authorPictureUser) return;
    
    const storageKey = `profilePic_${authorPictureUser._id}`;
    const savedData = localStorage.getItem(storageKey);
    const data = savedData ? JSON.parse(savedData) : { likes: 0, comments: [], likedBy: [] };
    
    const likedBy = data.likedBy || [];
    const isLiked = likedBy.includes(currentUser._id);
    
    if (isLiked) {
      // Unlike
      const newLikedBy = likedBy.filter((id: string) => id !== currentUser._id);
      const newLikes = Math.max(0, data.likes - 1);
      setAuthorPicLiked(false);
      setAuthorPicLikes(newLikes);
      saveAuthorPicData(newLikes, data.comments, newLikedBy);
    } else {
      // Like
      const newLikedBy = [...likedBy, currentUser._id];
      const newLikes = data.likes + 1;
      setAuthorPicLiked(true);
      setAuthorPicLikes(newLikes);
      saveAuthorPicData(newLikes, data.comments, newLikedBy);
      toast.success("Liked profile photo! ❤️");
    }
  };

  // Handle comment for author profile picture
  const handleAuthorPicComment = () => {
    if (!currentUser || !authorPictureUser || !authorPicCommentText.trim()) return;
    
    const newComment = {
      id: Date.now().toString(),
      username: currentUser.username,
      avatar: currentUser.avatar,
      text: authorPicCommentText.trim(),
      createdAt: 'Just now'
    };
    
    const newComments = [...authorPicComments, newComment];
    setAuthorPicComments(newComments);
    setAuthorPicCommentText('');
    
    const storageKey = `profilePic_${authorPictureUser._id}`;
    const savedData = localStorage.getItem(storageKey);
    const data = savedData ? JSON.parse(savedData) : { likes: authorPicLikes, comments: [], likedBy: [] };
    saveAuthorPicData(data.likes, newComments, data.likedBy || []);
    
    toast.success("Comment added! 💬");
  };
  
  const commentImageRef = useRef<HTMLInputElement>(null);
  
  // Fetch REAL posts from database only
  const { data: allPosts = [], isLoading, refetch, isRefetching } = usePosts();
  const { data: allUsers = [] } = useUsers(friendSearchQuery);
  const likeMutation = useLikePost();
  const saveMutation = useSavePost();
  const deleteMutation = useDeletePost();
  const followMutation = useFollowUser();
  const addCommentMutation = useAddComment();
  const deleteCommentMutation = useDeleteComment();
  const editCommentMutation = useEditComment();
  const addReplyMutation = useAddReply();
  const deleteReplyMutation = useDeleteReply();
  const shareMutation = useSharePost();
  const createPostMutation = useCreatePost();

  // Pull to refresh state
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const pullStartY = useRef(0);
  const PULL_THRESHOLD = 80;

  // Handle pull to refresh for desktop
  const handlePullStart = (e: React.TouchEvent) => {
    const scrollTop = (e.currentTarget as HTMLElement).scrollTop;
    if (scrollTop === 0) {
      pullStartY.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  };

  const handlePullMove = (e: React.TouchEvent) => {
    if (!isPulling) return;
    const currentY = e.touches[0].clientY;
    const distance = Math.max(0, currentY - pullStartY.current);
    setPullDistance(Math.min(distance, PULL_THRESHOLD * 1.5));
  };

  const handlePullEnd = async () => {
    if (pullDistance >= PULL_THRESHOLD) {
      await refetch();
      toast.success("Feed refreshed!");
    }
    setIsPulling(false);
    setPullDistance(0);
  };

  // Refresh button handler
  const handleRefresh = async () => {
    await refetch();
    toast.success("Feed refreshed!");
  };

  // Filter to only show posts from database (no mock data)
  const posts = allPosts.filter(post => post._id && post.user?._id);

  // Detect if current post is a colored gossip (canvas-rendered background)
  const isColoredGossip = (post: any) => {
    // Colored gossip posts are canvas-rendered PNGs with text baked into the image
    // They should NOT show caption separately since text is already in the image
    return post.mediaUrl?.includes('gossip.png') || 
           post.mediaUrl?.includes('canvas') ||
           (post.type === 'image' && post.caption && post.caption.length < 500 && 
            !post.mediaUrl?.includes('.mp4') && !post.mediaUrl?.includes('.webm'));
  };

  const currentPost = posts[currentIndex];
  const isLiked = currentPost?.likes?.includes(currentUser?._id || '') || false;
  const isSaved = currentUser?.savedPosts?.includes(currentPost?._id || '') || false;

  // Check if current user has "niced" (followed) a user
  const isNiced = (userId: string) => {
    return currentUser?.following?.includes(userId) || nicedUsers.has(userId);
  };

  // Handle Nice (follow) action
  const handleNice = (targetUserId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!currentUser || !targetUserId) return;
    if (targetUserId === currentUser._id) return; // Can't follow yourself
    
    // Start animation
    setAnimatingNice(targetUserId);
    
    // Optimistically update UI
    setNicedUsers(prev => {
      const newSet = new Set(prev);
      if (isNiced(targetUserId)) {
        newSet.delete(targetUserId);
      } else {
        newSet.add(targetUserId);
      }
      return newSet;
    });
    
    // Call API
    followMutation.mutate(
      { targetUserId, userId: currentUser._id },
      {
        onSuccess: (data) => {
          // Update current user's following list
          if (currentUser) {
            const updatedFollowing = data.following 
              ? [...(currentUser.following || []), targetUserId]
              : (currentUser.following || []).filter(id => id !== targetUserId);
            setCurrentUser({
              ...currentUser,
              following: updatedFollowing,
              followingCount: data.followingCount || updatedFollowing.length
            });
          }
          
          if (data.following) {
            toast.success("Niced! ✨");
            
            // Create notification for the followed user
            const targetUserNotifs = localStorage.getItem(`notifications_${targetUserId}`);
            const existingNotifs = targetUserNotifs ? JSON.parse(targetUserNotifs) : [];
            
            const newNotif = {
              id: `follow_${currentUser._id}_${Date.now()}`,
              type: 'follow',
              user: {
                name: currentUser.displayName,
                username: currentUser.username,
                avatar: currentUser.avatar
              },
              message: 'started following you',
              time: new Date().toISOString(),
              read: false,
              recipientId: currentUser._id
            };
            
            const updatedNotifs = [newNotif, ...existingNotifs].slice(0, 50);
            localStorage.setItem(`notifications_${targetUserId}`, JSON.stringify(updatedNotifs));
          }
          
          // End animation after a delay
          setTimeout(() => setAnimatingNice(null), 600);
        },
        onError: () => {
          // Revert optimistic update
          setNicedUsers(prev => {
            const newSet = new Set(prev);
            if (newSet.has(targetUserId)) {
              newSet.delete(targetUserId);
            } else {
              newSet.add(targetUserId);
            }
            return newSet;
          });
          setAnimatingNice(null);
        }
      }
    );
  };

  const handleLike = () => {
    if (currentPost && currentUser) {
      likeMutation.mutate(
        {
          postId: currentPost._id,
          userId: currentUser._id,
        },
        {
          onSuccess: (data) => {
            // Create notification for post owner (if not liking own post)
            if (data.liked && currentPost.user._id !== currentUser._id) {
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
                message: 'liked your post',
                time: new Date().toISOString(),
                read: false,
                recipientId: currentUser._id
              };
              
              const updatedNotifs = [newNotif, ...existingNotifs].slice(0, 50);
              localStorage.setItem(`notifications_${currentPost.user._id}`, JSON.stringify(updatedNotifs));
            }
          }
        }
      );
    }
  };

  // Track saved posts locally for optimistic UI
  const [localSavedPosts, setLocalSavedPosts] = useState<Set<string>>(new Set());
  const [animatingSave, setAnimatingSave] = useState<string | null>(null);

  // Check if a post is saved
  const isPostSaved = (postId: string) => {
    return currentUser?.savedPosts?.includes(postId) || localSavedPosts.has(postId);
  };

  const handleSave = (postId?: string) => {
    const targetPostId = postId || currentPost?._id;
    if (!targetPostId || !currentUser) return;
    
    // Start animation
    setAnimatingSave(targetPostId);
    
    // Optimistically update UI
    const wasSaved = isPostSaved(targetPostId);
    setLocalSavedPosts(prev => {
      const newSet = new Set(prev);
      if (wasSaved) {
        newSet.delete(targetPostId);
      } else {
        newSet.add(targetPostId);
      }
      return newSet;
    });
    
    // Call API
    saveMutation.mutate(
      { postId: targetPostId, userId: currentUser._id },
      {
        onSuccess: (data) => {
          // Update current user's saved posts
          if (currentUser) {
            const updatedSavedPosts = data.saved 
              ? [...(currentUser.savedPosts || []), targetPostId]
              : (currentUser.savedPosts || []).filter(id => id !== targetPostId);
            setCurrentUser({
              ...currentUser,
              savedPosts: updatedSavedPosts
            });
          }
          
          if (data.saved) {
            toast.success("Saved to favorites! 🔖");
          } else {
            toast.success("Removed from favorites");
          }
          
          // End animation
          setTimeout(() => setAnimatingSave(null), 400);
        },
        onError: () => {
          // Revert optimistic update
          setLocalSavedPosts(prev => {
            const newSet = new Set(prev);
            if (wasSaved) {
              newSet.add(targetPostId);
            } else {
              newSet.delete(targetPostId);
            }
            return newSet;
          });
          setAnimatingSave(null);
          toast.error("Failed to save post");
        }
      }
    );
  };

  // Navigate to next/previous post
  const handleSwipe = (direction: 'up' | 'down') => {
    if (direction === 'up' && currentIndex < posts.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (direction === 'down' && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Close desktop more menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showDesktopMoreMenu) {
        setShowDesktopMoreMenu(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showDesktopMoreMenu]);

  // Touch handling for mobile swipe
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    // Don't start swipe if touching interactive elements
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('textarea')) {
      setIsSwiping(false);
      return;
    }
    setTouchStart(e.targetTouches[0].clientY);
    setIsSwiping(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isSwiping) return;
    setTouchEnd(e.targetTouches[0].clientY);
  };

  const handleTouchEnd = () => {
    if (!isSwiping) {
      setTouchStart(0);
      setTouchEnd(0);
      return;
    }

    const swipeDistance = touchStart - touchEnd;
    const minSwipeDistance = 50; // Reduced for smoother swipes

    if (Math.abs(swipeDistance) > minSwipeDistance) {
      if (swipeDistance > 0) {
        // Swiped up - next post
        handleSwipe('up');
      } else {
        // Swiped down - previous post
        handleSwipe('down');
      }
    }

    setIsSwiping(false);
    setTouchStart(0);
    setTouchEnd(0);
  };

  // Handle comment image selection
  const handleCommentImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCommentImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setCommentImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  // Gossip handlers - Now uses API for persistence
  const handleGossipSubmit = async () => {
    if (!gossipText.trim() && !commentImage) return;
    if (!currentUser || !currentPost) return;

    // If replying to a comment, use the reply handler
    if (replyingTo) {
      await handleAddReply(replyingTo);
      return;
    }

    try {
      // Call API to add comment
      await addCommentMutation.mutateAsync({
        postId: currentPost._id,
        userId: currentUser._id,
        text: gossipText.trim(),
        image: commentImage || undefined,
      });

      // Create comment notification for post owner (if not commenting on own post)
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
          message: `commented on your post: "${gossipText.slice(0, 30)}${gossipText.length > 30 ? '...' : ''}"`,
          time: new Date().toISOString(),
          read: false,
          recipientId: currentUser._id
        };
        
        const updatedNotifs = [newNotif, ...existingNotifs].slice(0, 50);
        localStorage.setItem(`notifications_${currentPost.user._id}`, JSON.stringify(updatedNotifs));
      }

      setGossipText("");
      setCommentImage(null);
      setCommentImageFile(null);
      setShowEmojiPicker(false);
      setReplyingTo(null);
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  // Gossip action handlers
  const handleDeleteGossip = (gossipId: string) => {
    setDeleteConfirmGossip(gossipId);
    setGossipMenuId(null);
  };

  const confirmDeleteGossip = async () => {
    if (!deleteConfirmGossip || !currentPost || !currentUser) return;
    
    const gossipToDelete = deleteConfirmGossip;
    
    // Start swipe-out animation
    setDeletingGossipId(gossipToDelete);
    setDeleteConfirmGossip(null);
    
    try {
      // Call API to delete comment
      await deleteCommentMutation.mutateAsync({
        postId: currentPost._id,
        commentId: gossipToDelete,
        userId: currentUser._id,
      });
      setDeletingGossipId(null);
    } catch (error) {
      console.error('Failed to delete comment:', error);
      setDeletingGossipId(null);
    }
  };

  const handleEditGossip = (gossip: any) => {
    setEditingGossip(gossip);
    setEditGossipText(gossip.text || "");
    setGossipMenuId(null);
  };

  const handleSaveGossipEdit = async () => {
    if (!editingGossip || !currentPost || !currentUser || !editGossipText.trim()) return;
    
    try {
      await editCommentMutation.mutateAsync({
        postId: currentPost._id,
        commentId: editingGossip._id,
        userId: currentUser._id,
        text: editGossipText.trim(),
      });
      setEditingGossip(null);
      setEditGossipText("");
    } catch (error) {
      console.error('Failed to edit comment:', error);
    }
  };

  const handleHideGossip = (gossipId: string) => {
    setHiddenGossips(prev => new Set([...prev, gossipId]));
    setGossipMenuId(null);
    toast.success("Comment hidden from your view");
  };

  // Reply handlers
  const handleAddReply = async (commentId: string) => {
    if (!gossipText.trim() || !currentPost || !currentUser) return;
    
    try {
      await addReplyMutation.mutateAsync({
        postId: currentPost._id,
        commentId: commentId,
        userId: currentUser._id,
        text: gossipText.trim(),
      });
      
      setGossipText("");
      setReplyingTo(null);
      
      // Create notification for comment owner
      const comment = currentPost.comments?.find((c: any) => c._id === commentId);
      if (comment && comment.user?._id !== currentUser._id) {
        const commentOwnerNotifs = localStorage.getItem(`notifications_${comment.user._id}`);
        const existingNotifs = commentOwnerNotifs ? JSON.parse(commentOwnerNotifs) : [];
        
        const newNotif = {
          id: `reply_${commentId}_${Date.now()}`,
          type: 'comment',
          user: {
            name: currentUser.displayName,
            username: currentUser.username,
            avatar: currentUser.avatar
          },
          message: `replied to your comment: "${gossipText.slice(0, 30)}${gossipText.length > 30 ? '...' : ''}"`,
          time: new Date().toISOString(),
          read: false,
          recipientId: currentUser._id
        };
        
        const updatedNotifs = [newNotif, ...existingNotifs].slice(0, 50);
        localStorage.setItem(`notifications_${comment.user._id}`, JSON.stringify(updatedNotifs));
      }
    } catch (error) {
      console.error('Failed to add reply:', error);
    }
  };

  const handleDeleteReply = async (commentId: string, replyId: string) => {
    if (!currentPost || !currentUser) return;
    
    try {
      await deleteReplyMutation.mutateAsync({
        postId: currentPost._id,
        commentId: commentId,
        replyId: replyId,
        userId: currentUser._id,
      });
    } catch (error) {
      console.error('Failed to delete reply:', error);
    }
  };

  const handleShare = () => {
    if (navigator.share && currentPost) {
      navigator.share({
        title: `${currentPost.user.username}'s post`,
        text: currentPost.caption,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied!");
    }
    setShowShareMenu(false);
  };

  // Open share modal
  const openShareModal = (post: any) => {
    setSharePost(post);
    setShowShareModal(true);
  };

  // Share to timeline (repost)
  const handleShareToTimeline = async () => {
    if (!sharePost || !currentUser) return;
    
    try {
      // Create a new post that references the original
      await createPostMutation.mutateAsync({
        userId: currentUser._id,
        mediaUrl: sharePost.mediaUrl,
        caption: `Shared from @${sharePost.user.username}: ${sharePost.caption || ''}`,
        type: sharePost.type || 'image',
      });
      
      // Increment share count on original post
      await shareMutation.mutateAsync(sharePost._id);
      
      toast.success("Shared to your timeline! 🔄");
      setShowShareModal(false);
      setSharePost(null);
    } catch (error) {
      console.error('Failed to share to timeline:', error);
      toast.error("Failed to share");
    }
  };

  // Share to friend (DM)
  const handleShareToFriend = (friend: any) => {
    if (!sharePost || !currentUser) return;
    
    // Create a message with the post link
    const chatKey = [currentUser._id, friend._id].sort().join("_");
    const existingMessages = JSON.parse(localStorage.getItem(`chat_${chatKey}`) || '[]');
    
    const newMessage = {
      id: Date.now().toString(),
      senderId: currentUser._id,
      text: `Check out this post from @${sharePost.user.username}! 🔥\n\n"${sharePost.caption?.slice(0, 100) || 'No caption'}${sharePost.caption?.length > 100 ? '...' : ''}"`,
      image: sharePost.mediaUrl,
      timestamp: new Date().toISOString(),
      status: "sent",
      isSharedPost: true,
      sharedPostId: sharePost._id,
    };
    
    localStorage.setItem(`chat_${chatKey}`, JSON.stringify([...existingMessages, newMessage]));
    
    // Save conversation metadata
    const metaKey = `conv_meta_${friend._id}`;
    localStorage.setItem(metaKey, JSON.stringify({
      recipientName: friend.displayName,
      recipientUsername: friend.username,
      recipientAvatar: friend.avatar,
      isOnline: friend.isOnline || false
    }));
    
    // Increment share count
    shareMutation.mutate(sharePost._id);
    
    toast.success(`Shared to ${friend.displayName}! 📤`);
    setShowShareToFriend(false);
    setShowShareModal(false);
    setSharePost(null);
    setFriendSearchQuery("");
  };

  // Share to other social media
  const handleShareToSocial = (platform: string) => {
    if (!sharePost) return;
    
    const postUrl = `${window.location.origin}/post/${sharePost._id}`;
    const text = `Check out this post on Tolanice: "${sharePost.caption?.slice(0, 100) || 'Amazing content!'}"`;
    
    let shareUrl = '';
    
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}&quote=${encodeURIComponent(text)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(text)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + postUrl)}`;
        break;
      case 'telegram':
        shareUrl = `https://t.me/share/url?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(text)}`;
        break;
      case 'copy':
        navigator.clipboard.writeText(postUrl);
        toast.success("Link copied to clipboard! 📋");
        shareMutation.mutate(sharePost._id);
        setShowShareModal(false);
        setSharePost(null);
        return;
      default:
        // Use native share if available
        if (navigator.share) {
          navigator.share({
            title: `Post by ${sharePost.user.username}`,
            text: text,
            url: postUrl,
          });
          shareMutation.mutate(sharePost._id);
          setShowShareModal(false);
          setSharePost(null);
          return;
        }
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
      shareMutation.mutate(sharePost._id);
    }
    
    setShowShareModal(false);
    setSharePost(null);
  };

  // Filter friends for share
  const filteredFriends = allUsers.filter(
    (user) => user._id !== currentUser?._id
  );

  const handleReport = (post: any) => {
    setReportPost(post);
    setShowReportModal(true);
    setShowMoreMenu(false);
    setShowDesktopMoreMenu(null);
  };

  const handleDeletePost = (postId: string) => {
    // Show iOS-style confirmation modal
    setDeleteConfirmPostId(postId);
    setShowDesktopMoreMenu(null);
    setShowMoreMenu(false);
  };

  const confirmDeletePost = () => {
    if (!deleteConfirmPostId) return;

    const postId = deleteConfirmPostId;
    setDeleteConfirmPostId(null);
    
    // Start delete animation
    setDeletingPostId(postId);

    // Wait for animation then delete
    setTimeout(() => {
      deleteMutation.mutate(postId, {
        onSuccess: () => {
          toast.success("Gossip deleted! 🗑️");
          setDeletingPostId(null);
        },
        onError: () => {
          toast.error("Failed to delete post");
          setDeletingPostId(null);
        },
      });
    }, 800); // Animation duration
  };

  const handleEditPost = (post: any) => {
    setEditingPost(post);
    setEditCaption(post.caption || "");
    setShowMoreMenu(false);
    setShowDesktopMoreMenu(null);
  };

  const handleSaveEdit = () => {
    if (!editingPost || !editCaption.trim()) return;
    
    // TODO: Add API call to update post when backend endpoint is ready
    // For now, show success message
    toast.success("Edit saved! (Backend update pending)");
    setEditingPost(null);
    setEditCaption("");
  };

  const handleCancelEdit = () => {
    setEditingPost(null);
    setEditCaption("");
  };

  const handleOpenPreview = (post: any) => {
    setPreviewPost(post);
    setShowPreview(true);
  };

  const handleInviteOthers = () => {
    if (navigator.share && previewPost) {
      navigator.share({
        title: `Join the gossip: ${previewPost.caption}`,
        text: `Hey! Join me in discussing this gossip on Tolanice 🔥`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Invite link copied! Share with friends 🔥");
    }
  };

  if (isLoading) {
    return (
      <div className="relative h-full w-full bg-background flex items-center justify-center">
        <div className="text-foreground">Loading posts...</div>
        <BottomNav />
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="relative h-full w-full bg-background flex items-center justify-center">
        <div className="text-center text-foreground">
          <p className="text-xl mb-2">No posts yet</p>
          <p className="text-sm text-muted-foreground">Create your first post to get started!</p>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {/* Desktop Layout - Grid */}
      <div className="hidden lg:block h-full bg-background overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        <div className="max-w-7xl mx-auto p-6 pl-24 pr-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-24">
            {posts.map((post, index) => {
              const isVideo = post.mediaType === 'video' || post.mediaUrl?.includes('.mp4') || post.mediaUrl?.includes('.webm');
              const postIsLiked = post.likes.includes(currentUser?._id || '');
              const isDeleting = deletingPostId === post._id;
              
              return (
                <motion.div
                  key={post._id}
                  className="bg-card rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-all cursor-pointer"
                  onClick={() => handleOpenPreview(post)}
                  animate={isDeleting ? {
                    scale: [1, 1.05, 0.95, 0],
                    rotate: [0, -5, 5, -10],
                    opacity: [1, 0.8, 0.5, 0],
                    y: [0, -20, 20, 100],
                  } : {}}
                  transition={{ duration: 0.8, ease: "easeInOut" }}
                  style={{ display: isDeleting ? 'block' : 'block' }}
                >
                  {/* Author Header - Twitter Style */}
                  <div className="flex items-center justify-between p-4 border-b border-border">
                    <div className="flex items-center gap-3">
                      <img
                        src={post.user.avatar}
                        alt={post.user.username}
                        className="w-10 h-10 rounded-full border-2 border-border"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground text-sm">{post.user.displayName}</p>
                          {isColoredGossip(post) && (
                            <span className="text-xs text-muted-foreground">gossiped</span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">@{post.user.username}</p>
                      </div>
                    </div>
                    {/* Three-dot menu for post owner */}
                    {post.user._id === currentUser?._id ? (
                      <div className="relative">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowDesktopMoreMenu(showDesktopMoreMenu === post._id ? null : post._id);
                          }}
                          className="p-2 hover:bg-secondary rounded-full transition-colors"
                        >
                          <MoreHorizontal className="w-5 h-5 text-muted-foreground" />
                        </button>
                        {showDesktopMoreMenu === post._id && (
                          <div className="absolute right-0 top-full mt-2 bg-card border border-border rounded-lg shadow-lg z-50 overflow-hidden min-w-[180px]">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditPost(post);
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-accent/10 text-accent flex items-center gap-2 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                              <span className="text-sm font-medium">Edit Gossip</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeletePost(post._id);
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-destructive/10 text-destructive flex items-center gap-2 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span className="text-sm font-medium">Delete Gossip</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <motion.button 
                        onClick={(e) => handleNice(post.user._id, e)}
                        className={cn(
                          "px-4 py-1.5 rounded-full text-sm font-medium transition-all relative overflow-hidden",
                          isNiced(post.user._id)
                            ? "bg-accent/20 text-accent border border-accent"
                            : "bg-accent hover:bg-accent/90 text-white"
                        )}
                        whileTap={{ scale: 0.95 }}
                      >
                        <AnimatePresence mode="wait">
                          {isNiced(post.user._id) ? (
                            <motion.span
                              key="niced"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Niced
                            </motion.span>
                          ) : (
                            <motion.span
                              key="nice"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                            >
                              Nice
                            </motion.span>
                          )}
                        </AnimatePresence>
                        {animatingNice === post.user._id && (
                          <motion.div
                            className="absolute inset-0 flex items-center justify-center"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 0.6 }}
                          >
                            <Sparkles className="w-4 h-4 text-yellow-400" />
                          </motion.div>
                        )}
                      </motion.button>
                    )}
                  </div>

                  {/* Media */}
                  <div className="relative w-full aspect-square bg-muted">
                    {isVideo ? (
                      <>
                        <video
                          src={post.mediaUrl}
                          className="w-full h-full object-cover"
                          muted
                          loop
                          playsInline
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center hover:scale-110 transition-transform">
                            <Play className="w-8 h-8 text-black ml-1" fill="currentColor" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  {/* Engagement Bar */}
                  <div className="flex items-center gap-6 p-4 border-b border-border">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (currentUser) {
                          likeMutation.mutate({
                            postId: post._id,
                            userId: currentUser._id,
                          });
                        }
                      }}
                      className="flex items-center gap-2 hover:text-accent transition-colors"
                    >
                      <Heart className={cn(
                        "w-5 h-5",
                        postIsLiked ? "fill-accent text-accent" : "text-muted-foreground"
                      )} />
                      <span className="text-sm text-foreground">{post.likeCount}</span>
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentIndex(index);
                        setShowGossipDialog(true);
                      }}
                      className="flex items-center gap-2 hover:text-accent transition-colors"
                    >
                      <MessageCircle className="w-5 h-5 text-muted-foreground" />
                      <span className="text-sm text-foreground">{post.commentCount || 0}</span>
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        openShareModal(post);
                      }}
                      className="flex items-center gap-2 hover:text-accent transition-colors"
                    >
                      <Send className="w-5 h-5 text-muted-foreground" />
                      <span className="text-sm text-foreground">{post.shares || 0}</span>
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSave(post._id);
                      }}
                      className="ml-auto relative"
                    >
                      <motion.div
                        animate={animatingSave === post._id ? { scale: [1, 1.3, 1] } : {}}
                        transition={{ duration: 0.3 }}
                      >
                        <Bookmark className={cn(
                          "w-5 h-5 transition-all",
                          isPostSaved(post._id) ? "fill-foreground text-foreground" : "text-muted-foreground"
                        )} />
                      </motion.div>
                    </button>
                  </div>

                  {/* Caption */}
                  <div className="p-4">
                    <p className="text-sm text-foreground leading-relaxed">{post.caption}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Layout - Ripple Feed */}
      <div className="lg:hidden h-full overflow-y-auto overflow-x-hidden">
        {/* Stories Bar */}
        <Stories />
        
        <RippleFeed
          posts={posts}
          onOpenShare={(post) => openShareModal(post)}
          onOpenComments={(post, index) => {
            setCurrentIndex(index);
            setShowGossipDialog(true);
          }}
        />
      </div>

      {/* Gossip Dialog - Outside both desktop and mobile layouts */}
      <AnimatePresence>
        {showGossipDialog && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30 }}
            className="fixed inset-x-0 bottom-0 lg:inset-0 lg:flex lg:items-center lg:justify-center h-[85vh] lg:h-auto bg-background lg:bg-black/50 rounded-t-3xl lg:rounded-none z-[100] flex flex-col"
          >
            {/* Desktop container */}
            <div className="w-full h-full lg:w-[600px] lg:h-[80vh] lg:max-h-[700px] bg-background lg:rounded-2xl flex flex-col lg:shadow-2xl">
            {/* Header */}
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-foreground">
                  🔥 Join the gossip
                </h3>
                <button onClick={() => setShowGossipDialog(false)}>
                  <X className="w-6 h-6 text-foreground" />
                </button>
              </div>
              {/* Invite Others Button */}
              <button
                onClick={handleInviteOthers}
                className="w-full py-2 px-4 bg-accent hover:bg-accent/90 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Users className="w-4 h-4" />
                <span className="text-sm font-medium">Invite others to join this gossip</span>
              </button>
            </div>

            {/* Gossips List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <AnimatePresence>
              {(currentPost?.comments || []).filter((g: any) => !hiddenGossips.has(g._id)).map((gossip: any) => (
                <motion.div 
                  key={gossip._id} 
                  className="space-y-2"
                  initial={{ opacity: 1, x: 0 }}
                  animate={deletingGossipId === gossip._id 
                    ? { opacity: 0, x: 300, scale: 0.8 } 
                    : { opacity: 1, x: 0, scale: 1 }
                  }
                  exit={{ opacity: 0, x: 300, scale: 0.8 }}
                  transition={{ duration: 0.4, ease: "easeInOut" }}
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={gossip.user?.avatar || '/defaultprofile.jpg'}
                      alt={gossip.user?.username || 'User'}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="bg-secondary rounded-2xl px-4 py-3 relative group">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-sm text-foreground">{gossip.user?.username || 'User'}</p>
                              {gossip.edited && <span className="text-xs text-muted-foreground">(edited)</span>}
                            </div>
                            {/* Inline Edit Mode */}
                            {editingGossip?._id === gossip._id ? (
                              <div className="mt-2 space-y-2">
                                <textarea
                                  value={editGossipText}
                                  onChange={(e) => setEditGossipText(e.target.value)}
                                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground text-sm resize-none outline-none focus:ring-2 focus:ring-accent"
                                  rows={3}
                                  autoFocus
                                />
                                <div className="flex items-center gap-2 justify-end">
                                  <button
                                    onClick={() => { setEditingGossip(null); setEditGossipText(""); }}
                                    className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={handleSaveGossipEdit}
                                    disabled={!editGossipText.trim()}
                                    className="px-3 py-1.5 bg-accent text-white text-sm rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50"
                                  >
                                    Save
                                  </button>
                                </div>
                              </div>
                            ) : (
                              gossip.text && <p className="text-foreground text-sm mt-1">{gossip.text}</p>
                            )}
                          </div>
                          {/* 3-dot menu - show for own comments or post owner */}
                          {(gossip.user?._id === currentUser?._id || currentPost?.user?._id === currentUser?._id) && (
                            <div className="relative">
                              <button 
                                onClick={() => setGossipMenuId(gossipMenuId === gossip._id ? null : gossip._id)}
                                className="p-1 rounded-full hover:bg-background/50 transition-colors opacity-0 group-hover:opacity-100"
                              >
                                <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                              </button>
                              {/* Dropdown Menu */}
                              <AnimatePresence>
                                {gossipMenuId === gossip._id && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: -5 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: -5 }}
                                    className="absolute right-0 top-8 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden min-w-[140px]"
                                  >
                                    {/* Edit - only for comment owner */}
                                    {gossip.user?._id === currentUser?._id && (
                                      <button
                                        onClick={() => handleEditGossip(gossip)}
                                        className="w-full px-4 py-2.5 text-left hover:bg-secondary/50 text-foreground flex items-center gap-2 transition-colors text-sm"
                                      >
                                        <Edit2 className="w-4 h-4" />
                                        Edit
                                      </button>
                                    )}
                                    {/* Hide - for anyone */}
                                    <button
                                      onClick={() => handleHideGossip(gossip._id)}
                                      className="w-full px-4 py-2.5 text-left hover:bg-secondary/50 text-foreground flex items-center gap-2 transition-colors text-sm"
                                    >
                                      <EyeOff className="w-4 h-4" />
                                      Hide
                                    </button>
                                    {/* Delete - for comment owner or post owner */}
                                    <button
                                      onClick={() => handleDeleteGossip(gossip._id)}
                                      className="w-full px-4 py-2.5 text-left hover:bg-destructive/10 text-destructive flex items-center gap-2 transition-colors text-sm"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      Delete
                                    </button>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}
                        </div>
                        {gossip.image && (
                          <img 
                            src={gossip.image} 
                            alt="Comment attachment" 
                            className="mt-2 rounded-lg max-h-48 object-cover"
                          />
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 ml-4">
                        <button className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(gossip.createdAt), { addSuffix: true })}
                        </button>
                        <button 
                          onClick={() => setReplyingTo(gossip._id)}
                          className="text-xs text-accent font-medium hover:underline"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Replies */}
                  {gossip.replies && gossip.replies.length > 0 && (
                    <div className="ml-14 space-y-2">
                      {gossip.replies.map((reply: any, idx: number) => (
                        <div key={reply._id || idx} className="flex items-start gap-3 group/reply">
                          <img
                            src={reply.user?.avatar || '/defaultprofile.jpg'}
                            alt={reply.user?.username || 'User'}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div className="flex-1">
                            <div className="bg-secondary/50 rounded-2xl px-4 py-2 relative">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="font-semibold text-xs text-foreground">{reply.user?.username || 'User'}</p>
                                    {reply.edited && <span className="text-[10px] text-muted-foreground">(edited)</span>}
                                  </div>
                                  {reply.text && <p className="text-foreground text-sm mt-1">{reply.text}</p>}
                                </div>
                                {/* Delete button for reply - show for reply owner, comment owner, or post owner */}
                                {(reply.user?._id === currentUser?._id || 
                                  gossip.user?._id === currentUser?._id || 
                                  currentPost?.user?._id === currentUser?._id) && (
                                  <button
                                    onClick={() => handleDeleteReply(gossip._id, reply._id)}
                                    className="p-1 rounded-full hover:bg-destructive/20 transition-colors opacity-0 group-hover/reply:opacity-100"
                                    title="Delete reply"
                                  >
                                    <Trash2 className="w-3 h-3 text-destructive" />
                                  </button>
                                )}
                              </div>
                              {reply.image && (
                                <img 
                                  src={reply.image} 
                                  alt="Reply attachment" 
                                  className="mt-2 rounded-lg max-h-32 object-cover"
                                />
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-1 ml-2">
                              <span className="text-[10px] text-muted-foreground">
                                {reply.createdAt ? formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true }) : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
              </AnimatePresence>
              {(currentPost?.comments || []).length === 0 && (
                <div className="text-center py-12">
                  <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-foreground font-medium">No gossip yet</p>
                  <p className="text-muted-foreground text-sm">Be the first to share!</p>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border bg-background">
              {replyingTo && (
                <div className="mb-2 px-3 py-2 bg-secondary/50 rounded-lg flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Replying to @{(currentPost?.comments || []).find((g: any) => g._id === replyingTo)?.user?.username || 'user'}
                  </p>
                  <button onClick={() => setReplyingTo(null)}>
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>
              )}
              {/* Comment Image Preview */}
              {commentImage && (
                <div className="mb-2 relative inline-block">
                  <img src={commentImage} alt="Attachment" className="h-20 rounded-lg object-cover" />
                  <button 
                    onClick={() => { setCommentImage(null); setCommentImageFile(null); }}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-destructive rounded-full flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <img
                  src={currentUser?.avatar}
                  alt="You"
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="flex-1 flex items-center gap-2 bg-secondary rounded-full px-4 py-2">
                  <input
                    type="text"
                    value={gossipText}
                    onChange={(e) => setGossipText(e.target.value)}
                    placeholder="Share your gossip..."
                    className="flex-1 bg-transparent outline-none text-foreground placeholder:text-muted-foreground text-sm"
                    onKeyPress={(e) => e.key === 'Enter' && handleGossipSubmit()}
                  />
                  <div className="relative">
                    <button 
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Smile className="w-5 h-5" />
                    </button>
                    {/* Emoji Picker */}
                    <AnimatePresence>
                      {showEmojiPicker && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute bottom-10 right-0 bg-card border border-border rounded-xl p-3 shadow-xl z-50 w-64"
                        >
                          <div className="grid grid-cols-8 gap-1">
                            {['😀', '😂', '😍', '🥰', '😎', '🤔', '😢', '😡', '👍', '👎', '❤️', '🔥', '💯', '🎉', '👏', '🙌', '💪', '🤝', '👀', '💀', '😭', '🥺', '✨', '💫', '🌟', '⭐', '💖', '💕', '😊', '🤣', '😅', '🙄'].map((emoji) => (
                              <button
                                key={emoji}
                                onClick={() => {
                                  setGossipText(prev => prev + emoji);
                                  setShowEmojiPicker(false);
                                }}
                                className="w-7 h-7 flex items-center justify-center hover:bg-secondary rounded text-lg transition-colors"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <button 
                    onClick={() => commentImageRef.current?.click()}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>
                  <input
                    ref={commentImageRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCommentImageSelect}
                    className="hidden"
                  />
                </div>
                {(gossipText.trim() || commentImage) && (
                  <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    onClick={handleGossipSubmit}
                    className="w-10 h-10 rounded-full bg-accent flex items-center justify-center hover:bg-accent/90 transition-colors"
                  >
                    <Send className="w-5 h-5 text-white" />
                  </motion.button>
                )}
              </div>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* iOS-Style Delete Confirmation Modal for Gossips (Comments) */}
      <AnimatePresence>
        {deleteConfirmGossip && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4"
            onClick={() => setDeleteConfirmGossip(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-[280px] bg-card/95 backdrop-blur-xl rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="pt-5 pb-4 px-4 text-center">
                <h3 className="text-lg font-semibold text-foreground mb-1">Delete Gossip</h3>
                <p className="text-sm text-muted-foreground">Are you sure you want to delete this gossip? This action cannot be undone.</p>
              </div>
              
              {/* Buttons */}
              <div className="border-t border-border">
                <button
                  onClick={confirmDeleteGossip}
                  className="w-full py-3.5 text-destructive font-semibold text-[17px] hover:bg-destructive/10 transition-colors border-b border-border"
                >
                  Delete
                </button>
                <button
                  onClick={() => setDeleteConfirmGossip(null)}
                  className="w-full py-3.5 text-accent font-medium text-[17px] hover:bg-accent/10 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* iOS-Style Delete Confirmation Modal for Posts */}
      <AnimatePresence>
        {deleteConfirmPostId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4"
            onClick={() => setDeleteConfirmPostId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-[280px] bg-card/95 backdrop-blur-xl rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="pt-5 pb-4 px-4 text-center">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-destructive/10 flex items-center justify-center">
                  <Trash2 className="w-6 h-6 text-destructive" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Delete Post?</h3>
                <p className="text-sm text-muted-foreground">This post will be permanently deleted. This action cannot be undone.</p>
              </div>
              
              {/* Buttons */}
              <div className="border-t border-border">
                <button
                  onClick={confirmDeletePost}
                  className="w-full py-3.5 text-destructive font-semibold text-[17px] hover:bg-destructive/10 transition-colors border-b border-border"
                >
                  Delete
                </button>
                <button
                  onClick={() => setDeleteConfirmPostId(null)}
                  className="w-full py-3.5 text-accent font-medium text-[17px] hover:bg-accent/10 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile More Menu (Edit & Delete) */}
      <AnimatePresence>
        {showMoreMenu && currentPost && currentPost.user._id === currentUser?._id && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[100] flex items-end lg:items-center lg:justify-center"
            onClick={() => setShowMoreMenu(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30 }}
              className="w-full lg:w-auto lg:min-w-[400px] bg-background rounded-t-3xl lg:rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Manage Gossip</h3>
                  <button
                    onClick={() => setShowMoreMenu(false)}
                    className="p-2 hover:bg-secondary rounded-full"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-2">
                  {/* Edit Button */}
                  <button
                    onClick={() => handleEditPost(currentPost)}
                    className="w-full px-4 py-4 bg-accent/10 hover:bg-accent/20 text-accent rounded-xl flex items-center gap-3 transition-colors"
                  >
                    <Edit2 className="w-5 h-5" />
                    <div className="text-left flex-1">
                      <p className="font-semibold">Edit Gossip</p>
                      <p className="text-xs text-muted-foreground">Change your caption</p>
                    </div>
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDeletePost(currentPost._id)}
                    className="w-full px-4 py-4 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-xl flex items-center gap-3 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                    <div className="text-left flex-1">
                      <p className="font-semibold">Delete Gossip</p>
                      <p className="text-xs text-muted-foreground">Remove permanently</p>
                    </div>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Caption Dialog */}
      <AnimatePresence>
        {editingPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[150] flex items-end lg:items-center lg:justify-center"
            onClick={handleCancelEdit}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30 }}
              className="w-full lg:w-[600px] bg-background rounded-t-3xl lg:rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-border flex items-center justify-between">
                <button
                  onClick={handleCancelEdit}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <h3 className="text-lg font-semibold text-foreground">Edit Gossip</h3>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editCaption.trim()}
                  className="px-4 py-2 bg-accent text-white rounded-full font-medium hover:bg-accent/90 transition-colors disabled:opacity-50"
                >
                  Save
                </button>
              </div>

              <div className="p-4">
                {/* Post Preview */}
                <div className="mb-4 rounded-xl overflow-hidden">
                  <img
                    src={editingPost.mediaUrl}
                    alt="Post"
                    className="w-full h-48 object-cover"
                  />
                </div>

                {/* Edit Caption */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Caption</label>
                  <textarea
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    placeholder="Write a caption..."
                    className="w-full h-32 px-4 py-3 bg-secondary border border-border rounded-xl resize-none outline-none focus:ring-2 focus:ring-accent focus:border-transparent text-foreground placeholder:text-muted-foreground"
                    maxLength={500}
                  />
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>{editCaption.length}/500 characters</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Screen Preview Modal */}
      <AnimatePresence>
        {showPreview && previewPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-[200] flex items-center justify-center"
            onClick={() => setShowPreview(false)}
          >
            {/* Content */}
            <div 
              className="relative w-full h-full lg:w-auto lg:h-auto lg:max-w-4xl lg:max-h-[90vh] flex flex-col lg:flex-row"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile Header with Author Info */}
              <div className="lg:hidden absolute top-0 left-0 right-0 z-10 p-4 bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        setAuthorPictureUser(previewPost.user);
                        setShowAuthorPicture(true);
                        setAuthorPicZoom(1);
                        setAuthorPicLiked(false);
                        setAuthorPicLikes(Math.floor(Math.random() * 50));
                        setAuthorPicComments([]);
                      }}
                      className="relative group"
                    >
                      <img
                        src={previewPost.user.avatar}
                        alt={previewPost.user.username}
                        className="w-12 h-12 rounded-full object-cover border-2 border-white/30"
                      />
                    </button>
                    <button
                      onClick={() => {
                        setShowPreview(false);
                        navigate(`/profile/${previewPost.user._id}`);
                      }}
                      className="text-left"
                    >
                      <p className="font-semibold text-white hover:underline">{previewPost.user.displayName}</p>
                      <p className="text-sm text-white/70">@{previewPost.user.username}</p>
                    </button>
                  </div>
                  <button
                    onClick={() => setShowPreview(false)}
                    className="w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center transition-colors"
                  >
                    <X className="w-6 h-6 text-white" />
                  </button>
                </div>
                {/* Caption on mobile */}
                <p className="mt-3 text-white text-sm">{previewPost.caption}</p>
              </div>

              {/* Close button - Desktop only */}
              <button
                onClick={() => setShowPreview(false)}
                className="hidden lg:flex absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 items-center justify-center transition-colors"
              >
                <X className="w-6 h-6 text-white" />
              </button>

              {/* Media */}
              <div className="flex-1 flex items-center justify-center bg-black">
                {previewPost.mediaType === 'video' || previewPost.mediaUrl?.includes('.mp4') || previewPost.mediaUrl?.includes('.webm') ? (
                  <video
                    src={previewPost.mediaUrl}
                    controls
                    autoPlay
                    loop
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={previewPost.mediaUrl}
                    alt={previewPost.caption}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              {/* Join Gossip Button - Floating on mobile, sidebar on desktop */}
              <div className="absolute bottom-20 lg:bottom-auto left-4 right-4 lg:left-auto lg:right-0 lg:relative lg:w-80 lg:bg-background lg:border-l lg:border-border flex flex-col">
                {/* Desktop info panel */}
                <div className="hidden lg:flex flex-col h-full">
                  {/* Author info */}
                  <div className="p-4 border-b border-border">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          setAuthorPictureUser(previewPost.user);
                          setShowAuthorPicture(true);
                          setAuthorPicZoom(1);
                          setAuthorPicLiked(false);
                          setAuthorPicLikes(Math.floor(Math.random() * 50));
                          setAuthorPicComments([]);
                        }}
                        className="relative group"
                      >
                        <img
                          src={previewPost.user.avatar}
                          alt={previewPost.user.username}
                          className="w-12 h-12 rounded-full object-cover transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/20 transition-colors" />
                      </button>
                      <button
                        onClick={() => {
                          setShowPreview(false);
                          navigate(`/profile/${previewPost.user._id}`);
                        }}
                        className="text-left hover:opacity-80 transition-opacity"
                      >
                        <p className="font-semibold text-foreground hover:underline">{previewPost.user.displayName}</p>
                        <p className="text-sm text-muted-foreground">@{previewPost.user.username}</p>
                      </button>
                    </div>
                    <p className="mt-3 text-foreground">{previewPost.caption}</p>
                  </div>

                  {/* Actions */}
                  <div className="p-4 space-y-3">
                    <button
                      onClick={() => {
                        setShowPreview(false);
                        setCurrentIndex(posts.findIndex(p => p._id === previewPost._id));
                        setShowGossipDialog(true);
                      }}
                      className="w-full py-3 px-4 bg-accent hover:bg-accent/90 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-5 h-5" />
                      <span className="font-medium">🔥 Join the gossip</span>
                    </button>
                    <button
                      onClick={handleInviteOthers}
                      className="w-full py-3 px-4 bg-secondary hover:bg-secondary/80 text-foreground rounded-lg flex items-center justify-center gap-2 transition-colors"
                    >
                      <Users className="w-5 h-5" />
                      <span className="font-medium">Invite others</span>
                    </button>
                  </div>
                </div>

                {/* Mobile floating button */}
                <div className="lg:hidden">
                  <button
                    onClick={() => {
                      setShowPreview(false);
                      setCurrentIndex(posts.findIndex(p => p._id === previewPost._id));
                      setShowGossipDialog(true);
                    }}
                    className="w-full py-3 px-6 bg-accent hover:bg-accent/90 text-white rounded-full flex items-center justify-center gap-2 transition-colors shadow-xl"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span className="font-medium">🔥 Join the gossip</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Author Profile Picture Preview Modal */}
      <AnimatePresence>
        {showAuthorPicture && authorPictureUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[250] flex flex-col"
            onClick={() => {
              setShowAuthorPicture(false);
              setAuthorPicZoom(1);
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <button
                onClick={() => {
                  setShowAuthorPicture(false);
                  setAuthorPicZoom(1);
                }}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-6 h-6 text-white" />
              </button>
              <div className="flex items-center gap-3">
                <img src={authorPictureUser.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                <div>
                  <p className="text-white font-semibold text-sm">{authorPictureUser.displayName}</p>
                  <p className="text-white/60 text-xs">Profile Photo</p>
                </div>
              </div>
              <div className="w-10" />
            </div>

            {/* Image Container with Zoom */}
            <div 
              className="flex-1 flex items-center justify-center overflow-hidden p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.img
                src={authorPictureUser.avatar}
                alt="Profile"
                className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl"
                style={{ 
                  transform: `scale(${authorPicZoom})`,
                  transition: 'transform 0.2s ease-out'
                }}
                drag={authorPicZoom > 1}
                dragConstraints={{ left: -100, right: 100, top: -100, bottom: 100 }}
              />
            </div>

            {/* Zoom Controls */}
            <div 
              className="absolute left-1/2 -translate-x-1/2 bottom-48 flex items-center gap-2 bg-black/60 backdrop-blur-xl rounded-full px-4 py-2"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setAuthorPicZoom(Math.max(0.5, authorPicZoom - 0.25))}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                disabled={authorPicZoom <= 0.5}
              >
                <Minus className="w-5 h-5 text-white" />
              </button>
              <span className="text-white font-medium min-w-[60px] text-center">{Math.round(authorPicZoom * 100)}%</span>
              <button
                onClick={() => setAuthorPicZoom(Math.min(3, authorPicZoom + 0.25))}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                disabled={authorPicZoom >= 3}
              >
                <Plus className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Bottom Actions & Comments */}
            <div 
              className="bg-black/80 backdrop-blur-xl border-t border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Like & Comment Stats */}
              <div className="flex items-center gap-6 p-4 border-b border-white/10">
                <button
                  onClick={() => {
                    setAuthorPicLiked(!authorPicLiked);
                    setAuthorPicLikes(prev => authorPicLiked ? prev - 1 : prev + 1);
                    if (!authorPicLiked) {
                      toast.success("Liked profile photo! ❤️");
                    }
                  }}
                  className="flex items-center gap-2 group"
                >
                  <motion.div
                    whileTap={{ scale: 0.8 }}
                    animate={authorPicLiked ? { scale: [1, 1.3, 1] } : {}}
                  >
                    <Heart className={cn(
                      "w-7 h-7 transition-colors",
                      authorPicLiked ? "fill-red-500 text-red-500" : "text-white group-hover:text-red-400"
                    )} />
                  </motion.div>
                  <span className="text-white font-medium">{authorPicLikes}</span>
                </button>
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-7 h-7 text-white" />
                  <span className="text-white font-medium">{authorPicComments.length}</span>
                </div>
              </div>

              {/* Comments List */}
              {authorPicComments.length > 0 && (
                <div className="max-h-32 overflow-y-auto p-4 space-y-3 scrollbar-hide">
                  {authorPicComments.map((comment) => (
                    <div key={comment.id} className="flex items-start gap-3">
                      <img src={comment.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                      <div className="flex-1">
                        <p className="text-white text-sm">
                          <span className="font-semibold">{comment.username}</span>{' '}
                          <span className="text-white/80">{comment.text}</span>
                        </p>
                        <p className="text-white/40 text-xs mt-1">{comment.createdAt}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Comment Input */}
              <div className="flex items-center gap-3 p-4">
                <img src={currentUser?.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                <div className="flex-1 flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                  <input
                    type="text"
                    value={authorPicCommentText}
                    onChange={(e) => setAuthorPicCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 bg-transparent outline-none text-white placeholder:text-white/50 text-sm"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && authorPicCommentText.trim() && currentUser) {
                        const newComment = {
                          id: Date.now().toString(),
                          username: currentUser.username,
                          avatar: currentUser.avatar,
                          text: authorPicCommentText.trim(),
                          createdAt: 'Just now'
                        };
                        setAuthorPicComments([...authorPicComments, newComment]);
                        setAuthorPicCommentText('');
                        toast.success("Comment added! 💬");
                      }
                    }}
                  />
                </div>
                {authorPicCommentText.trim() && (
                  <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    onClick={() => {
                      if (authorPicCommentText.trim() && currentUser) {
                        const newComment = {
                          id: Date.now().toString(),
                          username: currentUser.username,
                          avatar: currentUser.avatar,
                          text: authorPicCommentText.trim(),
                          createdAt: 'Just now'
                        };
                        setAuthorPicComments([...authorPicComments, newComment]);
                        setAuthorPicCommentText('');
                        toast.success("Comment added! 💬");
                      }
                    }}
                    className="w-10 h-10 rounded-full bg-accent flex items-center justify-center hover:bg-accent/90 transition-colors"
                  >
                    <Send className="w-5 h-5 text-white" />
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Modal - Centered with scroll */}
      <AnimatePresence>
        {showShareModal && sharePost && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4"
              onClick={() => { setShowShareModal(false); setSharePost(null); setShowShareToFriend(false); }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="w-full max-w-[380px] max-h-[80vh] bg-card rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header - Fixed */}
                <div className="px-4 py-3 border-b border-border flex items-center justify-between flex-shrink-0">
                  <h3 className="text-base font-bold text-foreground">Share Post</h3>
                  <button
                    onClick={() => { setShowShareModal(false); setSharePost(null); setShowShareToFriend(false); }}
                    className="w-7 h-7 rounded-full hover:bg-secondary flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-foreground" />
                  </button>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto">
                  {/* Post Preview */}
                  <div className="px-4 py-3 border-b border-border">
                    <div className="flex items-center gap-3">
                      <img
                        src={sharePost.user?.avatar}
                        alt={sharePost.user?.username}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-foreground">{sharePost.user?.displayName}</p>
                        <p className="text-xs text-muted-foreground truncate">{sharePost.caption?.slice(0, 40) || 'No caption'}{sharePost.caption?.length > 40 ? '...' : ''}</p>
                      </div>
                      {sharePost.mediaUrl && (
                        <img
                          src={sharePost.mediaUrl}
                          alt="Post"
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                      )}
                    </div>
                  </div>

                  {/* Share Options */}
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

                      {/* Share to Social Media */}
                      <div className="pt-4 border-t border-border mt-2">
                        <p className="text-sm font-medium text-muted-foreground mb-3">Share to other platforms</p>
                        <div className="flex items-center justify-around">
                          <button
                            onClick={() => handleShareToSocial('facebook')}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-11 h-11 rounded-full bg-[#1877F2] flex items-center justify-center">
                              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                              </svg>
                            </div>
                            <span className="text-xs text-foreground">Facebook</span>
                          </button>

                          <button
                            onClick={() => handleShareToSocial('twitter')}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-11 h-11 rounded-full bg-black flex items-center justify-center">
                              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                              </svg>
                            </div>
                            <span className="text-xs text-foreground">X</span>
                          </button>

                          <button
                            onClick={() => handleShareToSocial('whatsapp')}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-11 h-11 rounded-full bg-[#25D366] flex items-center justify-center">
                              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                              </svg>
                            </div>
                            <span className="text-xs text-foreground">WhatsApp</span>
                          </button>

                          <button
                            onClick={() => handleShareToSocial('copy')}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center">
                              <Copy className="w-5 h-5 text-foreground" />
                            </div>
                            <span className="text-xs text-foreground">Copy Link</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Share to Friend - User Selection */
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
                            className="flex-1 px-4 py-2 bg-secondary rounded-full text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent"
                            autoFocus
                          />
                        </div>
                      </div>

                      {/* Friends List */}
                      <div className="flex-1 overflow-y-auto p-3 min-h-[200px] max-h-[300px]">
                        {filteredFriends.length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground text-sm">
                            {friendSearchQuery ? 'No users found' : 'Search for friends to share with'}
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

      {/* Bottom Nav - Hide when gossip dialog is open */}
      {!showGossipDialog && <BottomNav />}
    </div>
  );
};

export default Feed;
