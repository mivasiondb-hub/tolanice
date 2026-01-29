import { useState } from "react";
import { Bell, Heart, MessageCircle, UserPlus, AtSign, Share2, ArrowLeft, Check, Trash2, Reply } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCurrentUser } from "@/contexts/UserContext";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { 
  useNotifications, 
  useMarkAsRead, 
  useMarkAllAsRead, 
  useDeleteNotification,
  useClearAllNotifications,
  getNotificationRoute,
  Notification 
} from "@/hooks/useNotifications";
import BottomNav from "@/components/layout/BottomNav";

const Notifications = () => {
  const navigate = useNavigate();
  const { currentUser } = useCurrentUser();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  
  const { data, isLoading } = useNotifications(currentUser?._id);
  const markAsReadMutation = useMarkAsRead();
  const markAllAsReadMutation = useMarkAllAsRead();
  const deleteNotificationMutation = useDeleteNotification();
  const clearAllMutation = useClearAllNotifications();

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const filteredNotifications = filter === "unread" 
    ? notifications.filter(n => !n.isRead)
    : notifications;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "like": return <Heart className="w-5 h-5 text-red-500" />;
      case "like_comment": return <Heart className="w-5 h-5 text-red-400" />;
      case "like_reply": return <Heart className="w-5 h-5 text-red-300" />;
      case "follow": return <UserPlus className="w-5 h-5 text-accent" />;
      case "mention": return <AtSign className="w-5 h-5 text-blue-500" />;
      case "message": return <MessageCircle className="w-5 h-5 text-accent" />;
      case "comment": return <MessageCircle className="w-5 h-5 text-green-500" />;
      case "reply": return <Reply className="w-5 h-5 text-green-400" />;
      case "repost": return <Share2 className="w-5 h-5 text-purple-500" />;
      default: return <Bell className="w-5 h-5 text-foreground" />;
    }
  };

  const getNotificationLabel = (type: string) => {
    switch (type) {
      case "like": return "Like";
      case "like_comment": return "Like";
      case "like_reply": return "Like";
      case "follow": return "Follow";
      case "mention": return "Mention";
      case "message": return "Message";
      case "comment": return "Comment";
      case "reply": return "Reply";
      case "repost": return "Share";
      case "system": return "System";
      default: return "";
    }
  };

  const handleNotificationClick = (notif: Notification) => {
    if (!currentUser) return;
    
    // Mark as read
    if (!notif.isRead) {
      markAsReadMutation.mutate({ notificationId: notif._id, userId: currentUser._id });
    }
    
    // Get the route using the helper function (handles backward compatibility)
    const route = getNotificationRoute(notif);
    
    // Navigate to the route
    if (notif.type === 'message') {
      navigate(route, { state: { user: notif.actor } });
    } else {
      navigate(route);
    }
  };

  const handleMarkAllAsRead = () => {
    if (currentUser) {
      markAllAsReadMutation.mutate(currentUser._id);
    }
  };

  const handleClearAll = () => {
    if (currentUser && window.confirm('Are you sure you want to clear all notifications?')) {
      clearAllMutation.mutate(currentUser._id);
    }
  };

  const handleDelete = (e: React.MouseEvent, notifId: string) => {
    e.stopPropagation();
    if (currentUser) {
      deleteNotificationMutation.mutate({ notificationId: notifId, userId: currentUser._id });
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Please sign in to view notifications</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0 lg:pl-20">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-full hover:bg-secondary flex items-center justify-center"
              >
                <ArrowLeft className="w-5 h-5 text-foreground" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-foreground">Notifications</h1>
                {unreadCount > 0 && (
                  <p className="text-xs text-muted-foreground">{unreadCount} unread</p>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-sm text-accent hover:underline flex items-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  Mark all read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-sm text-muted-foreground hover:text-destructive flex items-center gap-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          
          {/* Filter Tabs */}
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => setFilter("all")}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
                filter === "all" 
                  ? "bg-accent text-white" 
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              All
            </button>
            <button
              onClick={() => setFilter("unread")}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
                filter === "unread" 
                  ? "bg-accent text-white" 
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              Unread {unreadCount > 0 && `(${unreadCount})`}
            </button>
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="max-w-2xl mx-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <Bell className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {filter === "unread" 
                ? "You're all caught up!" 
                : "When someone interacts with you, you'll see it here"}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredNotifications.map((notif) => (
              <div
                key={notif._id}
                onClick={() => handleNotificationClick(notif)}
                className={cn(
                  "p-4 flex items-start gap-3 hover:bg-secondary/50 transition-colors cursor-pointer group",
                  !notif.isRead && "bg-accent/5"
                )}
              >
                <div className="relative flex-shrink-0">
                  <img
                    src={notif.actor.avatar}
                    alt={notif.actor.displayName}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-background flex items-center justify-center shadow-sm">
                    {getNotificationIcon(notif.type)}
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-foreground">
                      <span className="font-semibold">{notif.actor.displayName}</span>{" "}
                      <span className="text-muted-foreground">{notif.message}</span>
                    </p>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground">
                      {getNotificationLabel(notif.type)}
                    </span>
                  </div>
                  {notif.preview && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      "{notif.preview}"
                    </p>
                  )}
                  {notif.activityContext && (
                    <p className="text-xs text-accent/80 mt-0.5">
                      {notif.activityContext}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  {!notif.isRead && (
                    <div className="w-2 h-2 rounded-full bg-accent flex-shrink-0" />
                  )}
                  <button
                    onClick={(e) => handleDelete(e, notif._id)}
                    className="w-8 h-8 rounded-full hover:bg-secondary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default Notifications;
