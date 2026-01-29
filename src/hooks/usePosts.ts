import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

export interface Post {
  _id: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
    followers: string[];
  };
  type: 'image' | 'video' | 'reel';
  mediaType?: 'image' | 'video'; // Added for compatibility
  mediaUrl: string;
  caption: string;
  location: string;
  duration?: string; // Video duration (e.g., "0:45")
  music?: {
    title: string;
    artist: string;
  };
  hashtags: string[];
  likes: string[];
  comments: Comment[];
  shares: number;
  views: number;
  likeCount: number;
  commentCount: number;
  followerCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
  };
  text: string;
  image?: string;
  createdAt: string;
}

// Get posts
export const usePosts = (type?: string, userId?: string) => {
  return useQuery({
    queryKey: ['posts', type, userId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (type) params.append('type', type);
      if (userId) params.append('userId', userId);
      
      const response = await apiClient.get<{ posts: Post[] }>(
        `/posts?${params.toString()}`
      );
      return response.posts;
    },
    staleTime: 30000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });
};

// Get single post
export const usePost = (postId: string) => {
  return useQuery({
    queryKey: ['post', postId],
    queryFn: () => apiClient.get<Post>(`/posts/${postId}`),
    enabled: !!postId,
  });
};

// Create post
export const useCreatePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      userId: string;
      mediaUrl: string;
      caption?: string;
      location?: string;
      music?: { title: string; artist: string };
      hashtags?: string[];
      type?: 'image' | 'video' | 'reel';
    }) => apiClient.post<Post>('/posts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Post created successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create post');
    },
  });
};

// Delete post
export const useDeletePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) => apiClient.delete(`/posts/${postId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Post deleted successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete post');
    },
  });
};

// Like/Unlike post
export const useLikePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, userId }: { postId: string; userId: string }) =>
      apiClient.post<{ liked: boolean; likeCount: number }>(`/posts/${postId}/like`, { userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to like post');
    },
  });
};

// Add comment
export const useAddComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      postId,
      userId,
      text,
      image,
    }: {
      postId: string;
      userId: string;
      text: string;
      image?: string;
    }) => apiClient.post(`/posts/${postId}/comment`, { userId, text, image }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Comment added!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to add comment');
    },
  });
};

// Delete comment
export const useDeleteComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, commentId, userId }: { postId: string; commentId: string; userId: string }) =>
      apiClient.delete(`/posts/${postId}/comment/${commentId}`, { userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Comment deleted!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete comment');
    },
  });
};

// Edit comment
export const useEditComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      postId,
      commentId,
      userId,
      text,
    }: {
      postId: string;
      commentId: string;
      userId: string;
      text: string;
    }) => apiClient.put(`/posts/${postId}/comment/${commentId}`, { userId, text }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Comment updated!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to edit comment');
    },
  });
};

// Add reply to comment
export const useAddReply = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      postId,
      commentId,
      userId,
      text,
    }: {
      postId: string;
      commentId: string;
      userId: string;
      text: string;
    }) => apiClient.post(`/posts/${postId}/comment/${commentId}/reply`, { userId, text }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Reply added!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to add reply');
    },
  });
};

// Delete reply from comment
export const useDeleteReply = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      postId,
      commentId,
      replyId,
      userId,
    }: {
      postId: string;
      commentId: string;
      replyId: string;
      userId: string;
    }) => apiClient.delete(`/posts/${postId}/comment/${commentId}/reply/${replyId}`, { userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Reply deleted!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete reply');
    },
  });
};

// Share post
export const useSharePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) => apiClient.post(`/posts/${postId}/share`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Post shared!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to share post');
    },
  });
};

// Save/Unsave post
export const useSavePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, userId }: { postId: string; userId: string }) =>
      apiClient.post<{ saved: boolean; savedCount: number }>(`/posts/${postId}/save`, { userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to save post');
    },
  });
};
