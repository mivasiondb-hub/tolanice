import { useState, useEffect, useRef, useMemo } from "react";
import { Search as SearchIcon, X, User, MessageSquare, Video, TrendingUp, Clock, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/layout/BottomNav";
import { useCurrentUser } from "@/contexts/UserContext";
import { useUsers, useFollowUser } from "@/hooks/useUsers";
import { usePosts } from "@/hooks/usePosts";
import { toast } from "sonner";

interface SearchResult {
  id: string;
  type: 'user' | 'gossip' | 'vins';
  title: string;
  subtitle?: string;
  avatar?: string;
  thumbnail?: string;
  verified?: boolean;
}

const Search = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { currentUser } = useCurrentUser();
  const navigate = useNavigate();

  // Fetch real data from database
  const { data: users = [], isLoading: isLoadingUsers } = useUsers(debouncedQuery);
  const { data: allPosts = [], isLoading: isLoadingPosts } = usePosts();
  const followMutation = useFollowUser();

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Build suggestions from real data using useMemo to prevent infinite loops
  const suggestions = useMemo(() => {
    if (searchQuery.trim().length < 2) {
      return [];
    }

    const query = searchQuery.toLowerCase();
    const results: SearchResult[] = [];

    // Add real users from database
    users.forEach(user => {
      if (user.username.toLowerCase().includes(query) || user.displayName.toLowerCase().includes(query)) {
        results.push({
          id: user._id,
          type: 'user',
          title: user.displayName,
          subtitle: `@${user.username}`,
          avatar: user.avatar,
          verified: false,
        });
      }
    });

    // Add real posts (gossips and vins) from database
    allPosts.forEach(post => {
      if (post.caption?.toLowerCase().includes(query)) {
        const isVideo = post.type === 'video' || post.mediaType === 'video' || post.mediaUrl?.includes('.mp4') || post.mediaUrl?.includes('.webm');
        
        results.push({
          id: post._id,
          type: isVideo ? 'vins' : 'gossip',
          title: post.caption || 'Untitled',
          subtitle: `by @${post.user.username}`,
          thumbnail: isVideo ? post.mediaUrl : undefined,
        });
      }
    });

    return results;
  }, [users, allPosts, searchQuery]);

  // Update showSuggestions based on suggestions length
  useEffect(() => {
    setShowSuggestions(suggestions.length > 0 && searchQuery.trim().length >= 2);
  }, [suggestions, searchQuery]);

  const handleSearch = (query: string) => {
    if (!query.trim()) return;
    
    // Add to recent searches
    const updated = [query, ...recentSearches.filter(s => s !== query)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  };

  const handleResultClick = (result: SearchResult) => {
    handleSearch(result.title);
    
    // Navigate based on type
    if (result.type === 'user') {
      navigate(`/profile/${result.id}`);
    } else if (result.type === 'gossip') {
      // Open gossip in feed
      toast.success("Opening gossip...");
      navigate('/');
    } else if (result.type === 'vins') {
      // Open in vins
      navigate('/vins');
    }
  };

  const handleNiceUser = (userId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUser) return;
    
    followMutation.mutate(
      { targetUserId: userId, userId: currentUser._id },
      {
        onSuccess: () => {
          toast.success("Nice! 🔥");
        },
      }
    );
  };

  const clearSearch = () => {
    setSearchQuery("");
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  // Load recent searches
  useEffect(() => {
    const recent = localStorage.getItem('recentSearches');
    if (recent) {
      setRecentSearches(JSON.parse(recent));
    }
  }, []);

  return (
    <div className="relative h-full w-full bg-background">
      {/* Animated Background */}
      <motion.div
        className="absolute inset-0 opacity-30"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.3 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-accent/20 via-transparent to-pink-500/20" />
        <motion.div
          className="absolute top-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl"
          animate={{
            x: [0, 100, 0],
            y: [0, 50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        <motion.div
          className="absolute bottom-0 right-0 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl"
          animate={{
            x: [0, -100, 0],
            y: [0, -50, 0],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </motion.div>

      {/* Content */}
      <div className="relative h-full flex flex-col pb-20 lg:pb-0 pt-14 lg:pt-0">
        {/* Header with Search */}
        <motion.div
          className="sticky top-14 lg:top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border"
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", damping: 20 }}
        >
          <div className="p-4 max-w-2xl mx-auto">
            <motion.div
              className="relative"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 15 }}
            >
              <div className="relative">
                <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch(searchQuery)}
                  placeholder="Search users, gossips, vins..."
                  className="w-full pl-12 pr-12 py-4 bg-secondary/50 rounded-2xl text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent transition-all"
                />
                {searchQuery && (
                  <motion.button
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: 180 }}
                    onClick={clearSearch}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-muted-foreground/20 hover:bg-muted-foreground/30 flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4 text-foreground" />
                  </motion.button>
                )}
              </div>

              {/* Searching indicator */}
              {(isLoadingUsers || isLoadingPosts) && searchQuery.trim().length >= 2 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute right-4 top-1/2 -translate-y-1/2"
                >
                  <motion.div
                    className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
                </motion.div>
              )}
            </motion.div>
          </div>
        </motion.div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-2xl mx-auto p-4">
            <AnimatePresence mode="wait">
              {/* Suggestions */}
              {showSuggestions && suggestions.length > 0 ? (
                <motion.div
                  key="suggestions"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-2"
                >
                  {suggestions.map((result, index) => (
                    <motion.div
                      key={result.id}
                      initial={{ opacity: 0, x: -50 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => handleResultClick(result)}
                      className="p-4 bg-card hover:bg-accent/10 rounded-xl border border-border hover:border-accent cursor-pointer transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        {/* Icon/Avatar */}
                        <div className="relative">
                          {result.type === 'user' && result.avatar ? (
                            <img
                              src={result.avatar}
                              alt={result.title}
                              className="w-12 h-12 rounded-full object-cover border-2 border-border group-hover:border-accent transition-colors"
                            />
                          ) : result.type === 'vins' && result.thumbnail ? (
                            <div className="w-12 h-12 rounded-lg overflow-hidden border-2 border-border group-hover:border-accent transition-colors">
                              <img src={result.thumbnail} alt={result.title} className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center border-2 border-border group-hover:border-accent transition-colors">
                              {result.type === 'user' && <User className="w-6 h-6 text-accent" />}
                              {result.type === 'gossip' && <MessageSquare className="w-6 h-6 text-accent" />}
                              {result.type === 'vins' && <Video className="w-6 h-6 text-accent" />}
                            </div>
                          )}
                          {/* Type badge */}
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-background border border-border flex items-center justify-center">
                            {result.type === 'user' && <User className="w-3 h-3 text-foreground" />}
                            {result.type === 'gossip' && <MessageSquare className="w-3 h-3 text-foreground" />}
                            {result.type === 'vins' && <Video className="w-3 h-3 text-foreground" />}
                          </div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground truncate">{result.title}</p>
                            {result.verified && (
                              <svg className="w-4 h-4 text-accent" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                          {result.subtitle && (
                            <p className="text-sm text-muted-foreground truncate">{result.subtitle}</p>
                          )}
                        </div>

                        {/* Action */}
                        <div className="flex items-center gap-2">
                          {result.type === 'user' && result.id !== currentUser?._id && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={(e) => handleNiceUser(result.id, e)}
                              className="px-4 py-1.5 bg-accent hover:bg-accent/90 text-white rounded-full text-sm font-medium transition-colors"
                            >
                              Nice
                            </motion.button>
                          )}
                          <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              ) : searchQuery.trim().length >= 2 ? (
                <motion.div
                  key="no-results"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-12"
                >
                  <SearchIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-foreground font-medium mb-2">No results found</p>
                  <p className="text-sm text-muted-foreground">Try searching for something else</p>
                </motion.div>
              ) : (
                <motion.div
                  key="default"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {/* Recent Searches */}
                  {recentSearches.length > 0 && (
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          Recent
                        </h3>
                        <button
                          onClick={() => {
                            setRecentSearches([]);
                            localStorage.removeItem('recentSearches');
                          }}
                          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Clear all
                        </button>
                      </div>
                      <div className="space-y-2">
                        {recentSearches.map((search, index) => (
                          <motion.button
                            key={index}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            onClick={() => setSearchQuery(search)}
                            className="w-full flex items-center gap-3 p-3 bg-secondary/50 hover:bg-secondary rounded-lg transition-colors text-left"
                          >
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <span className="text-foreground">{search}</span>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trending */}
                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      Trending
                    </h3>
                    <div className="space-y-2">
                      {['#GossipOfTheDay', '#TechTalks', '#DanceChallenge', '#FoodieLife'].map((trend, index) => (
                        <motion.button
                          key={trend}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 + index * 0.05 }}
                          onClick={() => setSearchQuery(trend)}
                          className="w-full flex items-center justify-between p-3 bg-gradient-to-r from-accent/10 to-pink-500/10 hover:from-accent/20 hover:to-pink-500/20 rounded-lg transition-all group"
                        >
                          <span className="text-foreground font-medium">{trend}</span>
                          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-accent transition-colors" />
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Search;
