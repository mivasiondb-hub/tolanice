import { createContext, useContext, useEffect, useState, useRef, useCallback, ReactNode } from "react";
import { io, Socket } from "socket.io-client";
import { useCurrentUser } from "./UserContext";
import { useQueryClient } from "@tanstack/react-query";

interface QueuedMessage {
  conversationId: string;
  message: any;
  recipientId: string;
  timestamp: number;
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  onlineUsers: Set<string>;
  connectionQuality: 'good' | 'poor' | 'offline';
  joinConversation: (conversationId: string) => void;
  leaveConversation: (conversationId: string) => void;
  sendMessage: (conversationId: string, message: any, recipientId: string) => void;
  sendTyping: (conversationId: string, isTyping: boolean) => void;
  markAsRead: (conversationId: string) => void;
  emitReaction: (conversationId: string, messageId: string, userId: string, emoji: string) => void;
  emitMessageEdit: (conversationId: string, messageId: string, newText: string) => void;
  emitMessageDelete: (conversationId: string, messageId: string, forEveryone: boolean) => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  onlineUsers: new Set(),
  connectionQuality: 'offline',
  joinConversation: () => {},
  leaveConversation: () => {},
  sendMessage: () => {},
  sendTyping: () => {},
  markAsRead: () => {},
  emitReaction: () => {},
  emitMessageEdit: () => {},
  emitMessageDelete: () => {},
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [connectionQuality, setConnectionQuality] = useState<'good' | 'poor' | 'offline'>('offline');
  const { currentUser } = useCurrentUser();
  const queryClient = useQueryClient();
  
  // Message queue for offline support
  const messageQueueRef = useRef<QueuedMessage[]>([]);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 10;
  const pingIntervalRef = useRef<NodeJS.Timeout>();

  // Process queued messages when reconnected
  const processMessageQueue = useCallback((sock: Socket) => {
    const queue = messageQueueRef.current;
    if (queue.length === 0) return;
    
    console.log(`📤 Processing ${queue.length} queued messages`);
    queue.forEach(({ conversationId, message, recipientId }) => {
      sock.emit("send_message", { conversationId, message, recipientId });
    });
    messageQueueRef.current = [];
  }, []);

  useEffect(() => {
    if (!currentUser) return;

    const newSocket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    });

    newSocket.on("connect", () => {
      console.log("🔌 Socket connected");
      setIsConnected(true);
      setConnectionQuality('good');
      reconnectAttemptsRef.current = 0;
      newSocket.emit("user_online", currentUser._id);
      
      // Process any queued messages
      processMessageQueue(newSocket);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("🔌 Socket disconnected:", reason);
      setIsConnected(false);
      setConnectionQuality('offline');
    });

    newSocket.on("connect_error", (error) => {
      console.log("🔌 Connection error:", error.message);
      reconnectAttemptsRef.current++;
      setConnectionQuality(reconnectAttemptsRef.current > 3 ? 'poor' : 'offline');
    });

    newSocket.on("reconnect", (attemptNumber) => {
      console.log("🔌 Reconnected after", attemptNumber, "attempts");
      setConnectionQuality('good');
    });

    // Handle user status updates
    newSocket.on("user_status", ({ userId, isOnline }) => {
      setOnlineUsers((prev) => {
        const updated = new Set(prev);
        if (isOnline) {
          updated.add(userId);
        } else {
          updated.delete(userId);
        }
        return updated;
      });
    });

    // Handle new messages - update cache directly for instant UI
    newSocket.on("new_message", (message) => {
      queryClient.setQueryData(["messages", message.conversationId], (old: any[] | undefined) => {
        if (!old) return [message];
        // Avoid duplicates
        if (old.some(m => m._id === message._id)) return old;
        return [...old, message];
      });
      queryClient.invalidateQueries({ queryKey: ["conversations", currentUser._id] });
    });

    // Handle message notifications (when not in conversation)
    newSocket.on("message_notification", ({ conversationId }) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentUser._id] });
      queryClient.invalidateQueries({ queryKey: ["unreadMessages", currentUser._id] });
    });

    // Handle messages read - update status in cache
    newSocket.on("messages_read", ({ conversationId, userId }) => {
      queryClient.setQueryData(["messages", conversationId], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map(msg => 
          msg.sender._id !== userId ? { ...msg, status: 'read' } : msg
        );
      });
    });

    // Handle message delivered status
    newSocket.on("message_delivered", ({ conversationId, messageId }) => {
      queryClient.setQueryData(["messages", conversationId], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map(msg => 
          msg._id === messageId ? { ...msg, status: 'delivered' } : msg
        );
      });
    });

    // Handle reaction updates
    newSocket.on("reaction_update", ({ conversationId, messageId, reactions }) => {
      queryClient.setQueryData(["messages", conversationId], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map(msg => 
          msg._id === messageId ? { ...msg, reactions } : msg
        );
      });
    });

    // Handle message edit
    newSocket.on("message_edited", ({ conversationId, messageId, newText }) => {
      queryClient.setQueryData(["messages", conversationId], (old: any[] | undefined) => {
        if (!old) return old;
        return old.map(msg => 
          msg._id === messageId ? { ...msg, text: newText, isEdited: true } : msg
        );
      });
    });

    // Handle message delete
    newSocket.on("message_deleted", ({ conversationId, messageId, forEveryone }) => {
      queryClient.setQueryData(["messages", conversationId], (old: any[] | undefined) => {
        if (!old) return old;
        if (forEveryone) {
          return old.map(msg => 
            msg._id === messageId ? { ...msg, deletedForEveryone: true, text: 'This message was deleted' } : msg
          );
        }
        return old;
      });
    });

    // Ping to check connection quality
    pingIntervalRef.current = setInterval(() => {
      if (newSocket.connected) {
        const start = Date.now();
        newSocket.emit("ping", () => {
          const latency = Date.now() - start;
          setConnectionQuality(latency < 200 ? 'good' : 'poor');
        });
      }
    }, 30000);

    setSocket(newSocket);

    return () => {
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      newSocket.close();
    };
  }, [currentUser, queryClient, processMessageQueue]);

  const joinConversation = useCallback((conversationId: string) => {
    socket?.emit("join_conversation", conversationId);
  }, [socket]);

  const leaveConversation = useCallback((conversationId: string) => {
    socket?.emit("leave_conversation", conversationId);
  }, [socket]);

  const sendMessage = useCallback((conversationId: string, message: any, recipientId: string) => {
    if (socket?.connected) {
      socket.emit("send_message", { conversationId, message, recipientId });
    } else {
      // Queue message for later
      messageQueueRef.current.push({ conversationId, message, recipientId, timestamp: Date.now() });
      console.log("📥 Message queued for later delivery");
    }
  }, [socket]);

  const sendTyping = useCallback((conversationId: string, isTyping: boolean) => {
    if (currentUser && socket?.connected) {
      socket.emit("typing", { conversationId, userId: currentUser._id, isTyping });
    }
  }, [socket, currentUser]);

  const markAsRead = useCallback((conversationId: string) => {
    if (currentUser && socket?.connected) {
      socket.emit("messages_read", { conversationId, userId: currentUser._id });
    }
  }, [socket, currentUser]);

  const emitReaction = useCallback((conversationId: string, messageId: string, userId: string, emoji: string) => {
    socket?.emit("reaction", { conversationId, messageId, userId, emoji });
  }, [socket]);

  const emitMessageEdit = useCallback((conversationId: string, messageId: string, newText: string) => {
    socket?.emit("edit_message", { conversationId, messageId, newText });
  }, [socket]);

  const emitMessageDelete = useCallback((conversationId: string, messageId: string, forEveryone: boolean) => {
    socket?.emit("delete_message", { conversationId, messageId, forEveryone });
  }, [socket]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        onlineUsers,
        connectionQuality,
        joinConversation,
        leaveConversation,
        sendMessage,
        sendTyping,
        markAsRead,
        emitReaction,
        emitMessageEdit,
        emitMessageDelete,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
