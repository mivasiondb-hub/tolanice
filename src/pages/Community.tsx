import { Heart, MessageCircle, Send, Bookmark, Share2, MapPin } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import BottomNav from "@/components/layout/BottomNav";
import { usePosts, useLikePost, useSavePost, useSharePost } from "@/hooks/usePosts";
import { useStories } from "@/hooks/useStories";
import { useCurrentUser } from "@/contexts/UserContext";

const Community = () => {
  const { currentUser } = useCurrentUser();
  const { data: allPosts = [], isLoading: postsLoading } = usePosts();
  const { data: storyGroups = [], isLoading: storiesLoading } = useStories(currentUser?._id);
  const likeMutation = useLikePost();
  const saveMutation = useSavePost();
  const shareMutation = useSharePost();

  // Filter to only show REAL posts from database (no mock data)
  const posts = allPosts.filter(post => post._id && post.user?._id);

  // Track locally liked posts for optimistic UI
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);

  const toggleLike = (postId: string) => {
    if (currentUser) {
      setLikedPostIds(prev => 
        prev.includes(postId) 
          ? prev.filter(id => id !== postId)
          : [...prev, postId]
      );
      likeMutation.mutate({ postId, userId: currentUser._id });
    }
  };

  const handleSave = (postId: string) => {
    if (currentUser) {
      saveMutation.mutate({ postId, userId: currentUser._id });
    }
  };

  const handleShare = (postId: string) => {
    shareMutation.mutate(postId);
  };

  // Stories - Only show real user story + database stories
  const stories = [
    { 
      name: "Your Story", 
      image: currentUser?.avatar, 
      isUser: true 
    },
    ...storyGroups.map(group => ({
      name: group.user.username,
      image: group.user.avatar,
      isUser: false
    }))
  ];

  return (
    <div className="relative h-full w-full bg-background overflow-hidden">
      {/* Header */}
      <div className="sticky top-0 z-20 glass px-4 lg:px-6 py-3 flex items-center justify-between">
        <h1 className="text-xl lg:text-2xl font-bold text-foreground">Community</h1>
        <div className="flex gap-3">
          <button className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors">
            <Heart className="w-5 h-5 text-foreground" />
          </button>
          <button className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors">
            <Share2 className="w-5 h-5 text-foreground" />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="h-full overflow-y-auto pb-24 scrollbar-hide">
        {/* Stories */}
        <div className="px-4 py-3 overflow-x-auto scrollbar-hide">
          <div className="flex gap-4">
            {stories.map((story, i) => (
              <div key={i} className="flex flex-col items-center gap-1 min-w-fit animate-fade-in" style={{ animationDelay: `${i * 100}ms` }}>
                <div className={cn(
                  "w-16 h-16 rounded-full p-0.5",
                  story.isUser 
                    ? "bg-secondary" 
                    : "bg-gradient-to-br from-accent via-pink-500 to-orange-400"
                )}>
                  <img
                    src={story.image}
                    alt={story.name}
                    className="w-full h-full rounded-full object-cover border-2 border-background"
                  />
                </div>
                <span className="text-xs text-foreground/80 truncate max-w-[64px]">{story.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-border mx-4" />

        {/* Posts Feed */}
        <div className="flex flex-col lg:grid lg:grid-cols-2 xl:grid-cols-3 gap-4 p-4 lg:p-6">
          {posts.slice(0, 5).map((post, i) => (
            <div 
              key={post._id} 
              className="bg-card rounded-2xl overflow-hidden animate-fade-in"
              style={{ animationDelay: `${(i + stories.length) * 100}ms` }}
            >
              {/* Post Header */}
              <div className="flex items-center gap-3 p-3">
                <img
                  src={post.user.avatar}
                  alt={post.user.username}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="flex-1">
                  <span className="font-semibold text-foreground">{post.user.username}</span>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    {post.location || 'Unknown'}
                  </div>
                </div>
              </div>

              {/* Post Image */}
              <img
                src={post.mediaUrl}
                alt="Post"
                className="w-full aspect-[4/3] object-cover"
              />

              {/* Engagement Bar */}
              <div className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex gap-4">
                    <button 
                      onClick={() => toggleLike(post._id)}
                      className="flex items-center gap-1.5"
                    >
                      <Heart className={cn(
                        "w-6 h-6 transition-all",
                        (likedPostIds.includes(post._id) || post.likes.includes(currentUser?._id || ''))
                          ? "fill-accent text-accent" 
                          : "text-foreground"
                      )} />
                      <span className="text-sm text-foreground">{post.likeCount > 1000 ? `${(post.likeCount / 1000).toFixed(1)}K` : post.likeCount}</span>
                    </button>
                    <button className="flex items-center gap-1.5">
                      <MessageCircle className="w-6 h-6 text-foreground" />
                      <span className="text-sm text-foreground">{post.commentCount}</span>
                    </button>
                    <button 
                      onClick={() => handleShare(post._id)}
                      className="flex items-center gap-1.5"
                    >
                      <Send className="w-6 h-6 text-foreground" />
                      <span className="text-sm text-foreground">{post.shares}</span>
                    </button>
                  </div>
                  <button onClick={() => handleSave(post._id)}>
                    <Bookmark className={cn(
                      "w-6 h-6",
                      currentUser?.savedPosts.includes(post._id) 
                        ? "fill-foreground text-foreground" 
                        : "text-foreground"
                    )} />
                  </button>
                </div>

                {/* Caption */}
                <p className="text-sm text-foreground">
                  <span className="font-semibold">{post.user.username}</span>{" "}
                  {post.caption}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Community;
