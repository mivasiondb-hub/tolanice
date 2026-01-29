import Notification from '../models/Notification.js';

/**
 * Notification Service - Helper functions for creating notifications with deep linking
 * Enhanced with visual highlighting and scroll behavior support
 */

export const NotificationType = {
  LIKE: 'like',
  COMMENT: 'comment',
  FOLLOW: 'follow',
  MENTION: 'mention',
  REPOST: 'repost',
  MESSAGE: 'message',
  SYSTEM: 'system',
  REPLY: 'reply',
  LIKE_COMMENT: 'like_comment',
  LIKE_REPLY: 'like_reply'
};

export const TargetType = {
  POST: 'post',
  COMMENT: 'comment',
  REPLY: 'reply',
  PROFILE: 'profile',
  MESSAGE: 'message',
  STORY: 'story',
  SYSTEM: 'system'
};

/**
 * Create a like notification with deep link to the post
 */
export const createLikeNotification = async (postOwnerId, actorId, postId, postPreview = '', isVideo = false) => {
  const route = isVideo ? `/vins?id=${postId}&highlight=post` : `/post/${postId}?highlight=post`;
  
  return Notification.createNotification({
    recipient: postOwnerId,
    actor: actorId,
    type: NotificationType.LIKE,
    contentRef: postId,
    contentModel: 'Post',
    message: 'liked your post',
    preview: postPreview.slice(0, 100),
    // Deep linking with highlighting
    targetType: TargetType.POST,
    targetId: postId,
    route,
    highlightTarget: true,
    scrollBehavior: 'smooth',
    highlightElementId: `post-${postId}`,
    activityContext: 'on your post'
  });
};

/**
 * Create a comment notification with deep link to the post/comment
 */
export const createCommentNotification = async (postOwnerId, actorId, postId, commentText = '', commentId = null, isVideo = false) => {
  const baseRoute = isVideo ? `/vins?id=${postId}` : `/post/${postId}`;
  const route = commentId 
    ? `${baseRoute}${isVideo ? '&' : '?'}comment=${commentId}&highlight=comment`
    : `${baseRoute}?highlight=comments`;
  
  return Notification.createNotification({
    recipient: postOwnerId,
    actor: actorId,
    type: NotificationType.COMMENT,
    contentRef: postId,
    contentModel: 'Post',
    message: 'commented on your post',
    preview: commentText.slice(0, 100),
    // Deep linking with highlighting
    targetType: TargetType.COMMENT,
    targetId: commentId || postId,
    parentId: postId,
    route,
    highlightTarget: true,
    scrollBehavior: 'smooth',
    highlightElementId: commentId ? `comment-${commentId}` : null,
    activityContext: 'on your post'
  });
};

/**
 * Create a reply notification with deep link to the comment/reply
 */
export const createReplyNotification = async (commentOwnerId, actorId, postId, commentId, replyId, replyText = '', isVideo = false) => {
  const baseRoute = isVideo ? `/vins?id=${postId}` : `/post/${postId}`;
  const route = `${baseRoute}${isVideo ? '&' : '?'}comment=${commentId}&reply=${replyId}&highlight=reply`;
  
  return Notification.createNotification({
    recipient: commentOwnerId,
    actor: actorId,
    type: NotificationType.REPLY,
    contentRef: postId,
    contentModel: 'Post',
    message: 'replied to your comment',
    preview: replyText.slice(0, 100),
    // Deep linking with highlighting
    targetType: TargetType.REPLY,
    targetId: replyId,
    parentId: commentId,
    route,
    highlightTarget: true,
    scrollBehavior: 'smooth',
    highlightElementId: `reply-${replyId}`,
    activityContext: 'on your comment',
    metadata: { postId, commentId }
  });
};

/**
 * Create a like on comment notification
 */
export const createLikeCommentNotification = async (commentOwnerId, actorId, postId, commentId, commentPreview = '', isVideo = false) => {
  const baseRoute = isVideo ? `/vins?id=${postId}` : `/post/${postId}`;
  const route = `${baseRoute}${isVideo ? '&' : '?'}comment=${commentId}&highlight=comment`;
  
  return Notification.createNotification({
    recipient: commentOwnerId,
    actor: actorId,
    type: NotificationType.LIKE_COMMENT,
    contentRef: postId,
    contentModel: 'Post',
    message: 'liked your comment',
    preview: commentPreview.slice(0, 100),
    // Deep linking with highlighting
    targetType: TargetType.COMMENT,
    targetId: commentId,
    parentId: postId,
    route,
    highlightTarget: true,
    scrollBehavior: 'smooth',
    highlightElementId: `comment-${commentId}`,
    activityContext: 'on your comment'
  });
};

/**
 * Create a follow notification with deep link to the follower's profile
 */
export const createFollowNotification = async (followedUserId, actorId) => {
  return Notification.createNotification({
    recipient: followedUserId,
    actor: actorId,
    type: NotificationType.FOLLOW,
    contentRef: actorId,
    contentModel: 'User',
    message: 'started following you',
    // Deep linking with highlighting
    targetType: TargetType.PROFILE,
    targetId: actorId,
    route: `/profile/${actorId}?highlight=profile&from=notification`,
    highlightTarget: true,
    scrollBehavior: 'none',
    highlightElementId: 'profile-header',
    activityContext: null
  });
};

/**
 * Create a mention notification with deep link to the post
 */
export const createMentionNotification = async (mentionedUserId, actorId, postId, context = '', commentId = null, isVideo = false) => {
  const baseRoute = isVideo ? `/vins?id=${postId}` : `/post/${postId}`;
  const route = commentId 
    ? `${baseRoute}${isVideo ? '&' : '?'}comment=${commentId}&highlight=mention`
    : `${baseRoute}?highlight=mention`;
  
  return Notification.createNotification({
    recipient: mentionedUserId,
    actor: actorId,
    type: NotificationType.MENTION,
    contentRef: postId,
    contentModel: 'Post',
    message: commentId ? 'mentioned you in a comment' : 'mentioned you in a post',
    preview: context.slice(0, 100),
    // Deep linking with highlighting
    targetType: commentId ? TargetType.COMMENT : TargetType.POST,
    targetId: commentId || postId,
    parentId: commentId ? postId : null,
    route,
    highlightTarget: true,
    scrollBehavior: 'smooth',
    highlightElementId: commentId ? `comment-${commentId}` : `post-${postId}`,
    activityContext: commentId ? 'in a comment' : 'in a post'
  });
};

/**
 * Create a repost notification with deep link to the original post
 */
export const createRepostNotification = async (originalPostOwnerId, actorId, postId, isVideo = false) => {
  const route = isVideo ? `/vins?id=${postId}&highlight=post` : `/post/${postId}?highlight=post`;
  
  return Notification.createNotification({
    recipient: originalPostOwnerId,
    actor: actorId,
    type: NotificationType.REPOST,
    contentRef: postId,
    contentModel: 'Post',
    message: 'shared your post',
    // Deep linking with highlighting
    targetType: TargetType.POST,
    targetId: postId,
    route,
    highlightTarget: true,
    scrollBehavior: 'smooth',
    highlightElementId: `post-${postId}`,
    activityContext: null
  });
};

/**
 * Create a message notification with deep link to the chat
 */
export const createMessageNotification = async (recipientId, actorId, messagePreview = '') => {
  return Notification.createNotification({
    recipient: recipientId,
    actor: actorId,
    type: NotificationType.MESSAGE,
    contentRef: actorId,
    contentModel: 'User',
    message: 'sent you a message',
    preview: messagePreview.slice(0, 100),
    // Deep linking
    targetType: TargetType.MESSAGE,
    targetId: actorId,
    route: `/chat/${actorId}?highlight=latest`,
    highlightTarget: true,
    scrollBehavior: 'smooth',
    highlightElementId: 'latest-message',
    activityContext: null
  });
};

/**
 * Create a system notification
 */
export const createSystemNotification = async (userId, message, metadata = {}, route = null, activityContext = null) => {
  return Notification.createNotification({
    recipient: userId,
    actor: userId,
    type: NotificationType.SYSTEM,
    message,
    metadata,
    // Deep linking
    targetType: TargetType.SYSTEM,
    route: route || '/notifications',
    highlightTarget: false,
    scrollBehavior: 'none',
    activityContext
  });
};

/**
 * Parse mentions from text and create notifications
 */
export const processMentions = async (text, actorId, postId, getUserByUsername, commentId = null, isVideo = false) => {
  const mentionRegex = /@(\w+)/g;
  const mentions = text.match(mentionRegex);
  
  if (!mentions) return [];
  
  const notifications = [];
  const processedUsernames = new Set();
  
  for (const mention of mentions) {
    const username = mention.slice(1);
    
    if (processedUsernames.has(username)) continue;
    processedUsernames.add(username);
    
    try {
      const user = await getUserByUsername(username);
      if (user && user._id.toString() !== actorId.toString()) {
        const notification = await createMentionNotification(
          user._id,
          actorId,
          postId,
          text,
          commentId,
          isVideo
        );
        if (notification) notifications.push(notification);
      }
    } catch (error) {
      console.error(`Failed to process mention for @${username}:`, error);
    }
  }
  
  return notifications;
};

/**
 * Helper to generate route from notification data (for backward compatibility)
 */
export const generateRouteFromNotification = (notification) => {
  // If route already exists, use it
  if (notification.route) return notification.route;
  
  // Generate route based on type and available data
  switch (notification.type) {
    case NotificationType.LIKE:
    case NotificationType.MENTION:
    case NotificationType.REPOST:
      return notification.contentRef ? `/post/${notification.contentRef}?highlight=post` : '/';
    case NotificationType.COMMENT:
    case NotificationType.LIKE_COMMENT:
      if (notification.targetId && notification.parentId) {
        return `/post/${notification.parentId}?comment=${notification.targetId}&highlight=comment`;
      }
      return notification.contentRef ? `/post/${notification.contentRef}?highlight=comments` : '/';
    case NotificationType.REPLY:
    case NotificationType.LIKE_REPLY:
      if (notification.metadata?.commentId) {
        return `/post/${notification.metadata.postId}?comment=${notification.metadata.commentId}&reply=${notification.targetId}&highlight=reply`;
      }
      return notification.contentRef ? `/post/${notification.contentRef}` : '/';
    case NotificationType.FOLLOW:
      return notification.actor ? `/profile/${notification.actor._id || notification.actor}?highlight=profile&from=notification` : '/';
    case NotificationType.MESSAGE:
      return notification.actor ? `/chat/${notification.actor._id || notification.actor}?highlight=latest` : '/messages';
    case NotificationType.SYSTEM:
    default:
      return '/notifications';
  }
};

/**
 * Get highlight configuration from notification
 */
export const getHighlightConfig = (notification) => {
  return {
    shouldHighlight: notification.highlightTarget !== false,
    scrollBehavior: notification.scrollBehavior || 'smooth',
    elementId: notification.highlightElementId || null,
    targetType: notification.targetType || null,
    targetId: notification.targetId || null
  };
};

export default {
  NotificationType,
  TargetType,
  createLikeNotification,
  createCommentNotification,
  createReplyNotification,
  createLikeCommentNotification,
  createFollowNotification,
  createMentionNotification,
  createRepostNotification,
  createMessageNotification,
  createSystemNotification,
  processMentions,
  generateRouteFromNotification,
  getHighlightConfig
};
