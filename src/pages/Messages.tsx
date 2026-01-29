import { useState } from "react";
import { Search, Edit, ArrowLeft, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import BottomNav from "@/components/layout/BottomNav";
import { useCurrentUser } from "@/contexts/UserContext";
import { useUsers } from "@/hooks/useUsers";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useConversations, useDeleteConversation, useGetOrCreateConversation } from "@/hooks/useMessages";
import { useSocket } from "@/contexts/SocketContext";

const Messages = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [swipedConv, setSwipedConv] = useState<string | null>(null);
  
  const { currentUser } = useCurrentUser();
  const { data: users = [] } = useUsers(searchQuery);
  const { data: conversations = [], isLoading } = useConversations(currentUser?._id);
  const deleteConversationMutation = useDeleteConversation();
  const getOrCreateConversation = useGetOrCreateConversation();
  const { onlineUsers } = useSocket();
  const navigate = useNavigate();

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.recipientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.recipientUsername.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUsers = users.filter(
    (user) =>
      user._id !== currentUser?._id &&
      (user.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.username.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const startNewConversation = async (user: any) => {
    if (!currentUser) return;
    
    try {
      const conversation = await getOrCreateConversation.mutateAsync({
        userId: currentUser._id,
        recipientId: user._id,
      });
      
      navigate(`/chat/${user._id}`, { 
        state: { 
          user,
          conversationId: conversation._id 
        } 
      });
      setShowNewMessage(false);
    } catch (error) {
      toast.error("Failed to start conversation");
    }
  };

  const handleDeleteConversation = async (conversationId: string) => {
    if (!currentUser) return;
    
    try {
      await deleteConversationMutation.mutateAsync({
        conversationId,
        userId: currentUser._id,
      });
      toast.success("Conversation deleted");
      setDeleteConfirm(null);
      setSwipedConv(null);
    } catch (error) {
      toast.error("Failed to delete conversation");
    }
  };

  if (!currentUser) {
    return (
      <div className="relative h-full w-full bg-background flex items-center justify-center">
        <div className="text-foreground">Loading...</div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-background flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border lg:pl-24">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-foreground">Messages</h1>
          <button
            onClick={() => setShowNewMessage(true)}
            className="w-10 h-10 rounded-full bg-accent flex items-center justify-center hover:bg-accent/90 transition-colors"
          >
            <Edit className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search messages..."
            className="w-full pl-10 pr-4 py-3 bg-secondary rounded-xl text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto scrollbar-hide lg:pl-24">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-4">
              <Edit className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No messages yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Start a conversation with someone!
            </p>
            <button
              onClick={() => setShowNewMessage(true)}
              className="px-6 py-2 bg-accent text-white rounded-full font-medium hover:bg-accent/90 transition-colors"
            >
              New Message
            </button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredConversations.map((conv) => {
              const isOnline = onlineUsers.has(conv.recipientId) || conv.isOnline;
              
              return (
                <div key={conv._id} className="relative overflow-hidden">
                  {/* Delete button (revealed on swipe) */}
                  <div className="absolute right-0 top-0 bottom-0 w-20 bg-destructive flex items-center justify-center">
                    <button
                      onClick={() => setDeleteConfirm(conv._id)}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <Trash2 className="w-6 h-6 text-white" />
                    </button>
                  </div>
                  
                  <motion.div
                    drag="x"
                    dragConstraints={{ left: -80, right: 0 }}
                    dragElastic={0.1}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -50) {
                        setSwipedConv(conv._id);
                      } else {
                        setSwipedConv(null);
                      }
                    }}
                    animate={{ x: swipedConv === conv._id ? -80 : 0 }}
                    className="relative bg-background"
                  >
                    <button
                      onClick={() => {
                        // For direct chats, use recipientId; for groups, navigate differently
                        const targetId = conv.recipientId || conv.participants?.[0]?._id;
                        if (targetId) {
                          navigate(`/chat/${targetId}`, { 
                            state: { 
                              user: conv,
                              conversationId: conv._id 
                            } 
                          });
                        }
                      }}
                      className="w-full p-4 flex items-center gap-3 hover:bg-secondary/50 transition-colors"
                    >
                      <div className="relative">
                        <img
                          src={conv.recipientAvatar}
                          alt={conv.recipientName}
                          className="w-14 h-14 rounded-full object-cover"
                        />
                        {isOnline && (
                          <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
                        )}
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-foreground truncate">{conv.recipientName}</p>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(conv.lastMessageTime), { addSuffix: false })}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <p className={cn(
                            "text-sm truncate",
                            conv.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground"
                          )}>
                            {conv.lastMessage || "Start a conversation"}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="ml-2 min-w-[20px] h-5 px-1.5 bg-accent text-white text-xs font-bold rounded-full flex items-center justify-center">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* New Message Modal */}
      <AnimatePresence>
        {showNewMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[100]"
            onClick={() => setShowNewMessage(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30 }}
              className="absolute inset-x-0 bottom-0 h-[80vh] bg-background rounded-t-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between mb-4">
                  <button onClick={() => setShowNewMessage(false)}>
                    <ArrowLeft className="w-6 h-6 text-foreground" />
                  </button>
                  <h2 className="text-lg font-semibold text-foreground">New Message</h2>
                  <div className="w-6" />
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search people..."
                    className="w-full pl-10 pr-4 py-3 bg-secondary rounded-xl text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent"
                    autoFocus
                  />
                </div>
              </div>

              <div className="overflow-y-auto h-[calc(80vh-120px)] scrollbar-hide">
                {filteredUsers.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    {searchQuery ? "No users found" : "Search for someone to message"}
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {filteredUsers.map((user) => {
                      const isOnline = onlineUsers.has(user._id) || user.isOnline;
                      
                      return (
                        <button
                          key={user._id}
                          onClick={() => startNewConversation(user)}
                          className="w-full p-4 flex items-center gap-3 hover:bg-secondary/50 transition-colors"
                        >
                          <div className="relative">
                            <img
                              src={user.avatar}
                              alt={user.displayName}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                            {isOnline && (
                              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                            )}
                          </div>
                          <div className="text-left">
                            <p className="font-semibold text-foreground">{user.displayName}</p>
                            <p className="text-sm text-muted-foreground">@{user.username}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-8 h-8 text-destructive" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Delete Conversation?</h3>
                <p className="text-muted-foreground text-sm mb-6">
                  This will permanently delete all messages in this conversation. This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    className="flex-1 py-3 bg-secondary text-foreground rounded-xl font-medium hover:bg-secondary/80 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleDeleteConversation(deleteConfirm)}
                    className="flex-1 py-3 bg-destructive text-white rounded-xl font-medium hover:bg-destructive/90 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
};

export default Messages;
