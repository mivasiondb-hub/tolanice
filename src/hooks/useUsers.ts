import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

export interface User {
  _id: string;
  username: string;
  displayName: string;
  email?: string;
  password?: string;
  gender?: 'male' | 'female' | 'other';
  sessionToken?: string;
  sessionExpiry?: string;
  avatar: string;
  coverImage: string;
  bio: string;
  followers: string[];
  following: string[];
  isOnline: boolean;
  savedPosts: string[];
  likedPosts: string[];
  followerCount: number;
  followingCount: number;
  isBanned?: boolean;
  banReason?: string;
  banUntil?: string;
  isVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Get users
export const useUsers = (search?: string) => {
  return useQuery({
    queryKey: ['users', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      
      const response = await apiClient.get<{ users: User[] }>(
        `/users?${params.toString()}`
      );
      return response.users;
    },
  });
};

// Get single user
export const useUser = (identifier: string) => {
  return useQuery({
    queryKey: ['user', identifier],
    queryFn: () => apiClient.get<User>(`/users/${identifier}`),
    enabled: !!identifier,
  });
};

// Create user
export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      username: string;
      displayName: string;
      email: string;
      password: string;
      gender: 'male' | 'female' | 'other';
      avatar?: string;
      bio?: string;
    }) => apiClient.post<User>('/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User created successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create user');
    },
  });
};

// Update user
export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      data,
    }: {
      userId: string;
      data: {
        displayName?: string;
        bio?: string;
        avatar?: string;
        coverImage?: string;
      };
    }) => apiClient.put<User>(`/users/${userId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Profile updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update profile');
    },
  });
};

// Follow/Unfollow user
export const useFollowUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ targetUserId, userId }: { targetUserId: string; userId: string }) =>
      apiClient.post<{ following: boolean; followerCount: number; followingCount: number }>(
        `/users/${targetUserId}/follow`,
        { userId }
      ),
    onSuccess: (_, variables) => {
      // Invalidate all user-related queries to ensure counts update everywhere
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['user', variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['followers', variables.targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['following', variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to follow user');
    },
  });
};

// Get user's followers
export const useFollowers = (userId: string) => {
  return useQuery({
    queryKey: ['followers', userId],
    queryFn: () => apiClient.get<User[]>(`/users/${userId}/followers`),
    enabled: !!userId,
  });
};

// Get user's following
export const useFollowing = (userId: string) => {
  return useQuery({
    queryKey: ['following', userId],
    queryFn: () => apiClient.get<User[]>(`/users/${userId}/following`),
    enabled: !!userId,
  });
};

// Get user's saved posts
export const useSavedPosts = (userId: string) => {
  return useQuery({
    queryKey: ['savedPosts', userId],
    queryFn: () => apiClient.get(`/users/${userId}/saved`),
    enabled: !!userId,
  });
};

// Update online status
export const useUpdateOnlineStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, isOnline }: { userId: string; isOnline: boolean }) =>
      apiClient.put(`/users/${userId}/online`, { isOnline }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};
