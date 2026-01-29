import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';

export interface Story {
  _id: string;
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
  };
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
  viewers: Array<{
    user: string;
    viewedAt: string;
  }>;
  likes: string[];
  expiresAt: string;
  createdAt: string;
}

export interface StoryGroup {
  user: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
  };
  stories: Story[];
  hasUnviewed: boolean;
}

// Get all stories grouped by user
export const useStories = (userId?: string) => {
  return useQuery({
    queryKey: ['stories', userId],
    queryFn: async () => {
      const params = userId ? `?userId=${userId}` : '';
      const response = await apiClient.get<{ stories: StoryGroup[] }>(`/stories${params}`);
      return response.stories;
    },
    staleTime: 30000,
    refetchInterval: 60000, // Refetch every minute to check for new stories
  });
};

// Get stories for a specific user
export const useUserStories = (userId: string) => {
  return useQuery({
    queryKey: ['stories', 'user', userId],
    queryFn: async () => {
      const response = await apiClient.get<{ stories: Story[] }>(`/stories/user/${userId}`);
      return response.stories;
    },
    enabled: !!userId,
  });
};

// Create a new story
export const useCreateStory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      userId: string;
      mediaUrl: string;
      mediaType?: 'image' | 'video';
      caption?: string;
    }) => apiClient.post<Story>('/stories', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
    },
  });
};

// View a story
export const useViewStory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ storyId, userId }: { storyId: string; userId: string }) =>
      apiClient.post<{ viewed: boolean; viewCount: number }>(`/stories/${storyId}/view`, { userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
    },
  });
};

// Like/Unlike a story
export const useLikeStory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ storyId, userId }: { storyId: string; userId: string }) =>
      apiClient.post<{ liked: boolean; likeCount: number }>(`/stories/${storyId}/like`, { userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
    },
  });
};

// Delete a story
export const useDeleteStory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ storyId, userId }: { storyId: string; userId: string }) =>
      apiClient.delete(`/stories/${storyId}`, { userId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
    },
  });
};
