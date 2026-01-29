import { useState } from "react";
import { Home, PlusCircle, Video, UserCircle, Search, MessageCircle, Bell, X, Heart, UserPlus, AtSign, Send, Share2, Reply } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/contexts/UserContext";
import { useTheme } from "@/contexts/ThemeContext";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { useNotifications, useUnreadCount, useMarkAsRead, useMarkAllAsRead, getNotificationRoute, Notification as NotificationType } from "@/hooks/useNotifications";
import { useConversations, useUnreadMessageCount } from "@/hooks/useMessages";
import { useSocket } from "@/contexts/SocketContext";

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useCurrentUser();
  const { theme } = useTheme();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const { onlineUsers } = useSocket();

  // Use backend notifications
  const { data: notificationsData } = useNotifications(currentUser?._id);
  const { data: unreadData } = useUnreadCount(currentUser?._id);
  const markAsReadMutation = useMarkAsRead();
  const markAllAsReadMutation = useMarkAllAsRead();

  // Use backend messages
  const { data: conversations = [] } = useConversations(currentUser?._id);
  const { data: unreadMessageData } = useUnreadMessageCount(currentUser?._id);

  const notifications = notificationsData?.notifications || [];
  const unreadNotifications = unreadData?.unreadCount || 0;
  const unreadMessages = unreadMessageData?.unreadCount || 0;

  // Mobile bottom nav items (5 items - Home, Search, Create, Vins, Messages)
  const mobileNavItems = [
    { icon: Home, path: "/", label: "Home" },
    { icon: Search, path: "/search", label: "Search" },
    { icon: PlusCircle, path: "/create", label: "Create", isCenter: true },
    { icon: Video, path: "/vins", label: "Vins" },
    { icon: MessageCircle, path: "/messages", label: "Messages", badge: unreadMessages },
  ];

  // Desktop nav items (arranged vertically) - Profile moved to end after notifications/messages
  const desktopNavItems = [
    { icon: Home, path: "/", label: "Home" },
    { icon: Search, path: "/search", label: "Search" },
    { icon: PlusCircle, path: "/create", label: "Create", isCenter: true },
    { icon: Video, path: "/vins", label: "Vins" },
  ];

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "like": return <Heart className="w-4 h-4 text-red-500" />;
      case "like_comment": return <Heart className="w-4 h-4 text-red-400" />;
      case "like_reply": return <Heart className="w-4 h-4 text-red-300" />;
      case "follow": return <UserPlus className="w-4 h-4 text-accent" />;
      case "mention": return <AtSign className="w-4 h-4 text-blue-500" />;
      case "message": return <MessageCircle className="w-4 h-4 text-accent" />;
      case "comment": return <MessageCircle className="w-4 h-4 text-green-500" />;
      case "reply": return <Reply className="w-4 h-4 text-green-400" />;
      case "repost": return <Share2 className="w-4 h-4 text-purple-500" />;
      default: return <Bell className="w-4 h-4 text-foreground" />;
    }
  };

  const handleMarkAllAsRead = () => {
    if (currentUser) {
      markAllAsReadMutation.mutate(currentUser._id);
    }
  };

  const handleNotificationClick = (notif: NotificationType) => {
    if (!currentUser) return;
    
    // Mark as read
    if (!notif.isRead) {
      markAsReadMutation.mutate({ notificationId: notif._id, userId: currentUser._id });
    }
    
    // Close notifications panel
    setShowNotifications(false);
    
    // Get the route using the helper function (handles backward compatibility)
    const route = getNotificationRoute(notif);
    
    // Navigate to the route
    if (notif.type === 'message') {
      // For messages, pass user state for chat
      navigate(route, { state: { user: notif.actor } });
    } else {
      navigate(route);
    }
  };

  return (
    <>
      {/* Mobile Header - Profile and Notifications (hidden on Create page) */}
      {location.pathname !== '/create' && (
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-background/95 backdrop-blur-md border-b border-border/50 flex items-center justify-between px-4 z-50">
        {/* Logo - Use appropriate logo based on theme */}
        <img 
          src={theme === 'dark' ? "/tolanice_logo_dark.png" : "/tolanice_logo-light.png"}
          alt="Tolanice" 
          className="h-8"
        />
        
        {/* Header Icons */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <button
            onClick={() => {
              // Mark all as read when navigating to notifications
              if (currentUser && unreadNotifications > 0) {
                markAllAsReadMutation.mutate(currentUser._id);
              }
              navigate('/notifications');
            }}
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center relative",
              location.pathname === '/notifications' ? "bg-accent/20 text-accent" : "text-muted-foreground hover:bg-secondary"
            )}
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadNotifications > 99 ? '99+' : unreadNotifications}
              </span>
            )}
          </button>
          
          {/* Profile */}
          <button
            onClick={() => navigate('/profile')}
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center overflow-hidden",
              location.pathname === '/profile' ? "ring-2 ring-accent" : ""
            )}
          >
            {currentUser?.avatar ? (
              <img 
                src={currentUser.avatar} 
                alt="Profile" 
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <UserCircle className="w-6 h-6 text-muted-foreground" />
            )}
          </button>
        </div>
      </div>
      )}

      {/* Mobile Bottom Navigation (hidden on Create page) */}
      {location.pathname !== '/create' && (
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-background/95 backdrop-blur-md border-t border-border/50 flex items-center justify-around px-4 pb-safe z-50">
      {mobileNavItems.map((item) => {
        const isActive = location.pathname === item.path;
        const Icon = item.icon;
        const badge = (item as any).badge;

        if (item.isCenter) {
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="w-14 h-14 bg-gradient-to-br from-accent via-pink-500 to-orange-400 rounded-full flex items-center justify-center -mt-6 shadow-xl shadow-accent/40 transition-all hover:scale-110 active:scale-95"
            >
              <Icon className="w-7 h-7 text-white" />
            </button>
          );
        }

        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={cn(
              "flex flex-col items-center gap-0.5 transition-all relative",
              isActive ? "text-foreground" : "text-muted-foreground"
            )}
          >
            <div className="relative">
              <Icon className={cn("w-6 h-6 transition-all", isActive && "scale-110")} />
              {badge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </div>
            {isActive && (
              <div className="w-1 h-1 rounded-full bg-accent mt-0.5" />
            )}
          </button>
        );
      })}
    </nav>
      )}

    {/* Desktop Sidebar Navigation */}
    <nav className="hidden lg:flex fixed left-6 top-1/2 -translate-y-1/2 flex-col gap-3 bg-card/50 backdrop-blur-md border border-border/50 rounded-2xl p-3 shadow-xl z-50">
      {desktopNavItems.map((item) => {
        const isActive = location.pathname === item.path;
        const Icon = item.icon;

        if (item.isCenter) {
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="w-11 h-11 bg-gradient-to-br from-accent via-pink-500 to-orange-400 rounded-xl flex items-center justify-center shadow-lg shadow-accent/40 transition-all hover:scale-110 active:scale-95"
              title={item.label}
            >
              <Icon className="w-5 h-5 text-white" />
            </button>
          );
        }

        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={cn(
              "w-11 h-11 rounded-xl flex items-center justify-center transition-all relative",
              isActive ? "bg-accent/20 text-accent" : "text-muted-foreground hover:bg-secondary"
            )}
            title={item.label}
          >
            <Icon className={cn("w-5 h-5 transition-all", isActive && "scale-110")} />
            {isActive && (
              <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full bg-accent" />
            )}
          </button>
        );
      })}

      {/* Notifications Button */}
      <button
        onClick={() => { setShowNotifications(true); setShowMessages(false); }}
        className={cn(
          "w-11 h-11 rounded-xl flex items-center justify-center transition-all relative",
          showNotifications ? "bg-accent/20 text-accent" : "text-muted-foreground hover:bg-secondary"
        )}
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadNotifications > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadNotifications}
          </span>
        )}
      </button>

      {/* Messages Button */}
      <button
        onClick={() => { setShowMessages(true); setShowNotifications(false); }}
        className={cn(
          "w-11 h-11 rounded-xl flex items-center justify-center transition-all relative",
          showMessages ? "bg-accent/20 text-accent" : "text-muted-foreground hover:bg-secondary"
        )}
        title="Messages"
      >
        <MessageCircle className="w-5 h-5" />
        {unreadMessages > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-accent text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadMessages}
          </span>
        )}
      </button>

      {/* Profile Button - Last item */}
      <button
        onClick={() => navigate("/profile")}
        className={cn(
          "w-11 h-11 rounded-xl flex items-center justify-center transition-all relative",
          location.pathname === "/profile" ? "bg-accent/20 text-accent" : "text-muted-foreground hover:bg-secondary"
        )}
        title="Profile"
      >
        <UserCircle className={cn("w-5 h-5 transition-all", location.pathname === "/profile" && "scale-110")} />
        {location.pathname === "/profile" && (
          <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full bg-accent" />
        )}
      </button>
    </nav>

    {/* Notifications Sidebar Panel */}
    <AnimatePresence>
      {showNotifications && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[100]"
            onClick={() => setShowNotifications(false)}
          />
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed left-20 top-0 bottom-0 w-80 bg-background border-r border-border shadow-2xl z-[101] flex flex-col"
          >
            {/* Header */}
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">Notifications</h2>
              <div className="flex items-center gap-2">
                {unreadNotifications > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xs text-accent hover:underline"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setShowNotifications(false)}
                  className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center"
                >
                  <X className="w-5 h-5 text-foreground" />
                </button>
              </div>
            </div>

            {/* Notifications List */}
            <div className="flex-1 overflow-y-auto scrollbar-hide">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                  <Bell className="w-12 h-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No notifications yet</p>
                  <p className="text-xs text-muted-foreground mt-1">When someone interacts with you, you'll see it here</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {notifications.map((notif) => (
                    <div
                      key={notif._id}
                      onClick={() => handleNotificationClick(notif)}
                      className={cn(
                        "p-4 flex items-start gap-3 hover:bg-secondary/50 transition-colors cursor-pointer",
                        !notif.isRead && "bg-accent/5"
                      )}
                    >
                      <div className="relative">
                        <img
                          src={notif.actor.avatar}
                          alt={notif.actor.displayName}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-background flex items-center justify-center">
                          {getNotificationIcon(notif.type)}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground">
                          <span className="font-semibold">{notif.actor.displayName}</span>{" "}
                          <span className="text-muted-foreground">{notif.message}</span>
                        </p>
                        {notif.preview && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">"{notif.preview}"</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                      {!notif.isRead && (
                        <div className="w-2 h-2 rounded-full bg-accent mt-2 flex-shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>

    {/* Messages Sidebar Panel */}
    <AnimatePresence>
      {showMessages && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[100]"
            onClick={() => setShowMessages(false)}
          />
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed left-20 top-0 bottom-0 w-80 bg-background border-r border-border shadow-2xl z-[101] flex flex-col"
          >
            {/* Header */}
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">Messages</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setShowMessages(false); navigate("/messages"); }}
                  className="text-xs text-accent hover:underline"
                >
                  See all
                </button>
                <button
                  onClick={() => setShowMessages(false)}
                  className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center"
                >
                  <X className="w-5 h-5 text-foreground" />
                </button>
              </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto scrollbar-hide">
              {conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                  <MessageCircle className="w-12 h-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No messages yet</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {conversations.map((conv) => {
                    const isOnline = onlineUsers.has(conv.recipientId) || conv.isOnline;
                    
                    return (
                      <button
                        key={conv._id}
                        onClick={() => {
                          setShowMessages(false);
                          navigate(`/chat/${conv.recipientId}`, { 
                            state: { 
                              user: conv,
                              conversationId: conv._id 
                            } 
                          });
                        }}
                        className="w-full p-4 flex items-center gap-3 hover:bg-secondary/50 transition-colors text-left"
                      >
                        <div className="relative">
                          <img
                            src={conv.recipientAvatar}
                            alt={conv.recipientName}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                          {isOnline && (
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-foreground text-sm truncate">{conv.recipientName}</p>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDistanceToNow(new Date(conv.lastMessageTime), { addSuffix: false })}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            <p className={cn(
                              "text-xs truncate",
                              conv.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground"
                            )}>
                              {conv.lastMessage || "Start a conversation"}
                            </p>
                            {conv.unreadCount > 0 && (
                              <span className="ml-2 min-w-[18px] h-[18px] px-1 bg-accent text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* New Message Button */}
            <div className="p-4 border-t border-border">
              <button
                onClick={() => { setShowMessages(false); navigate("/messages"); }}
                className="w-full py-2.5 bg-accent text-white rounded-full font-medium hover:bg-accent/90 transition-colors flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                New Message
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  </>
  );
};

export default BottomNav;
