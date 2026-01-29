import { useState, useRef, useEffect, useCallback } from "react";
import { ArrowLeft, Send, Smile, Image as ImageIcon, Phone, Video, X, Check, CheckCheck, Mic, MicOff, Paperclip, Search, MoreVertical, Reply, Forward, Trash2, Edit3, Palette, Play, Pause, File as FileIcon, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/contexts/UserContext";
import { useUser } from "@/hooks/useUsers";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow, format, isToday, isYesterday } from "date-fns";
import { toast } from "sonner";
import { useSocket } from "@/contexts/SocketContext";
import { useUploadFile } from "@/hooks/useUpload";
import { useQueryClient } from "@tanstack/react-query";
import {
  useMessages, useSendMessage, useMarkMessagesAsRead, useGetOrCreateConversation,
  useAddReaction, useRemoveReaction, useEditMessage, useDeleteMessage,
  useUpdateTheme, useSearchMessages, useForwardMessage, chatThemes, Message, Reaction
} from "@/hooks/useMessages";

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '😡'];
const EMOJI_LIST = ['😀', '😂', '😍', '🥰', '😎', '🤔', '😢', '😡', '👍', '👎', '❤️', '🔥', '💯', '🎉', '👏', '🙌', '💪', '🤝', '👀', '💀', '😭', '🥺', '✨', '💫'];

const Chat = () => {
  const { recipientId } = useParams<{ recipientId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useCurrentUser();
  const { data: recipientData } = useUser(recipientId || "");
  const queryClient = useQueryClient();
  const uploadMutation = useUploadFile();
  
  const { socket, onlineUsers, connectionQuality, joinConversation, leaveConversation, sendMessage: emitMessage, sendTyping, markAsRead } = useSocket();
  
  const [conversationId, setConversationId] = useState<string | null>(location.state?.conversationId || null);
  const [chatTheme, setChatTheme] = useState<string>(location.state?.theme || 'default');
  
  const recipient = location.state?.user || recipientData;
  const recipientName = recipientData?.displayName || recipient?.recipientName || recipient?.displayName || "User";
  const recipientUsername = recipientData?.username || recipient?.recipientUsername || recipient?.username || "user";
  const recipientAvatar = recipientData?.avatar || recipient?.recipientAvatar || recipient?.avatar || "/defaultprofile.jpg";
  const isOnline = onlineUsers.has(recipientId || "") || recipientData?.isOnline || recipient?.isOnline || false;

  // State
  const [messageText, setMessageText] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showForwardModal, setShowForwardModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const recordingIntervalRef = useRef<NodeJS.Timeout>();
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Mutations
  const getOrCreateConversation = useGetOrCreateConversation();
  const sendMessageMutation = useSendMessage();
  const markAsReadMutation = useMarkMessagesAsRead();
  const addReactionMutation = useAddReaction();
  const removeReactionMutation = useRemoveReaction();
  const editMessageMutation = useEditMessage();
  const deleteMessageMutation = useDeleteMessage();
  const updateThemeMutation = useUpdateTheme();
  const forwardMessageMutation = useForwardMessage();
  
  const { data: messages = [], isLoading: messagesLoading } = useMessages(conversationId || undefined, currentUser?._id);
  const { data: searchResults = [] } = useSearchMessages(conversationId || undefined, searchQuery);

  // Initialize conversation
  useEffect(() => {
    const initConversation = async () => {
      if (!currentUser || !recipientId || conversationId) return;
      try {
        const conv = await getOrCreateConversation.mutateAsync({ userId: currentUser._id, recipientId });
        setConversationId(conv._id);
        if (conv.theme) setChatTheme(conv.theme);
      } catch (error) {
        console.error("Failed to get/create conversation:", error);
      }
    };
    initConversation();
  }, [currentUser, recipientId, conversationId]);

  // Join conversation room
  useEffect(() => {
    if (conversationId) {
      joinConversation(conversationId);
      if (currentUser) {
        markAsReadMutation.mutate({ conversationId, userId: currentUser._id });
        markAsRead(conversationId);
      }
      return () => { leaveConversation(conversationId); };
    }
  }, [conversationId, currentUser]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;
    const handleTyping = ({ userId, isTyping }: { userId: string; isTyping: boolean }) => {
      if (userId === recipientId) setOtherUserTyping(isTyping);
    };
    socket.on("user_typing", handleTyping);
    return () => { socket.off("user_typing", handleTyping); };
  }, [socket, recipientId]);

  useEffect(() => {
    if (!socket || !conversationId) return;
    const handleNewMessage = (message: Message) => {
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
      if (currentUser && message.sender._id !== currentUser._id) {
        markAsReadMutation.mutate({ conversationId, userId: currentUser._id });
      }
    };
    socket.on("new_message", handleNewMessage);
    return () => { socket.off("new_message", handleNewMessage); };
  }, [socket, conversationId, currentUser, queryClient]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleTyping = useCallback(() => {
    if (!conversationId) return;
    if (!isTyping) {
      setIsTyping(true);
      sendTyping(conversationId, true);
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTyping(conversationId, false);
    }, 2000);
  }, [conversationId, isTyping, sendTyping]);

  const handleSendMessage = async () => {
    if (!messageText.trim() && !selectedImage && !selectedFile) return;
    if (!currentUser || !recipientId) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    if (conversationId) sendTyping(conversationId, false);

    try {
      let imageUrl = selectedImage;
      let fileData = null;

      if (selectedFile) {
        const uploadResult = await uploadMutation.mutateAsync(selectedFile);
        if (selectedFile.type.startsWith('image/')) {
          imageUrl = uploadResult.url;
        } else {
          fileData = { url: uploadResult.url, name: selectedFile.name, size: selectedFile.size, type: selectedFile.type };
        }
      }

      // Handle edit mode
      if (editingMessage) {
        await editMessageMutation.mutateAsync({ messageId: editingMessage._id, text: messageText.trim(), userId: currentUser._id });
        setEditingMessage(null);
        setMessageText("");
        return;
      }

      const result = await sendMessageMutation.mutateAsync({
        senderId: currentUser._id,
        recipientId,
        conversationId: conversationId || undefined,
        text: messageText.trim() || undefined,
        image: imageUrl || undefined,
        file: fileData || undefined,
        replyTo: replyingTo?._id,
        messageType: fileData ? 'file' : imageUrl ? 'image' : 'text',
      });
      
      if (!conversationId && result.conversationId) {
        setConversationId(result.conversationId);
        joinConversation(result.conversationId);
      }
      
      if (conversationId || result.conversationId) {
        emitMessage(conversationId || result.conversationId, result, recipientId);
      }
      
      setMessageText("");
      setSelectedImage(null);
      setSelectedFile(null);
      setReplyingTo(null);
      setShowEmojiPicker(false);
    } catch (error) {
      toast.error("Failed to send message");
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    if (!currentUser || !conversationId) return;
    const message = messages.find(m => m._id === messageId);
    const existingReaction = message?.reactions?.find(r => r.userId === currentUser._id);
    
    if (existingReaction?.emoji === emoji) {
      await removeReactionMutation.mutateAsync({ messageId, userId: currentUser._id, conversationId });
    } else {
      await addReactionMutation.mutateAsync({ messageId, userId: currentUser._id, emoji, conversationId });
    }
    setShowReactionPicker(null);
  };

  const handleDeleteMessage = async (forEveryone: boolean) => {
    if (!selectedMessage || !currentUser || !conversationId) return;
    await deleteMessageMutation.mutateAsync({ messageId: selectedMessage._id, userId: currentUser._id, forEveryone, conversationId });
    setShowDeleteModal(false);
    setSelectedMessage(null);
    toast.success("Message deleted");
  };

  const handleThemeChange = async (theme: string) => {
    if (!conversationId) return;
    await updateThemeMutation.mutateAsync({ conversationId, theme });
    setChatTheme(theme);
    setShowThemePicker(false);
    toast.success("Theme updated!");
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (e) => { audioChunksRef.current.push(e.data); };
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([audioBlob], 'voice-message.webm', { type: 'audio/webm' });
        const uploadResult = await uploadMutation.mutateAsync(file);
        
        if (currentUser && recipientId) {
          await sendMessageMutation.mutateAsync({
            senderId: currentUser._id,
            recipientId,
            conversationId: conversationId || undefined,
            voiceMessage: { url: uploadResult.url, duration: recordingTime },
            messageType: 'voice',
          });
        }
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => { setRecordingTime(t => t + 1); }, 1000);
    } catch (error) {
      toast.error("Could not access microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 25 * 1024 * 1024) {
        toast.error("File must be less than 25MB");
        return;
      }
      setSelectedFile(file);
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => setSelectedImage(reader.result as string);
        reader.readAsDataURL(file);
      }
    }
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    if (isToday(date)) return format(date, "h:mm a");
    if (isYesterday(date)) return `Yesterday ${format(date, "h:mm a")}`;
    return format(date, "MMM d, h:mm a");
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "read": return <CheckCheck className="w-3.5 h-3.5 text-accent" />;
      case "delivered": return <CheckCheck className="w-3.5 h-3.5 text-muted-foreground" />;
      default: return <Check className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  const themeColors = chatThemes[chatTheme as keyof typeof chatThemes] || chatThemes.default;

  if (!currentUser) {
    return <div className="relative h-full w-full bg-background flex items-center justify-center"><div className="text-foreground">Loading...</div></div>;
  }

  return (
    <div className={cn("relative h-full w-full flex flex-col", themeColors.background)}>
      {/* Header */}
      <div className="p-3 border-b border-border flex items-center justify-between bg-background/95 backdrop-blur-sm sticky top-0 z-10 lg:pl-24">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/messages")} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
            <ArrowLeft className="w-6 h-6 text-foreground" />
          </button>
          <button onClick={() => navigate(`/profile/${recipientId}`)} className="flex items-center gap-3">
            <div className="relative">
              <img src={recipientAvatar} alt={recipientName} className="w-10 h-10 rounded-full object-cover" />
              {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />}
            </div>
            <div className="text-left">
              <p className="font-semibold text-foreground text-sm">{recipientName}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                {otherUserTyping ? <span className="text-accent">typing...</span> : isOnline ? "Active now" : "Offline"}
                {connectionQuality === 'poor' && <span className="text-yellow-500 text-[10px]">• Slow</span>}
                {connectionQuality === 'offline' && <span className="text-red-500 text-[10px]">• Reconnecting...</span>}
              </p>
            </div>
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowSearch(!showSearch)} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
            <Search className="w-5 h-5 text-foreground" />
          </button>
          <button onClick={() => toast.info("Voice call coming soon!")} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
            <Phone className="w-5 h-5 text-foreground" />
          </button>
          <button onClick={() => toast.info("Video call coming soon!")} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
            <Video className="w-5 h-5 text-foreground" />
          </button>
          <div className="relative">
            <button onClick={() => setShowMoreMenu(!showMoreMenu)} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
              <MoreVertical className="w-5 h-5 text-foreground" />
            </button>
            <AnimatePresence>
              {showMoreMenu && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-12 bg-card border border-border rounded-xl shadow-xl z-50 py-2 min-w-[180px]">
                  <button onClick={() => { setShowThemePicker(true); setShowMoreMenu(false); }} className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-secondary transition-colors">
                    <Palette className="w-5 h-5" /><span>Change Theme</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <AnimatePresence>
        {showSearch && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-b border-border overflow-hidden lg:pl-24">
            <div className="p-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search messages..."
                  className="w-full pl-10 pr-4 py-2 bg-secondary rounded-lg text-foreground placeholder:text-muted-foreground outline-none text-sm" />
              </div>
              {searchResults.length > 0 && (
                <div className="mt-2 max-h-40 overflow-y-auto space-y-1">
                  {searchResults.map(msg => (
                    <div key={msg._id} className="p-2 bg-secondary/50 rounded-lg text-sm">
                      <p className="text-xs text-muted-foreground">{msg.sender.displayName}</p>
                      <p className="text-foreground truncate">{msg.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide lg:pl-24">
        {messagesLoading ? (
          <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <img src={recipientAvatar} alt={recipientName} className="w-20 h-20 rounded-full object-cover mb-4" />
            <h3 className="text-lg font-semibold text-foreground">{recipientName}</h3>
            <p className="text-muted-foreground text-sm">@{recipientUsername}</p>
            <p className="text-muted-foreground text-sm mt-4">Start a conversation with {recipientName}</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const isOwn = message.sender._id === currentUser._id;
              const showAvatar = !isOwn && (index === 0 || messages[index - 1].sender._id !== message.sender._id);
              
              return (
                <motion.div key={message._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={cn("flex items-end gap-2 group", isOwn ? "justify-end" : "justify-start")}>
                  {!isOwn && <div className="w-8">{showAvatar && <img src={recipientAvatar} alt="" className="w-8 h-8 rounded-full object-cover" />}</div>}
                  <div className={cn("max-w-[70%] flex flex-col relative", isOwn ? "items-end" : "items-start")}>
                    {/* Reply preview */}
                    {message.replyTo && (
                      <div className={cn("text-xs px-3 py-1.5 rounded-t-lg mb-0.5 max-w-full", isOwn ? "bg-accent/30" : "bg-secondary/70")}>
                        <p className="font-medium text-muted-foreground">{message.replyTo.sender?.displayName}</p>
                        <p className="truncate text-muted-foreground/70">{message.replyTo.text}</p>
                      </div>
                    )}
                    {/* Message content */}
                    {message.deletedForEveryone ? (
                      <div className={cn("px-4 py-2.5 rounded-2xl italic text-muted-foreground", isOwn ? "bg-secondary" : "bg-secondary/50")}>This message was deleted</div>
                    ) : (
                      <>
                        {message.image && (
                          <button onClick={() => setPreviewImage(message.image || null)} className="block">
                            <img src={message.image} alt="Shared" className="rounded-2xl max-h-60 object-cover mb-1 hover:opacity-90 transition-opacity cursor-pointer" />
                          </button>
                        )}
                        {message.video && <video src={message.video} controls className="rounded-2xl max-h-60 mb-1" />}
                        {message.voiceMessage?.url && (
                          <div className={cn("px-4 py-2.5 rounded-2xl flex items-center gap-2", isOwn ? themeColors.bubble + " text-white" : "bg-secondary")}>
                            <Play className="w-5 h-5" /><span className="text-sm">{message.voiceMessage.duration}s</span>
                            <audio src={message.voiceMessage.url} controls className="h-8" />
                          </div>
                        )}
                        {message.gif?.url && <img src={message.gif.url} alt="GIF" className="rounded-2xl max-h-48" />}
                        {message.file?.url && (
                          <a href={message.file.url} target="_blank" rel="noopener noreferrer"
                            className={cn("px-4 py-2.5 rounded-2xl flex items-center gap-2", isOwn ? themeColors.bubble + " text-white" : "bg-secondary")}>
                            <FileIcon className="w-5 h-5" />
                            <div><p className="text-sm font-medium truncate max-w-[150px]">{message.file.name}</p><p className="text-xs opacity-70">{(message.file.size / 1024).toFixed(1)} KB</p></div>
                          </a>
                        )}
                        {message.text && (
                          <div className={cn("px-4 py-2.5 rounded-2xl", isOwn ? themeColors.bubble + " text-white rounded-br-md" : "bg-secondary text-foreground rounded-bl-md")}>
                            <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
                            {message.isEdited && <span className="text-[10px] opacity-60 ml-1">(edited)</span>}
                          </div>
                        )}
                      </>
                    )}
                    {/* Reactions */}
                    {message.reactions?.length > 0 && (
                      <div className="flex gap-0.5 mt-1">
                        {message.reactions.map((r, i) => (
                          <span key={i} className="text-sm bg-secondary/80 rounded-full px-1.5 py-0.5">{r.emoji}</span>
                        ))}
                      </div>
                    )}
                    {/* Time and status */}
                    <div className={cn("flex items-center gap-1 mt-1", isOwn ? "justify-end" : "justify-start")}>
                      <span className="text-[10px] text-muted-foreground">{formatMessageTime(message.createdAt)}</span>
                      {isOwn && getStatusIcon(message.status)}
                    </div>
                    {/* Message actions (on hover) */}
                    <div className={cn("absolute top-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1", isOwn ? "-left-24" : "-right-24")}>
                      <button onClick={() => setShowReactionPicker(message._id)} className="p-1.5 bg-card rounded-full shadow hover:bg-secondary"><Smile className="w-4 h-4" /></button>
                      <button onClick={() => setReplyingTo(message)} className="p-1.5 bg-card rounded-full shadow hover:bg-secondary"><Reply className="w-4 h-4" /></button>
                      <button onClick={() => { setSelectedMessage(message); setShowForwardModal(true); }} className="p-1.5 bg-card rounded-full shadow hover:bg-secondary"><Forward className="w-4 h-4" /></button>
                      {isOwn && <button onClick={() => { setEditingMessage(message); setMessageText(message.text); }} className="p-1.5 bg-card rounded-full shadow hover:bg-secondary"><Edit3 className="w-4 h-4" /></button>}
                      <button onClick={() => { setSelectedMessage(message); setShowDeleteModal(true); }} className="p-1.5 bg-card rounded-full shadow hover:bg-secondary text-destructive"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    {/* Reaction picker */}
                    <AnimatePresence>
                      {showReactionPicker === message._id && (
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                          className={cn("absolute -top-10 bg-card border border-border rounded-full px-2 py-1 shadow-xl flex gap-1 z-50", isOwn ? "right-0" : "left-0")}>
                          {REACTION_EMOJIS.map(emoji => (
                            <button key={emoji} onClick={() => handleReaction(message._id, emoji)} className="text-lg hover:scale-125 transition-transform">{emoji}</button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
            {otherUserTyping && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-end gap-2">
                <img src={recipientAvatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                <div className="bg-secondary px-4 py-3 rounded-2xl rounded-bl-md">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Reply Preview */}
      {replyingTo && (
        <div className="px-4 py-2 border-t border-border bg-secondary/30 flex items-center justify-between lg:pl-24">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-accent font-medium">Replying to {replyingTo.sender.displayName}</p>
            <p className="text-sm text-muted-foreground truncate">{replyingTo.text}</p>
          </div>
          <button onClick={() => setReplyingTo(null)} className="p-1"><X className="w-5 h-5 text-muted-foreground" /></button>
        </div>
      )}

      {/* Edit Preview */}
      {editingMessage && (
        <div className="px-4 py-2 border-t border-border bg-accent/10 flex items-center justify-between lg:pl-24">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-accent font-medium">Editing message</p>
            <p className="text-sm text-muted-foreground truncate">{editingMessage.text}</p>
          </div>
          <button onClick={() => { setEditingMessage(null); setMessageText(""); }} className="p-1"><X className="w-5 h-5 text-muted-foreground" /></button>
        </div>
      )}

      {/* File/Image Preview */}
      {(selectedImage || selectedFile) && (
        <div className="p-2 border-t border-border lg:pl-24">
          <div className="relative inline-block">
            {selectedImage ? (
              <img src={selectedImage} alt="Preview" className="h-20 rounded-lg object-cover" />
            ) : selectedFile && (
              <div className="flex items-center gap-2 bg-secondary px-3 py-2 rounded-lg">
                <FileIcon className="w-5 h-5" />
                <span className="text-sm truncate max-w-[150px]">{selectedFile.name}</span>
              </div>
            )}
            <button onClick={() => { setSelectedImage(null); setSelectedFile(null); }} className="absolute -top-2 -right-2 w-6 h-6 bg-destructive rounded-full flex items-center justify-center">
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-3 border-t border-border bg-background lg:pl-24">
        {isRecording ? (
          <div className="flex items-center gap-3">
            <div className="flex-1 flex items-center gap-3 bg-destructive/10 rounded-full px-4 py-2.5">
              <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
              <span className="text-destructive font-medium">{formatRecordingTime(recordingTime)}</span>
              <span className="text-muted-foreground text-sm">Recording...</span>
            </div>
            <button onClick={stopRecording} className="w-12 h-12 rounded-full bg-destructive flex items-center justify-center">
              <MicOff className="w-6 h-6 text-white" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button onClick={() => fileInputRef.current?.click()} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
              <Paperclip className="w-5 h-5 text-muted-foreground" />
            </button>
            <input ref={fileInputRef} type="file" onChange={handleFileSelect} className="hidden" />
            <button onClick={() => imageInputRef.current?.click()} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
              <ImageIcon className="w-5 h-5 text-muted-foreground" />
            </button>
            <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
            
            <div className="flex-1 relative">
              <input type="text" value={messageText} onChange={(e) => { setMessageText(e.target.value); handleTyping(); }}
                placeholder={editingMessage ? "Edit message..." : "Message..."} onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                className="w-full px-4 py-2.5 bg-secondary rounded-full text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent pr-12" />
              <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="absolute right-3 top-1/2 -translate-y-1/2">
                <Smile className="w-5 h-5 text-muted-foreground hover:text-foreground transition-colors" />
              </button>
              <AnimatePresence>
                {showEmojiPicker && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                    className="absolute bottom-14 right-0 bg-card border border-border rounded-xl p-3 shadow-xl z-50 w-64">
                    <div className="grid grid-cols-8 gap-1">
                      {EMOJI_LIST.map((emoji) => (
                        <button key={emoji} onClick={() => { setMessageText(prev => prev + emoji); setShowEmojiPicker(false); }}
                          className="w-7 h-7 flex items-center justify-center hover:bg-secondary rounded text-lg transition-colors">{emoji}</button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {(messageText.trim() || selectedImage || selectedFile) ? (
              <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} onClick={handleSendMessage} disabled={sendMessageMutation.isPending}
                className="w-10 h-10 rounded-full bg-accent flex items-center justify-center hover:bg-accent/90 transition-colors disabled:opacity-50">
                <Send className="w-5 h-5 text-white" />
              </motion.button>
            ) : (
              <button onClick={startRecording} className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center transition-colors">
                <Mic className="w-5 h-5 text-muted-foreground" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Theme Picker Modal */}
      <AnimatePresence>
        {showThemePicker && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4" onClick={() => setShowThemePicker(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-foreground mb-4">Choose Theme</h3>
              <div className="grid grid-cols-5 gap-3">
                {Object.entries(chatThemes).map(([key, value]) => (
                  <button key={key} onClick={() => handleThemeChange(key)}
                    className={cn("w-12 h-12 rounded-full transition-transform hover:scale-110", chatTheme === key && "ring-2 ring-offset-2 ring-accent")}
                    style={{ backgroundColor: value.primary }} />
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {showDeleteModal && selectedMessage && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4" onClick={() => setShowDeleteModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-foreground mb-2">Delete Message?</h3>
              <p className="text-muted-foreground text-sm mb-4">Choose how to delete this message</p>
              <div className="space-y-2">
                <button onClick={() => handleDeleteMessage(false)} className="w-full py-3 bg-secondary text-foreground rounded-xl font-medium hover:bg-secondary/80 transition-colors">Delete for me</button>
                {selectedMessage.sender._id === currentUser._id && (
                  <button onClick={() => handleDeleteMessage(true)} className="w-full py-3 bg-destructive text-white rounded-xl font-medium hover:bg-destructive/90 transition-colors">Delete for everyone</button>
                )}
                <button onClick={() => setShowDeleteModal(false)} className="w-full py-3 text-muted-foreground font-medium">Cancel</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Forward Modal */}
      <AnimatePresence>
        {showForwardModal && selectedMessage && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4" onClick={() => setShowForwardModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-foreground mb-4">Forward Message</h3>
              <p className="text-muted-foreground text-sm mb-4">Select conversations to forward to (coming soon)</p>
              <button onClick={() => setShowForwardModal(false)} className="w-full py-3 bg-secondary text-foreground rounded-xl font-medium">Close</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image Preview Modal */}
      <AnimatePresence>
        {previewImage && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 bg-black/95 z-[200] flex flex-col"
            onClick={() => setPreviewImage(null)}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4">
              <button
                onClick={() => setPreviewImage(null)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-6 h-6 text-white" />
              </button>
              <p className="text-white/80 text-sm">Shared Image</p>
              <div className="w-10" />
            </div>

            {/* Image Container */}
            <div 
              className="flex-1 flex items-center justify-center p-4 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.img
                src={previewImage}
                alt="Preview"
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", damping: 25 }}
                drag
                dragConstraints={{ left: -100, right: 100, top: -100, bottom: 100 }}
                dragElastic={0.1}
              />
            </div>

            {/* Footer Actions */}
            <div className="p-4 flex justify-center gap-4">
              <a 
                href={previewImage} 
                download 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-medium transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                Download
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Chat;
