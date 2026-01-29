import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/apiClient";

export interface Reaction {
  userId: string;
  emoji: string;
}

export interface Message {
  _id: string;
  conversationId: string;
  sender: {
    _id: string;
    displayName: string;
    username: string;
    avatar: string;
  };
  text: string;
  image?: string;
  video?: string;
  voiceMessage?: { url: string; duration: number };
  gif?: { url: string; width: number; height: number };
  file?: { url: string; name: string; size: number; type: string };
  messageType: 'text' | 'image' | 'video' | 'voice' | 'gif' | 'file' | 'forwarded' | 'system';
  replyTo?: {
    _id: string;
    text: string;
    sender: { _id: string; displayName: string; username: string };
  };
  forwardedFrom?: { messageId: string; senderName: string };
  reactions: Reaction[];
  status: "sent" | "delivered" | "read";
  isEdited: boolean;
  editedAt?: string;
  deletedForEveryone: boolean;
  readAt?: string;
  deliveredAt?: string;
  createdAt: string;
  updatedAt: string;
  // Optimistic update flag
  isPending?: boolean;
}

export interface Conversation {
  _id: string;
  type: 'direct' | 'group';
  name?: string;
  avatar?: string;
  recipientId?: string;
  recipientName: string;
  recipientUsername: string;
  recipientAvatar: string;
  isOnline: boolean;
  lastSeen?: string;
  participants?: any[];
  admin?: any;
  lastMessage: string;
  lastMessageTime: string;
  lastMessageSender?: string;
  unreadCount: number;
  theme: string;
  customTheme?: { primaryColor?: string; backgroundColor?: string; bubbleColor?: string };
  updatedAt: string;
}

// Chat themes
export const chatThemes = {
  default: { primary: '#8b5cf6', background: 'bg-background', bubble: 'bg-accent' },
  love: { primary: '#ec4899', background: 'bg-pink-950/20', bubble: 'bg-pink-500' },
  ocean: { primary: '#0ea5e9', background: 'bg-cyan-950/20', bubble: 'bg-cyan-500' },
  forest: { primary: '#22c55e', background: 'bg-green-950/20', bubble: 'bg-green-500' },
  sunset: { primary: '#f97316', background: 'bg-orange-950/20', bubble: 'bg-orange-500' },
  midnight: { primary: '#6366f1', background: 'bg-indigo-950/30', bubble: 'bg-indigo-500' },
  lavender: { primary: '#a855f7', background: 'bg-purple-950/20', bubble: 'bg-purple-500' },
  fire: { primary: '#ef4444', background: 'bg-red-950/20', bubble: 'bg-red-500' },
  mint: { primary: '#14b8a6', background: 'bg-teal-950/20', bubble: 'bg-teal-500' },
  galaxy: { primary: '#8b5cf6', background: 'bg-gradient-to-b from-purple-950/30 to-blue-950/30', bubble: 'bg-violet-500' },
};

// Sanitize text to prevent XSS
const sanitizeText = (text: string): string => {
  return text
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .slice(0, 5000); // Max 5000 chars
};

// Fetch conversations with better caching
export const useConversations = (userId?: string) => {
  return useQuery({
    queryKey: ["conversations", userId],
    queryFn: async () => {
      if (!userId) return [];
      return apiClient.get<Conversation[]>(`/messages/conversations/${userId}`);
    },
    enabled: !!userId,
    staleTime: 10000, // Consider data fresh for 10 seconds
    refetchInterval: 15000, // Reduced polling - rely more on sockets
    refetchOnWindowFocus: true,
  });
};

// Fetch messages with pagination support
export const useMessages = (conversationId?: string, userId?: string) => {
  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      if (!conversationId) return [];
      const url = userId 
        ? `/messages/conversations/${conversationId}/messages?userId=${userId}&limit=50`
        : `/messages/conversations/${conversationId}/messages?limit=50`;
      return apiClient.get<Message[]>(url);
    },
    enabled: !!conversationId,
    staleTime: 5000,
  });
};

// Infinite scroll messages for large conversations
export const useInfiniteMessages = (conversationId?: string, userId?: string) => {
  return useInfiniteQuery({
    queryKey: ["infiniteMessages", conversationId],
    queryFn: async ({ pageParam = 1 }) => {
      if (!conversationId) return { messages: [], nextPage: null };
      const url = userId 
        ? `/messages/conversations/${conversationId}/messages?userId=${userId}&page=${pageParam}&limit=30`
        : `/messages/conversations/${conversationId}/messages?page=${pageParam}&limit=30`;
      const messages = await apiClient.get<Message[]>(url);
      return {
        messages,
        nextPage: messages.length === 30 ? pageParam + 1 : null,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
    enabled: !!conversationId,
  });
};

// Search messages
export const useSearchMessages = (conversationId?: string, query?: string) => {
  return useQuery({
    queryKey: ["messageSearch", conversationId, query],
    queryFn: async () => {
      if (!conversationId || !query) return [];
      return apiClient.get<Message[]>(`/messages/conversations/${conversationId}/search?q=${encodeURIComponent(query)}`);
    },
    enabled: !!conversationId && !!query && query.length > 1,
    staleTime: 30000,
  });
};

// Get or create conversation
export const useGetOrCreateConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, recipientId }: { userId: string; recipientId: string }) => {
      return apiClient.post<Conversation>("/messages/conversations", { userId, recipientId });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", variables.userId] });
    },
  });
};

// Create group
export const useCreateGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, adminId, participantIds, avatar }: { name: string; adminId: string; participantIds: string[]; avatar?: string }) => {
      return apiClient.post<Conversation>("/messages/conversations/group", { 
        name: sanitizeText(name), 
        adminId, 
        participantIds, 
        avatar 
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", variables.adminId] });
    },
  });
};

// Update theme
export const useUpdateTheme = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ conversationId, theme, customTheme }: { conversationId: string; theme?: string; customTheme?: any }) => {
      return apiClient.put<{ success: boolean }>(`/messages/conversations/${conversationId}/theme`, { theme, customTheme });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
};

// Send message with optimistic updates
export const useSendMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      senderId: string;
      recipientId?: string;
      conversationId?: string;
      text?: string;
      image?: string;
      video?: string;
      voiceMessage?: { url: string; duration: number };
      gif?: { url: string; width: number; height: number };
      file?: { url: string; name: string; size: number; type: string };
      replyTo?: string;
      messageType?: string;
    }) => {
      // Sanitize text before sending
      const sanitizedData = {
        ...data,
        text: data.text ? sanitizeText(data.text) : undefined,
      };
      return apiClient.post<Message & { conversationId: string }>("/messages/send", sanitizedData);
    },
    // Optimistic update - show message immediately
    onMutate: async (newMessage) => {
      const conversationId = newMessage.conversationId;
      if (!conversationId) return;
      
      await queryClient.cancelQueries({ queryKey: ["messages", conversationId] });
      const previousMessages = queryClient.getQueryData<Message[]>(["messages", conversationId]);
      
      // Create optimistic message
      const optimisticMessage: Message = {
        _id: `temp-${Date.now()}`,
        conversationId,
        sender: {
          _id: newMessage.senderId,
          displayName: '',
          username: '',
          avatar: '',
        },
        text: newMessage.text || '',
        image: newMessage.image,
        video: newMessage.video,
        voiceMessage: newMessage.voiceMessage,
        gif: newMessage.gif,
        file: newMessage.file,
        messageType: (newMessage.messageType as any) || 'text',
        reactions: [],
        status: 'sent',
        isEdited: false,
        deletedForEveryone: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isPending: true,
      };
      
      queryClient.setQueryData<Message[]>(["messages", conversationId], (old) => 
        old ? [...old, optimisticMessage] : [optimisticMessage]
      );
      
      return { previousMessages, conversationId };
    },
    onError: (err, newMessage, context) => {
      // Rollback on error
      if (context?.conversationId) {
        queryClient.setQueryData(["messages", context.conversationId], context.previousMessages);
      }
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["messages", data.conversationId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", variables.senderId] });
    },
  });
};

// Forward message
export const useForwardMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ messageId, senderId, targetConversationIds }: { messageId: string; senderId: string; targetConversationIds: string[] }) => {
      return apiClient.post<Message[]>("/messages/forward", { messageId, senderId, targetConversationIds });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", variables.senderId] });
      variables.targetConversationIds.forEach(id => {
        queryClient.invalidateQueries({ queryKey: ["messages", id] });
      });
    },
  });
};

// Edit message
export const useEditMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ messageId, text, userId }: { messageId: string; text: string; userId: string }) => {
      return apiClient.put<Message>(`/messages/messages/${messageId}`, { text: sanitizeText(text), userId });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["messages", data.conversationId] });
    },
  });
};

// Delete message
export const useDeleteMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ messageId, userId, forEveryone, conversationId }: { messageId: string; userId: string; forEveryone: boolean; conversationId: string }) => {
      return apiClient.delete<{ success: boolean }>(`/messages/messages/${messageId}`, { userId, forEveryone });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["messages", variables.conversationId] });
    },
  });
};

// Add reaction with optimistic update
export const useAddReaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ messageId, userId, emoji, conversationId }: { messageId: string; userId: string; emoji: string; conversationId: string }) => {
      return apiClient.post<{ success: boolean; reactions: Reaction[] }>(`/messages/messages/${messageId}/reactions`, { userId, emoji });
    },
    onMutate: async ({ messageId, userId, emoji, conversationId }) => {
      await queryClient.cancelQueries({ queryKey: ["messages", conversationId] });
      const previousMessages = queryClient.getQueryData<Message[]>(["messages", conversationId]);
      
      queryClient.setQueryData<Message[]>(["messages", conversationId], (old) => 
        old?.map(msg => 
          msg._id === messageId 
            ? { ...msg, reactions: [...msg.reactions.filter(r => r.userId !== userId), { userId, emoji }] }
            : msg
        )
      );
      
      return { previousMessages, conversationId };
    },
    onError: (err, variables, context) => {
      if (context?.conversationId) {
        queryClient.setQueryData(["messages", context.conversationId], context.previousMessages);
      }
    },
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({ queryKey: ["messages", variables.conversationId] });
    },
  });
};

// Remove reaction
export const useRemoveReaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ messageId, userId, conversationId }: { messageId: string; userId: string; conversationId: string }) => {
      return apiClient.delete<{ success: boolean }>(`/messages/messages/${messageId}/reactions`, { userId });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["messages", variables.conversationId] });
    },
  });
};

// Mark as read
export const useMarkMessagesAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ conversationId, userId }: { conversationId: string; userId: string }) => {
      return apiClient.post<{ success: boolean }>("/messages/read", { conversationId, userId });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["messages", variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["unreadMessages", variables.userId] });
    },
  });
};

// Unread count with better caching
export const useUnreadMessageCount = (userId?: string) => {
  return useQuery({
    queryKey: ["unreadMessages", userId],
    queryFn: async () => {
      if (!userId) return { unreadCount: 0 };
      return apiClient.get<{ unreadCount: number }>(`/messages/unread-count/${userId}`);
    },
    enabled: !!userId,
    staleTime: 10000,
    refetchInterval: 30000, // Reduced - rely on socket updates
  });
};

// Delete conversation
export const useDeleteConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ conversationId, userId }: { conversationId: string; userId: string }) => {
      return apiClient.delete<{ success: boolean }>(`/messages/conversations/${conversationId}`);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", variables.userId] });
    },
  });
};
