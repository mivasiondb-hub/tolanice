import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useEffect, useCallback } from "react";

const API_BASE = "http://localhost:5000/api";

export type NotificationType = "like" | "comment" | "follow" | "mention" | "repost" | "message" | "system" | "reply" | "like_comment" | "like_reply";
export type TargetType = "post" | "comment" | "reply" | "profile" | "message" | "story" | "system" | null;

export interface Notification {
  _id: string;
  recipient: string;
  actor: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
  };
  type: NotificationType;
  contentRef?: string | { _id: string; type?: string; mediaType?: string; mediaUrl?: string };
  contentModel?: string;
  message: string;
  preview?: string;
  isRead: boolean;
  metadata?: Record<string, any>;
  // Deep linking fields
  targetType?: TargetType;
  targetId?: string;
  parentId?: string;
  route?: string;
  // Enhanced highlighting fields
  highlightTarget?: boolean;
  scrollBehavior?: 'auto' | 'smooth' | 'none';
  highlightElementId?: string;
  activityContext?: string;
  createdAt: string;
  updatedAt: string;
}

interface NotificationsResponse {
  notifications: Notification[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  unreadCount: number;
}

export interface HighlightConfig {
  shouldHighlight: boolean;
  scrollBehavior: 'auto' | 'smooth' | 'none';
  elementId: string | null;
  targetType: TargetType;
  targetId: string | null;
  highlightType: string | null;
}

/**
 * Helper to extract ID from a field that might be a string or populated object
 */
const extractId = (field: any): string | null => {
  if (!field) return null;
  if (typeof field === 'string') return field;
  if (typeof field === 'object' && field._id) return field._id;
  return null;
};

/**
 * Check if content is a video (Vins)
 */
const isVideoContent = (notification: Notification): boolean => {
  const contentRef = notification.contentRef as any;
  if (contentRef && typeof contentRef === 'object') {
    return (
      contentRef.type === 'video' ||
      contentRef.mediaType === 'video' ||
      contentRef.mediaUrl?.includes('.mp4') ||
      contentRef.mediaUrl?.includes('.webm')
    );
  }
  return false;
};

/**
 * Generate route from notification for backward compatibility
 * Used when notification doesn't have a route field
 */
export const getNotificationRoute = (notification: Notification): string => {
  // If route exists, use it
  if (notification.route) {
    console.log('Using stored route:', notification.route);
    return notification.route;
  }
  
  // Extract IDs (handle both string and populated object cases)
  const contentRefId = extractId(notification.contentRef);
  const targetId = extractId(notification.targetId);
  const parentId = extractId(notification.parentId);
  const actorId = extractId(notification.actor);
  
  console.log('Generating route for notification:', {
    type: notification.type,
    contentRefId,
    targetId,
    parentId,
    actorId
  });
  
  // Check if this is a video notification - redirect to Vins page with video ID
  if (isVideoContent(notification) && contentRefId) {
    return `/vins?id=${contentRefId}&highlight=post`;
  }
  
  // Generate route based on type and available data
  switch (notification.type) {
    case 'like':
      return contentRefId ? `/post/${contentRefId}?highlight=post` : '/';
    case 'mention':
      return contentRefId ? `/post/${contentRefId}?highlight=mention` : '/';
    case 'repost':
      return contentRefId ? `/post/${contentRefId}?highlight=post` : '/';
    case 'comment':
    case 'like_comment':
      if (targetId && parentId) {
        return `/post/${parentId}?comment=${targetId}&highlight=comment`;
      }
      // Fallback: use contentRef as post ID
      if (contentRefId) {
        // For comment notifications, targetId should be the comment ID
        if (targetId) {
          return `/post/${contentRefId}?comment=${targetId}&highlight=comment`;
        }
        return `/post/${contentRefId}?highlight=comments`;
      }
      return '/';
    case 'reply':
    case 'like_reply':
      if (notification.metadata?.commentId && notification.metadata?.postId) {
        return `/post/${notification.metadata.postId}?comment=${notification.metadata.commentId}&reply=${targetId}&highlight=reply`;
      }
      if (targetId && parentId) {
        return `/post/${parentId}?reply=${targetId}&highlight=reply`;
      }
      return contentRefId ? `/post/${contentRefId}` : '/';
    case 'follow':
      return actorId ? `/profile/${actorId}?highlight=profile&from=notification` : '/';
    case 'message':
      return actorId ? `/chat/${actorId}?highlight=latest` : '/messages';
    case 'system':
    default:
      return '/notifications';
  }
};

/**
 * Get highlight configuration from notification
 */
export const getHighlightConfig = (notification: Notification): HighlightConfig => {
  return {
    shouldHighlight: notification.highlightTarget !== false,
    scrollBehavior: notification.scrollBehavior || 'smooth',
    elementId: notification.highlightElementId || null,
    targetType: notification.targetType || null,
    targetId: extractId(notification.targetId),
    highlightType: notification.type
  };
};

/**
 * Hook to handle highlight effects from URL params
 */
export const useHighlightFromUrl = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const highlightType = searchParams.get('highlight');
  const commentId = searchParams.get('comment');
  const replyId = searchParams.get('reply');
  const fromNotification = searchParams.get('from') === 'notification';
  
  // Clear highlight params after processing
  const clearHighlightParams = useCallback(() => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('highlight');
    newParams.delete('from');
    // Keep comment and reply params for navigation
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);
  
  // Apply highlight effect to an element
  const applyHighlight = useCallback((elementId: string, duration = 3000) => {
    const element = document.getElementById(elementId);
    if (element) {
      // Scroll into view
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      
      // Add highlight class
      element.classList.add('notification-highlight');
      
      // Remove highlight after duration
      setTimeout(() => {
        element.classList.remove('notification-highlight');
        clearHighlightParams();
      }, duration);
      
      return true;
    }
    return false;
  }, [clearHighlightParams]);
  
  return {
    highlightType,
    commentId,
    replyId,
    fromNotification,
    applyHighlight,
    clearHighlightParams
  };
};

/**
 * Hook to apply highlight effect on mount
 */
export const useNotificationHighlight = (
  elementId: string | null,
  isReady: boolean = true,
  delay: number = 300
) => {
  const { highlightType, applyHighlight } = useHighlightFromUrl();
  
  useEffect(() => {
    if (!highlightType || !elementId || !isReady) return;
    
    const timer = setTimeout(() => {
      applyHighlight(elementId);
    }, delay);
    
    return () => clearTimeout(timer);
  }, [highlightType, elementId, isReady, delay, applyHighlight]);
};

// Fetch notifications for a user
export const useNotifications = (userId: string | undefined, page = 1, limit = 20) => {
  return useQuery<NotificationsResponse>({
    queryKey: ["notifications", userId, page, limit],
    queryFn: async () => {
      if (!userId) throw new Error("User ID required");
      const response = await fetch(
        `${API_BASE}/notifications/${userId}?page=${page}&limit=${limit}`
      );
      if (!response.ok) throw new Error("Failed to fetch notifications");
      return response.json();
    },
    enabled: !!userId,
    refetchInterval: 10000, // Poll every 10 seconds for new notifications
    staleTime: 5000,
  });
};

// Fetch unread count only (lightweight)
export const useUnreadCount = (userId: string | undefined) => {
  return useQuery<{ unreadCount: number }>({
    queryKey: ["unreadCount", userId],
    queryFn: async () => {
      if (!userId) throw new Error("User ID required");
      const response = await fetch(
        `${API_BASE}/notifications/${userId}/unread-count`
      );
      if (!response.ok) throw new Error("Failed to fetch unread count");
      return response.json();
    },
    enabled: !!userId,
    refetchInterval: 5000, // Poll every 5 seconds
    staleTime: 3000,
  });
};

// Mark single notification as read
export const useMarkAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      notificationId,
      userId,
    }: {
      notificationId: string;
      userId: string;
    }) => {
      const response = await fetch(
        `${API_BASE}/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }
      );
      if (!response.ok) throw new Error("Failed to mark as read");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["notifications", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["unreadCount", variables.userId] });
    },
  });
};

// Mark all notifications as read
export const useMarkAllAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const response = await fetch(
        `${API_BASE}/notifications/${userId}/read-all`,
        {
          method: "PATCH",
        }
      );
      if (!response.ok) throw new Error("Failed to mark all as read");
      return response.json();
    },
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["unreadCount", userId] });
    },
  });
};

// Delete a notification
export const useDeleteNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      notificationId,
      userId,
    }: {
      notificationId: string;
      userId: string;
    }) => {
      const response = await fetch(
        `${API_BASE}/notifications/${notificationId}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }
      );
      if (!response.ok) throw new Error("Failed to delete notification");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["notifications", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["unreadCount", variables.userId] });
    },
  });
};

// Clear all notifications
export const useClearAllNotifications = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const response = await fetch(
        `${API_BASE}/notifications/${userId}/clear-all`,
        {
          method: "DELETE",
        }
      );
      if (!response.ok) throw new Error("Failed to clear notifications");
      return response.json();
    },
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
      queryClient.invalidateQueries({ queryKey: ["unreadCount", userId] });
    },
  });
};

export default {
  useNotifications,
  useUnreadCount,
  useMarkAsRead,
  useMarkAllAsRead,
  useDeleteNotification,
  useClearAllNotifications,
  getNotificationRoute,
  getHighlightConfig,
  useHighlightFromUrl,
  useNotificationHighlight,
};
