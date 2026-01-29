import { useState, useRef, useEffect } from "react";
import { Plus, X, Heart, ChevronLeft, ChevronRight, Eye, Trash2, Send, Pause, Play } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/contexts/UserContext";
import { useStories, useCreateStory, useViewStory, useLikeStory, useDeleteStory, StoryGroup, Story } from "@/hooks/useStories";
import { useUploadFile } from "@/hooks/useUpload";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

const STORY_DURATION = 5000; // 5 seconds per story for images

const Stories = () => {
  const { currentUser } = useCurrentUser();
  const { data: storyGroups = [], isLoading } = useStories(currentUser?._id);
  const createStoryMutation = useCreateStory();
  const viewStoryMutation = useViewStory();
  const likeStoryMutation = useLikeStory();
  const deleteStoryMutation = useDeleteStory();
  const uploadMutation = useUploadFile();
  
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [storyPreview, setStoryPreview] = useState<string | null>(null);
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyCaption, setStoryCaption] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Check if current user has a story
  const userHasStory = storyGroups.some(g => g.user._id === currentUser?._id);
  const userStoryGroup = storyGroups.find(g => g.user._id === currentUser?._id);

  const currentGroup = storyGroups[currentGroupIndex];
  const currentStory = currentGroup?.stories[currentStoryIndex];
  const isOwnStory = currentStory?.user._id === currentUser?._id;
  const isLiked = currentStory?.likes?.includes(currentUser?._id || '');

  // Auto-advance story with progress bar
  useEffect(() => {
    if (!showStoryViewer || isPaused || !currentStory) return;

    // Clear any existing interval
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    // Reset progress
    setProgress(0);

    // For videos, let the video control the timing
    if (currentStory.mediaType === 'video') {
      return;
    }

    // For images, use timer-based progress
    const startTime = Date.now();
    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / STORY_DURATION) * 100, 100);
      setProgress(newProgress);

      if (newProgress >= 100) {
        goToNextStory();
      }
    }, 50);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [showStoryViewer, isPaused, currentStoryIndex, currentGroupIndex, currentStory?.mediaType]);

  // Handle video progress
  const handleVideoTimeUpdate = () => {
    if (videoRef.current && currentStory?.mediaType === 'video') {
      const video = videoRef.current;
      const newProgress = (video.currentTime / video.duration) * 100;
      setProgress(newProgress);
    }
  };

  // Pause/Resume story
  const togglePause = () => {
    setIsPaused(!isPaused);
    if (videoRef.current && currentStory?.mediaType === 'video') {
      if (isPaused) {
        videoRef.current.play();
      } else {
        videoRef.current.pause();
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setStoryFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setStoryPreview(reader.result as string);
      reader.readAsDataURL(file);
      setShowCreateStory(true);
    }
  };

  const handleCreateStory = async () => {
    if (!storyFile || !currentUser) return;
    
    setIsUploading(true);
    try {
      // Upload file
      const uploadResult = await uploadMutation.mutateAsync(storyFile);
      
      // Create story
      await createStoryMutation.mutateAsync({
        userId: currentUser._id,
        mediaUrl: uploadResult.url,
        mediaType: storyFile.type.startsWith('video') ? 'video' : 'image',
        caption: storyCaption,
      });
      
      toast.success("Story posted! 🎉");
      setShowCreateStory(false);
      setStoryPreview(null);
      setStoryFile(null);
      setStoryCaption("");
    } catch (error) {
      toast.error("Failed to post story");
    } finally {
      setIsUploading(false);
    }
  };

  const openStoryViewer = (groupIndex: number) => {
    setCurrentGroupIndex(groupIndex);
    setCurrentStoryIndex(0);
    setProgress(0);
    setIsPaused(false);
    setShowStoryViewer(true);
    
    // Mark first story as viewed
    const group = storyGroups[groupIndex];
    if (group && group.stories[0] && currentUser) {
      viewStoryMutation.mutate({
        storyId: group.stories[0]._id,
        userId: currentUser._id,
      });
    }
  };

  const goToNextStory = () => {
    // Clear progress interval
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    const currentGroup = storyGroups[currentGroupIndex];
    if (!currentGroup) return;
    
    if (currentStoryIndex < currentGroup.stories.length - 1) {
      // Next story in same group
      const nextIndex = currentStoryIndex + 1;
      setCurrentStoryIndex(nextIndex);
      setProgress(0);
      
      // Mark as viewed
      if (currentUser) {
        viewStoryMutation.mutate({
          storyId: currentGroup.stories[nextIndex]._id,
          userId: currentUser._id,
        });
      }
    } else if (currentGroupIndex < storyGroups.length - 1) {
      // Next group
      const nextGroupIndex = currentGroupIndex + 1;
      setCurrentGroupIndex(nextGroupIndex);
      setCurrentStoryIndex(0);
      setProgress(0);
      
      // Mark first story of next group as viewed
      const nextGroup = storyGroups[nextGroupIndex];
      if (nextGroup && currentUser) {
        viewStoryMutation.mutate({
          storyId: nextGroup.stories[0]._id,
          userId: currentUser._id,
        });
      }
    } else {
      // End of all stories
      setShowStoryViewer(false);
    }
  };

  const goToPrevStory = () => {
    // Clear progress interval
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
      setProgress(0);
    } else if (currentGroupIndex > 0) {
      const prevGroupIndex = currentGroupIndex - 1;
      setCurrentGroupIndex(prevGroupIndex);
      setCurrentStoryIndex(storyGroups[prevGroupIndex].stories.length - 1);
      setProgress(0);
    }
  };

  const handleLikeStory = () => {
    const currentGroup = storyGroups[currentGroupIndex];
    const currentStory = currentGroup?.stories[currentStoryIndex];
    if (!currentStory || !currentUser) return;
    
    likeStoryMutation.mutate({
      storyId: currentStory._id,
      userId: currentUser._id,
    });
  };

  const handleDeleteStory = () => {
    const currentGroup = storyGroups[currentGroupIndex];
    const currentStory = currentGroup?.stories[currentStoryIndex];
    if (!currentStory || !currentUser) return;
    
    deleteStoryMutation.mutate(
      { storyId: currentStory._id, userId: currentUser._id },
      {
        onSuccess: () => {
          toast.success("Story deleted");
          if (currentGroup.stories.length === 1) {
            setShowStoryViewer(false);
          } else {
            goToNextStory();
          }
        },
      }
    );
  };

  const closeStoryViewer = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    setShowStoryViewer(false);
    setProgress(0);
    setIsPaused(false);
  };

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = 200;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  return (
    <>
      {/* Stories Bar */}
      <div className="relative px-4 py-3 bg-card/50 border-b border-border">
        {/* Scroll buttons for desktop */}
        <button
          onClick={() => scroll('left')}
          className="hidden lg:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm border border-border items-center justify-center hover:bg-secondary transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => scroll('right')}
          className="hidden lg:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm border border-border items-center justify-center hover:bg-secondary transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div
          ref={scrollContainerRef}
          className="flex gap-4 overflow-x-auto scrollbar-hide pb-1"
        >
          {/* Add Story Button */}
          <div className="flex flex-col items-center gap-1 flex-shrink-0">
            <button
              onClick={() => {
                if (userHasStory && userStoryGroup) {
                  // View own stories
                  const index = storyGroups.findIndex(g => g.user._id === currentUser?._id);
                  if (index !== -1) openStoryViewer(index);
                } else {
                  // Create new story
                  fileInputRef.current?.click();
                }
              }}
              className="relative w-16 h-16 rounded-full overflow-hidden"
            >
              {currentUser?.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt="Your story"
                  className={cn(
                    "w-full h-full object-cover",
                    userHasStory && "ring-2 ring-accent ring-offset-2 ring-offset-background"
                  )}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-accent to-pink-500 flex items-center justify-center">
                  <span className="text-white text-xl font-bold">
                    {currentUser?.displayName?.[0] || '?'}
                  </span>
                </div>
              )}
              {!userHasStory && (
                <div className="absolute bottom-0 right-0 w-5 h-5 bg-accent rounded-full flex items-center justify-center border-2 border-background">
                  <Plus className="w-3 h-3 text-white" />
                </div>
              )}
            </button>
            <span className="text-xs text-muted-foreground truncate w-16 text-center">
              {userHasStory ? 'Your story' : 'Add story'}
            </span>
          </div>

          {/* Other Users' Stories */}
          {storyGroups
            .filter(group => group.user._id !== currentUser?._id)
            .map((group, index) => {
              const actualIndex = storyGroups.findIndex(g => g.user._id === group.user._id);
              return (
                <div key={group.user._id} className="flex flex-col items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => openStoryViewer(actualIndex)}
                    className={cn(
                      "w-16 h-16 rounded-full overflow-hidden ring-2 ring-offset-2 ring-offset-background transition-all",
                      group.hasUnviewed 
                        ? "ring-gradient-to-tr from-accent via-pink-500 to-orange-400" 
                        : "ring-muted-foreground/30"
                    )}
                    style={{
                      background: group.hasUnviewed 
                        ? 'linear-gradient(45deg, hsl(var(--accent)), #ec4899, #f97316)' 
                        : undefined,
                      padding: group.hasUnviewed ? '2px' : undefined,
                    }}
                  >
                    <img
                      src={group.user.avatar}
                      alt={group.user.username}
                      className="w-full h-full object-cover rounded-full"
                    />
                  </button>
                  <span className="text-xs text-muted-foreground truncate w-16 text-center">
                    {group.user.username}
                  </span>
                </div>
              );
            })}

          {/* Loading skeleton */}
          {isLoading && (
            <>
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div className="w-16 h-16 rounded-full bg-secondary animate-pulse" />
                  <div className="w-12 h-3 bg-secondary rounded animate-pulse" />
                </div>
              ))}
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Create Story Modal */}
      <AnimatePresence>
        {showCreateStory && storyPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-[200] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4">
              <button
                onClick={() => {
                  setShowCreateStory(false);
                  setStoryPreview(null);
                  setStoryFile(null);
                  setStoryCaption("");
                }}
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-white" />
              </button>
              <span className="text-white font-semibold">New Story</span>
              <button
                onClick={handleCreateStory}
                disabled={isUploading}
                className="px-4 py-2 bg-accent text-white rounded-full font-medium disabled:opacity-50"
              >
                {isUploading ? 'Posting...' : 'Share'}
              </button>
            </div>

            {/* Preview */}
            <div className="flex-1 flex items-center justify-center p-4">
              {storyFile?.type.startsWith('video') ? (
                <video
                  src={storyPreview}
                  className="max-h-full max-w-full rounded-2xl object-contain"
                  controls
                  autoPlay
                  muted
                />
              ) : (
                <img
                  src={storyPreview}
                  alt="Story preview"
                  className="max-h-full max-w-full rounded-2xl object-contain"
                />
              )}
            </div>

            {/* Caption input */}
            <div className="p-4">
              <input
                type="text"
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
                placeholder="Add a caption..."
                className="w-full px-4 py-3 bg-white/10 rounded-full text-white placeholder:text-white/50 outline-none"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Story Viewer Modal */}
      <AnimatePresence>
        {showStoryViewer && currentStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-[200] flex flex-col"
          >
            {/* Progress bars - animated */}
            <div className="absolute top-0 left-0 right-0 p-2 flex gap-1 z-10">
              {currentGroup?.stories.map((_, index) => (
                <div
                  key={index}
                  className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-white rounded-full"
                    style={{
                      width: index < currentStoryIndex 
                        ? '100%' 
                        : index === currentStoryIndex 
                          ? `${progress}%` 
                          : '0%',
                      transition: index === currentStoryIndex ? 'none' : 'width 0.3s ease'
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Header */}
            <div className="absolute top-4 left-0 right-0 px-4 pt-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <img
                  src={currentStory.user.avatar}
                  alt={currentStory.user.username}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white"
                />
                <div>
                  <p className="text-white font-semibold text-sm">{currentStory.user.username}</p>
                  <p className="text-white/70 text-xs">
                    {formatDistanceToNow(new Date(currentStory.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Pause/Play button */}
                <button
                  onClick={togglePause}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
                >
                  {isPaused ? (
                    <Play className="w-4 h-4 text-white" />
                  ) : (
                    <Pause className="w-4 h-4 text-white" />
                  )}
                </button>
                {isOwnStory && (
                  <>
                    <button className="flex items-center gap-1 px-3 py-1.5 bg-white/10 rounded-full text-white text-sm">
                      <Eye className="w-4 h-4" />
                      {currentStory.viewers?.length || 0}
                    </button>
                    <button
                      onClick={handleDeleteStory}
                      className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4 text-white" />
                    </button>
                  </>
                )}
                <button
                  onClick={closeStoryViewer}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>

            {/* Story Content */}
            <div 
              className="flex-1 flex items-center justify-center relative"
              onMouseDown={() => setIsPaused(true)}
              onMouseUp={() => setIsPaused(false)}
              onTouchStart={() => setIsPaused(true)}
              onTouchEnd={() => setIsPaused(false)}
            >
              {/* Navigation areas */}
              <button
                onClick={goToPrevStory}
                className="absolute left-0 top-0 bottom-0 w-1/3 z-10"
              />
              <button
                onClick={goToNextStory}
                className="absolute right-0 top-0 bottom-0 w-1/3 z-10"
              />

              {currentStory.mediaType === 'video' ? (
                <video
                  ref={videoRef}
                  src={currentStory.mediaUrl}
                  className="max-h-full max-w-full object-contain"
                  autoPlay
                  playsInline
                  onEnded={goToNextStory}
                  onTimeUpdate={handleVideoTimeUpdate}
                />
              ) : (
                <img
                  src={currentStory.mediaUrl}
                  alt="Story"
                  className="max-h-full max-w-full object-contain"
                />
              )}

              {/* Caption */}
              {currentStory.caption && (
                <div className="absolute bottom-20 left-4 right-4 text-center">
                  <p className="text-white text-lg font-medium drop-shadow-lg">
                    {currentStory.caption}
                  </p>
                </div>
              )}
            </div>

            {/* Bottom actions */}
            {!isOwnStory && (
              <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Send message..."
                  className="flex-1 px-4 py-3 bg-white/10 rounded-full text-white placeholder:text-white/50 outline-none"
                />
                <button
                  onClick={handleLikeStory}
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-colors",
                    isLiked ? "bg-red-500" : "bg-white/10"
                  )}
                >
                  <Heart className={cn("w-6 h-6", isLiked ? "fill-white text-white" : "text-white")} />
                </button>
                <button className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                  <Send className="w-6 h-6 text-white" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Stories;
