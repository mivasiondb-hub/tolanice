import { Grid3X3, Image, Film, Bookmark, Settings, LogOut, X, User, Bell, Lock, Moon, Sun, HelpCircle, Shield, ChevronRight, Globe, Palette, Camera, Check, Eye, EyeOff, ChevronLeft, MessageCircle, Mail, FileText, Heart, Send, ZoomIn, ZoomOut, Minus, Plus, ArrowLeft, Flag } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import BottomNav from "@/components/layout/BottomNav";
import { useCurrentUser } from "@/contexts/UserContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useLanguage, LanguageCode } from "@/contexts/LanguageContext";
import { usePosts } from "@/hooks/usePosts";
import { useFollowers, useFollowing, useUpdateUser, useUser, useFollowUser } from "@/hooks/useUsers";
import { useUploadFile } from "@/hooks/useUpload";
import { getDefaultAvatar, getAvatarUrl } from "@/lib/avatarUtils";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useHighlightFromUrl } from "@/hooks/useNotifications";

type SettingsView = 'main' | 'editProfile' | 'password' | 'language' | 'help' | 'about' | 'faq' | 'contact' | 'guidelines' | 'privacy';

const languages = [
  { code: 'en' as LanguageCode, name: 'English (US)', flag: '🇺🇸' },
  { code: 'es' as LanguageCode, name: 'Español', flag: '🇪🇸' },
  { code: 'fr' as LanguageCode, name: 'Français', flag: '🇫🇷' },
  { code: 'de' as LanguageCode, name: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt' as LanguageCode, name: 'Português', flag: '🇧🇷' },
  { code: 'zh' as LanguageCode, name: '中文', flag: '🇨🇳' },
  { code: 'ja' as LanguageCode, name: '日本語', flag: '🇯🇵' },
  { code: 'ko' as LanguageCode, name: '한국어', flag: '🇰🇷' },
  { code: 'ar' as LanguageCode, name: 'العربية', flag: '🇸🇦' },
  { code: 'hi' as LanguageCode, name: 'हिन्दी', flag: '🇮🇳' },
];

const Profile = () => {
  const { userId } = useParams<{ userId: string }>();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<"grid" | "posts" | "vins" | "saved">("grid");
  const [showSettings, setShowSettings] = useState(false);
  const [settingsView, setSettingsView] = useState<SettingsView>('main');
  const { theme, toggleTheme } = useTheme();
  const darkMode = theme === 'dark';
  const { language, setLanguage, t } = useLanguage();
  const [notifications, setNotifications] = useState(true);
  const [privateAccount, setPrivateAccount] = useState(false);
  
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null);
  const [editCoverPreview, setEditCoverPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [removeCover, setRemoveCover] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showProfilePicture, setShowProfilePicture] = useState(false);
  const [profilePicZoom, setProfilePicZoom] = useState(1);
  const [profilePicLiked, setProfilePicLiked] = useState(false);
  const [profilePicLikes, setProfilePicLikes] = useState(0);
  const [profilePicComments, setProfilePicComments] = useState<Array<{id: string; username: string; avatar: string; text: string; createdAt: string}>>([]);
  const [profilePicCommentText, setProfilePicCommentText] = useState('');
  const [isNiced, setIsNiced] = useState(false);
  
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  
  const { currentUser, setCurrentUser } = useCurrentUser();
  const navigate = useNavigate();
  const updateUserMutation = useUpdateUser();
  const uploadMutation = useUploadFile();
  const followMutation = useFollowUser();
  
  // Enhanced highlighting from notifications
  const { highlightType, clearHighlightParams } = useHighlightFromUrl();
  const fromNotification = searchParams.get('from') === 'notification';

  // Determine if viewing own profile or another user's profile
  const isOwnProfile = !userId || userId === currentUser?._id;
  
  // Fetch the profile user data if viewing another user
  const { data: profileUserData, isLoading: isLoadingUser } = useUser(userId || '');
  
  // Use the appropriate user data
  const profileUser = isOwnProfile ? currentUser : profileUserData;

  const { data: allPosts = [] } = usePosts(undefined, profileUser?._id);
  const { data: followers = [] } = useFollowers(profileUser?._id || '');
  const { data: following = [] } = useFollowing(profileUser?._id || '');

  // Check if current user is following this profile
  useEffect(() => {
    if (!isOwnProfile && currentUser && profileUser) {
      setIsNiced(currentUser.following?.includes(profileUser._id) || false);
    }
  }, [isOwnProfile, currentUser, profileUser]);

  // Handle profile highlight from follow notification
  useEffect(() => {
    if (highlightType === 'profile' && fromNotification && profileUser && !isLoadingUser) {
      const timer = setTimeout(() => {
        const profileHeader = document.getElementById('profile-header');
        if (profileHeader) {
          profileHeader.classList.add('profile-highlight');
          setTimeout(() => {
            profileHeader.classList.remove('profile-highlight');
            clearHighlightParams();
          }, 3000);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [highlightType, fromNotification, profileUser, isLoadingUser, clearHighlightParams]);

  const realPosts = allPosts.filter(post => post._id && post.user?._id);
  
  // Filter Vins (video posts)
  const vinsPosts = realPosts.filter(post => 
    post.mediaType === 'video' || 
    post.type === 'video' || 
    post.mediaUrl?.includes('.mp4') || 
    post.mediaUrl?.includes('.webm')
  );
  
  // Filter image posts
  const imagePosts = realPosts.filter(post => 
    post.type === 'image' || 
    (post.mediaType !== 'video' && !post.mediaUrl?.includes('.mp4') && !post.mediaUrl?.includes('.webm'))
  );
  
  // Filter saved posts (only for own profile)
  const savedPosts = allPosts.filter(post => 
    currentUser?.savedPosts?.includes(post._id)
  );
  
  const displayPosts = activeTab === 'vins' 
    ? vinsPosts
    : activeTab === 'posts'
    ? imagePosts
    : activeTab === 'saved'
    ? savedPosts
    : realPosts;

  const handleNice = () => {
    if (!currentUser || !profileUser || isOwnProfile) return;
    
    followMutation.mutate(
      { targetUserId: profileUser._id, userId: currentUser._id },
      {
        onSuccess: (data) => {
          setIsNiced(data.following);
          if (data.following) {
            toast.success("Niced! ✨");
            
            // Create notification for the followed user
            const targetUserNotifs = localStorage.getItem(`notifications_${profileUser._id}`);
            const existingNotifs = targetUserNotifs ? JSON.parse(targetUserNotifs) : [];
            
            const newNotif = {
              id: `follow_${currentUser._id}_${Date.now()}`,
              type: 'follow',
              user: {
                name: currentUser.displayName,
                username: currentUser.username,
                avatar: currentUser.avatar
              },
              message: 'started following you',
              time: new Date().toISOString(),
              read: false,
              recipientId: currentUser._id
            };
            
            const updatedNotifs = [newNotif, ...existingNotifs].slice(0, 50);
            localStorage.setItem(`notifications_${profileUser._id}`, JSON.stringify(updatedNotifs));
          }
        }
      }
    );
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
    navigate('/signin');
  };

  const openEditProfile = () => {
    if (currentUser) {
      setEditDisplayName(currentUser.displayName);
      setEditBio(currentUser.bio || '');
      setEditAvatarPreview(null);
      setEditCoverPreview(null);
      setAvatarFile(null);
      setCoverFile(null);
      setRemoveAvatar(false);
      setRemoveCover(false);
    }
    setSettingsView('editProfile');
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setRemoveAvatar(false); // Reset remove flag when new image is selected
      const reader = new FileReader();
      reader.onloadend = () => setEditAvatarPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setRemoveCover(false); // Reset remove flag when new image is selected
      const reader = new FileReader();
      reader.onloadend = () => setEditCoverPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!currentUser) return;
    setIsSaving(true);
    try {
      let avatarUrl = currentUser.avatar;
      let coverUrl = currentUser.coverImage;
      
      // Handle avatar
      if (removeAvatar) {
        avatarUrl = getDefaultAvatar(currentUser.username); // Use default avatar instead of empty
      } else if (avatarFile) {
        const result = await uploadMutation.mutateAsync(avatarFile);
        avatarUrl = result.url;
      }
      
      // Handle cover
      if (removeCover) {
        coverUrl = ''; // Set to empty to remove
      } else if (coverFile) {
        const result = await uploadMutation.mutateAsync(coverFile);
        coverUrl = result.url;
      }
      
      await updateUserMutation.mutateAsync({
        userId: currentUser._id,
        data: { displayName: editDisplayName, bio: editBio, avatar: avatarUrl, coverImage: coverUrl }
      });
      setCurrentUser({ ...currentUser, displayName: editDisplayName, bio: editBio, avatar: avatarUrl, coverImage: coverUrl });
      toast.success('Profile updated! ✨');
      setSettingsView('main');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    toast.success('Password changed! 🔐');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSettingsView('main');
  };

  const handleLanguageChange = (code: LanguageCode) => {
    setLanguage(code);
    const lang = languages.find(l => l.code === code);
    toast.success(`${t('settings.language')}: ${lang?.name} ${lang?.flag}`);
    setSettingsView('main');
  };

  const closeSettings = () => {
    setShowSettings(false);
    setTimeout(() => setSettingsView('main'), 300);
  };

  if (!currentUser || (!isOwnProfile && isLoadingUser)) {
    return (
      <div className="relative h-full w-full bg-background flex items-center justify-center">
        <div className="text-foreground">Loading...</div>
        <BottomNav />
      </div>
    );
  }

  if (!isOwnProfile && !profileUser) {
    return (
      <div className="relative h-full w-full bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-foreground text-lg">User not found</p>
          <button onClick={() => navigate(-1)} className="mt-4 text-accent hover:underline">Go back</button>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-background overflow-hidden">
      {/* Header buttons - different for own profile vs other user */}
      <div className="absolute top-2 right-4 lg:right-6 z-20 flex gap-2">
        {isOwnProfile ? (
          <>
            <button onClick={handleSignOut} className="w-9 h-9 lg:w-10 lg:h-10 rounded-full glass flex items-center justify-center hover:bg-destructive/20 transition-colors">
              <LogOut className="w-5 h-5 text-foreground" />
            </button>
            <button onClick={() => setShowSettings(true)} className="w-9 h-9 lg:w-10 lg:h-10 rounded-full glass flex items-center justify-center hover:bg-secondary/80 transition-colors">
              <Settings className="w-5 h-5 text-foreground" />
            </button>
          </>
        ) : null}
      </div>
      
      {/* Back button for viewing other profiles */}
      {!isOwnProfile && (
        <button 
          onClick={() => navigate(-1)} 
          className="absolute top-2 left-4 lg:left-6 z-20 w-9 h-9 lg:w-10 lg:h-10 rounded-full glass flex items-center justify-center hover:bg-secondary/80 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
      )}      <AnimatePresence>
        {showSettings && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 z-50 flex items-end lg:items-center justify-center" onClick={closeSettings}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="w-full lg:w-[480px] max-h-[85vh] bg-background rounded-t-3xl lg:rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between p-4 border-b border-border">
                {settingsView !== 'main' ? (
                  <button onClick={() => setSettingsView(['faq', 'contact', 'guidelines', 'privacy'].includes(settingsView) ? 'help' : 'main')} className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center hover:bg-secondary transition-colors">
                    <ChevronLeft className="w-5 h-5 text-foreground" />
                  </button>
                ) : <div className="w-8" />}
                <h2 className="text-xl font-bold text-foreground">
                  {settingsView === 'main' && t('settings.title')}
                  {settingsView === 'editProfile' && t('profile.editProfile')}
                  {settingsView === 'password' && 'Password & Security'}
                  {settingsView === 'language' && t('settings.language')}
                  {settingsView === 'help' && t('settings.helpCenter')}
                  {settingsView === 'about' && t('settings.about')}
                  {settingsView === 'faq' && 'FAQ'}
                  {settingsView === 'contact' && 'Contact Support'}
                  {settingsView === 'guidelines' && 'Community Guidelines'}
                  {settingsView === 'privacy' && 'Privacy Policy'}
                </h2>
                <button onClick={closeSettings} className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center hover:bg-secondary transition-colors">
                  <X className="w-5 h-5 text-foreground" />
                </button>
              </div>

              <div className="overflow-y-auto max-h-[calc(85vh-60px)]">
                <AnimatePresence mode="wait">
                  {settingsView === 'main' && (
                    <motion.div key="main" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="p-4 space-y-6">
                      <div>
                        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Account</h3>
                        <div className="space-y-1">
                          <button onClick={openEditProfile} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center"><User className="w-5 h-5 text-accent" /></div>
                              <div className="text-left"><p className="font-medium text-foreground">Edit Profile</p><p className="text-xs text-muted-foreground">Update your info and avatar</p></div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          </button>
                          <button onClick={() => setSettingsView('password')} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center"><Lock className="w-5 h-5 text-blue-500" /></div>
                              <div className="text-left"><p className="font-medium text-foreground">Password & Security</p><p className="text-xs text-muted-foreground">Manage your password</p></div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          </button>
                          <div className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center"><Shield className="w-5 h-5 text-purple-500" /></div>
                              <div className="text-left"><p className="font-medium text-foreground">Private Account</p><p className="text-xs text-muted-foreground">Only nicers can see your posts</p></div>
                            </div>
                            <button onClick={() => { setPrivateAccount(!privateAccount); toast.success(privateAccount ? "Account is now public" : "Account is now private"); }} className={cn("w-12 h-7 rounded-full transition-colors relative", privateAccount ? "bg-accent" : "bg-secondary")}>
                              <motion.div className="w-5 h-5 bg-white rounded-full absolute top-1" animate={{ left: privateAccount ? 26 : 4 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Preferences</h3>
                        <div className="space-y-1">
                          <div className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center"><Bell className="w-5 h-5 text-yellow-500" /></div>
                              <div className="text-left"><p className="font-medium text-foreground">Notifications</p><p className="text-xs text-muted-foreground">Push and email alerts</p></div>
                            </div>
                            <button onClick={() => { setNotifications(!notifications); toast.success(notifications ? "Notifications disabled" : "Notifications enabled"); }} className={cn("w-12 h-7 rounded-full transition-colors relative", notifications ? "bg-accent" : "bg-secondary")}>
                              <motion.div className="w-5 h-5 bg-white rounded-full absolute top-1" animate={{ left: notifications ? 26 : 4 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
                            </button>
                          </div>
                          <div className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">{darkMode ? <Moon className="w-5 h-5 text-indigo-500" /> : <Sun className="w-5 h-5 text-indigo-500" />}</div>
                              <div className="text-left"><p className="font-medium text-foreground">Dark Mode</p><p className="text-xs text-muted-foreground">Toggle dark/light theme</p></div>
                            </div>
                            <button onClick={() => { toggleTheme(); toast.success(darkMode ? "Light mode enabled" : "Dark mode enabled"); }} className={cn("w-12 h-7 rounded-full transition-colors relative", darkMode ? "bg-accent" : "bg-secondary")}>
                              <motion.div className="w-5 h-5 bg-white rounded-full absolute top-1" animate={{ left: darkMode ? 26 : 4 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
                            </button>
                          </div>
                          <button onClick={() => setSettingsView('language')} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center"><Globe className="w-5 h-5 text-green-500" /></div>
                              <div className="text-left"><p className="font-medium text-foreground">{t('settings.language')}</p><p className="text-xs text-muted-foreground">{languages.find(l => l.code === language)?.name}</p></div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          </button>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Support</h3>
                        <div className="space-y-1">
                          <button 
                            onClick={() => {
                              closeSettings();
                              navigate('/reports');
                            }} 
                            className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                                <Flag className="w-5 h-5 text-red-500" />
                              </div>
                              <div className="text-left">
                                <p className="font-medium text-foreground">Report Center</p>
                                <p className="text-xs text-muted-foreground">View your submitted reports</p>
                              </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          </button>
                          <button onClick={() => setSettingsView('help')} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center"><HelpCircle className="w-5 h-5 text-cyan-500" /></div>
                              <div className="text-left"><p className="font-medium text-foreground">Help Center</p><p className="text-xs text-muted-foreground">Get help and support</p></div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          </button>
                          <button onClick={() => setSettingsView('about')} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-pink-500/20 flex items-center justify-center"><Palette className="w-5 h-5 text-pink-500" /></div>
                              <div className="text-left"><p className="font-medium text-foreground">About Tolanice</p><p className="text-xs text-muted-foreground">Version 1.0.0</p></div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-muted-foreground" />
                          </button>
                        </div>
                      </div>
                      <button onClick={() => { closeSettings(); handleSignOut(); }} className="w-full py-3 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-xl font-medium transition-colors flex items-center justify-center gap-2">
                        <LogOut className="w-5 h-5" />Sign Out
                      </button>
                      <p className="text-center text-xs text-muted-foreground pb-4">From All Things Web Technology Inc.</p>
                    </motion.div>
                  )}

                  {settingsView === 'editProfile' && (
                    <motion.div key="editProfile" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-6">
                      {/* Cover Photo Section */}
                      <div className="relative">
                        <div className="h-32 rounded-xl overflow-hidden bg-secondary">
                          {!removeCover && (editCoverPreview || currentUser?.coverImage) ? (
                            <img src={editCoverPreview || currentUser?.coverImage} alt="Cover" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                              <div className="text-center">
                                <Camera className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-xs">No cover photo</p>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="absolute bottom-2 right-2 flex gap-2">
                          <button onClick={() => coverInputRef.current?.click()} className="w-8 h-8 bg-black/60 rounded-full flex items-center justify-center hover:bg-black/80 transition-colors">
                            <Camera className="w-4 h-4 text-white" />
                          </button>
                          {!removeCover && (editCoverPreview || currentUser?.coverImage) && (
                            <button 
                              onClick={() => {
                                setEditCoverPreview(null);
                                setCoverFile(null);
                                setRemoveCover(true);
                                toast.success('Cover photo will be removed');
                              }} 
                              className="w-8 h-8 bg-red-500/80 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                              title="Remove cover photo"
                            >
                              <X className="w-4 h-4 text-white" />
                            </button>
                          )}
                        </div>
                        <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverSelect} className="hidden" />
                      </div>
                      
                      {/* Profile Picture Section */}
                      <div className="flex justify-center -mt-12">
                        <div className="relative">
                          {!removeAvatar && (editAvatarPreview || currentUser?.avatar) ? (
                            <img src={editAvatarPreview || currentUser?.avatar} alt="Avatar" className="w-24 h-24 rounded-full object-cover border-4 border-background" />
                          ) : (
                            <div className="w-24 h-24 rounded-full border-4 border-background overflow-hidden bg-gradient-to-br from-orange-400 via-red-400 to-pink-500 flex items-center justify-center">
                              <img 
                                src="https://api.dicebear.com/7.x/avataaars/svg?seed=default&backgroundColor=transparent" 
                                alt="Default Avatar" 
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <button onClick={() => avatarInputRef.current?.click()} className="absolute bottom-0 right-0 w-8 h-8 bg-accent rounded-full flex items-center justify-center hover:bg-accent/90 transition-colors z-10">
                            <Camera className="w-4 h-4 text-white" />
                          </button>
                          {!removeAvatar && (editAvatarPreview || currentUser?.avatar) && (
                            <button 
                              onClick={() => {
                                setEditAvatarPreview(null);
                                setAvatarFile(null);
                                setRemoveAvatar(true);
                                toast.success('Profile picture will be removed');
                              }} 
                              className="absolute top-0 left-0 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors z-10"
                              title="Remove profile picture"
                            >
                              <X className="w-3 h-3 text-white" />
                            </button>
                          )}
                          <input ref={avatarInputRef} type="file" accept="image/*" onChange={handleAvatarSelect} className="hidden" />
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground mb-1 block">Display Name</label>
                          <input type="text" value={editDisplayName} onChange={(e) => setEditDisplayName(e.target.value)} className="w-full px-4 py-3 bg-secondary/50 rounded-xl text-foreground outline-none focus:ring-2 focus:ring-accent transition-all" placeholder="Your display name" />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground mb-1 block">Username</label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
                            <input type="text" value={currentUser?.username} className="w-full pl-8 pr-4 py-3 bg-secondary/50 rounded-xl text-foreground/50 outline-none" disabled />
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">Username cannot be changed</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground mb-1 block">Bio</label>
                          <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} className="w-full px-4 py-3 bg-secondary/50 rounded-xl text-foreground outline-none focus:ring-2 focus:ring-accent transition-all resize-none" placeholder="Tell us about yourself..." rows={3} maxLength={150} />
                          <p className="text-xs text-muted-foreground mt-1">{editBio.length}/150</p>
                        </div>
                      </div>
                      <button onClick={handleSaveProfile} disabled={isSaving} className="w-full py-3 bg-accent hover:bg-accent/90 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                        {isSaving ? 'Saving...' : <><Check className="w-5 h-5" />Save Changes</>}
                      </button>
                    </motion.div>
                  )}

                  {settingsView === 'password' && (
                    <motion.div key="password" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-6">
                      <div className="text-center py-4">
                        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-3"><Lock className="w-8 h-8 text-blue-500" /></div>
                        <p className="text-sm text-muted-foreground">Change your password to keep your account secure</p>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground mb-1 block">Current Password</label>
                          <div className="relative">
                            <input type={showCurrentPassword ? "text" : "password"} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full px-4 py-3 pr-12 bg-secondary/50 rounded-xl text-foreground outline-none focus:ring-2 focus:ring-accent transition-all" placeholder="Enter current password" />
                            <button onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                              {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground mb-1 block">New Password</label>
                          <div className="relative">
                            <input type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-4 py-3 pr-12 bg-secondary/50 rounded-xl text-foreground outline-none focus:ring-2 focus:ring-accent transition-all" placeholder="Enter new password" />
                            <button onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                              {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground mb-1 block">Confirm New Password</label>
                          <div className="relative">
                            <input type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-4 py-3 pr-12 bg-secondary/50 rounded-xl text-foreground outline-none focus:ring-2 focus:ring-accent transition-all" placeholder="Confirm new password" />
                            <button onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                              {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                      <button onClick={handleChangePassword} className="w-full py-3 bg-accent hover:bg-accent/90 text-white rounded-xl font-medium transition-colors">Change Password</button>
                    </motion.div>
                  )}

                  {settingsView === 'language' && (
                    <motion.div key="language" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4">
                      <div className="space-y-1">
                        {languages.map((lang) => (
                          <button key={lang.code} onClick={() => handleLanguageChange(lang.code)} className={cn("w-full flex items-center justify-between p-3 rounded-xl transition-colors", language === lang.code ? "bg-accent/20" : "hover:bg-secondary/50")}>
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{lang.flag}</span>
                              <span className="font-medium text-foreground">{lang.name}</span>
                            </div>
                            {language === lang.code && <Check className="w-5 h-5 text-accent" />}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {settingsView === 'help' && (
                    <motion.div key="help" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-4">
                      <div className="text-center py-4">
                        <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-3"><HelpCircle className="w-8 h-8 text-cyan-500" /></div>
                        <p className="text-sm text-muted-foreground">How can we help you today?</p>
                      </div>
                      <div className="space-y-2">
                        <button onClick={() => setSettingsView('faq')} className="w-full flex items-center justify-between p-4 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <MessageCircle className="w-5 h-5 text-accent" />
                            <div className="text-left"><p className="font-medium text-foreground">FAQ</p><p className="text-xs text-muted-foreground">Frequently asked questions</p></div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </button>
                        <button onClick={() => setSettingsView('contact')} className="w-full flex items-center justify-between p-4 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <Mail className="w-5 h-5 text-accent" />
                            <div className="text-left"><p className="font-medium text-foreground">Contact Support</p><p className="text-xs text-muted-foreground">Get in touch with our team</p></div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </button>
                        <button onClick={() => setSettingsView('guidelines')} className="w-full flex items-center justify-between p-4 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-accent" />
                            <div className="text-left"><p className="font-medium text-foreground">Community Guidelines</p><p className="text-xs text-muted-foreground">Rules and policies</p></div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </button>
                        <button onClick={() => setSettingsView('privacy')} className="w-full flex items-center justify-between p-4 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <Shield className="w-5 h-5 text-accent" />
                            <div className="text-left"><p className="font-medium text-foreground">Privacy Policy</p><p className="text-xs text-muted-foreground">How we handle your data</p></div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {settingsView === 'about' && (
                    <motion.div key="about" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-4 pb-8">
                      <div className="text-center py-4">
                        <img src="/tolanice_logo_dark.png" alt="Tolanice" className="w-20 h-20 mx-auto mb-3" />
                        <h3 className="text-xl font-bold text-foreground">Tolanice</h3>
                        <p className="text-muted-foreground text-sm">Version 1.0.0</p>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl"><span className="text-muted-foreground text-sm">Build</span><span className="font-medium text-foreground text-sm">2024.12.21</span></div>
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl"><span className="text-muted-foreground text-sm">Platform</span><span className="font-medium text-foreground text-sm">Web</span></div>
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl"><span className="text-muted-foreground text-sm">Developer</span><span className="font-medium text-foreground text-sm">All Things Web Tech</span></div>
                      </div>

                      <div className="bg-gradient-to-br from-accent/10 to-pink-500/10 rounded-xl p-4 border border-accent/20">
                        <h4 className="font-bold text-foreground mb-2 flex items-center gap-2">
                          <Globe className="w-4 h-4 text-accent" />
                          About All Things Web Technology Inc.
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Founded on July 5th, 2019, by Mr. Highness HC (Highness Chinedu) with a vision to bridge cutting-edge technology and everyday human needs. Headquartered in Ontario, Canada, with offices in Sydney, Australia, and branches across Africa.
                        </p>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm">Our Mission</h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          To democratize advanced technology, making powerful tools accessible to everyone, everywhere. We believe innovation shouldn't be locked behind corporate paywalls.
                        </p>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm">Core Values</h4>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-background/50 rounded-lg p-2 text-center">
                            <span className="text-lg">💡</span>
                            <p className="text-xs font-medium text-foreground">Innovation</p>
                          </div>
                          <div className="bg-background/50 rounded-lg p-2 text-center">
                            <span className="text-lg">⭐</span>
                            <p className="text-xs font-medium text-foreground">Quality</p>
                          </div>
                          <div className="bg-background/50 rounded-lg p-2 text-center">
                            <span className="text-lg">🤝</span>
                            <p className="text-xs font-medium text-foreground">Community</p>
                          </div>
                          <div className="bg-background/50 rounded-lg p-2 text-center">
                            <span className="text-lg">❤️</span>
                            <p className="text-xs font-medium text-foreground">Human-Centered</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm">Our Product Ecosystem</h4>
                        <div className="space-y-2 text-xs text-muted-foreground">
                          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-accent"></span>Mivasion - Creative Media Studio</div>
                          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500"></span>WorldNicer & ChatNicer - Social Ecosystem</div>
                          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-500"></span>ChatNicer Music Store - Music Platform</div>
                          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-purple-500"></span>Nicer AI Plus - AI Assistant</div>
                          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-500"></span>CodeNice - AI Coding Environment</div>
                          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-pink-500"></span>Nicer Doctor - Health & Wellness</div>
                          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cyan-500"></span>And many more...</div>
                        </div>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm">Leadership Team</h4>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between"><span className="text-muted-foreground">Founder & CEO</span><span className="text-foreground font-medium">Mr. Highness HC</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">Manager</span><span className="text-foreground font-medium">Mr. Justice Friday</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">CFO</span><span className="text-foreground font-medium">Mrs. Kiowa George Assing</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">Project Manager</span><span className="text-foreground font-medium">Divine Amadi</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">Marketer</span><span className="text-foreground font-medium">Kennedy Eriekpare</span></div>
                        </div>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm">Global Presence</h4>
                        <div className="flex justify-around text-center">
                          <div><span className="text-2xl">🇨🇦</span><p className="text-xs text-muted-foreground mt-1">Canada HQ</p></div>
                          <div><span className="text-2xl">🇦🇺</span><p className="text-xs text-muted-foreground mt-1">Australia</p></div>
                          <div><span className="text-2xl">🌍</span><p className="text-xs text-muted-foreground mt-1">Africa</p></div>
                        </div>
                      </div>

                      <div className="text-center space-y-2 pt-2">
                        <p className="text-sm text-muted-foreground">Made with ❤️ by All Things Web Technology Inc.</p>
                        <p className="text-xs text-muted-foreground">© 2024 Tolanice. All rights reserved.</p>
                        <a href="https://allthingswebtechnology.com" target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline">allthingswebtechnology.com</a>
                      </div>

                      <div className="flex gap-2">
                        <button onClick={() => toast.success("Opening Terms of Service...")} className="flex-1 py-2 bg-secondary/50 hover:bg-secondary rounded-lg text-sm text-foreground transition-colors">Terms of Service</button>
                        <button onClick={() => setSettingsView('privacy')} className="flex-1 py-2 bg-secondary/50 hover:bg-secondary rounded-lg text-sm text-foreground transition-colors">Privacy Policy</button>
                      </div>
                    </motion.div>
                  )}

                  {settingsView === 'faq' && (
                    <motion.div key="faq" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-4">
                      <div className="text-center py-4">
                        <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-3"><MessageCircle className="w-8 h-8 text-accent" /></div>
                        <p className="text-sm text-muted-foreground">Find answers to common questions</p>
                      </div>
                      <div className="space-y-3">
                        <details className="group bg-secondary/30 rounded-xl overflow-hidden">
                          <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-secondary/50 transition-colors">
                            <span className="font-medium text-foreground">What is Tolanice?</span>
                            <ChevronRight className="w-5 h-5 text-muted-foreground group-open:rotate-90 transition-transform" />
                          </summary>
                          <div className="px-4 pb-4 text-sm text-muted-foreground">
                            Tolanice is a social media platform designed to help you connect with friends, share moments, and discover new content. Express yourself through posts, stories, and Vins (short videos).
                          </div>
                        </details>
                        <details className="group bg-secondary/30 rounded-xl overflow-hidden">
                          <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-secondary/50 transition-colors">
                            <span className="font-medium text-foreground">How do I create a post?</span>
                            <ChevronRight className="w-5 h-5 text-muted-foreground group-open:rotate-90 transition-transform" />
                          </summary>
                          <div className="px-4 pb-4 text-sm text-muted-foreground">
                            Tap the + button in the navigation bar to create a new post. You can upload photos or videos, add captions, and share with your followers.
                          </div>
                        </details>
                        <details className="group bg-secondary/30 rounded-xl overflow-hidden">
                          <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-secondary/50 transition-colors">
                            <span className="font-medium text-foreground">What are Nicers?</span>
                            <ChevronRight className="w-5 h-5 text-muted-foreground group-open:rotate-90 transition-transform" />
                          </summary>
                          <div className="px-4 pb-4 text-sm text-muted-foreground">
                            Nicers are your followers on Tolanice. When someone "Nices" you, they become your follower and can see your posts in their feed.
                          </div>
                        </details>
                        <details className="group bg-secondary/30 rounded-xl overflow-hidden">
                          <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-secondary/50 transition-colors">
                            <span className="font-medium text-foreground">How do I make my account private?</span>
                            <ChevronRight className="w-5 h-5 text-muted-foreground group-open:rotate-90 transition-transform" />
                          </summary>
                          <div className="px-4 pb-4 text-sm text-muted-foreground">
                            Go to Settings → Account → Private Account and toggle it on. Only your approved Nicers will be able to see your posts.
                          </div>
                        </details>
                        <details className="group bg-secondary/30 rounded-xl overflow-hidden">
                          <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-secondary/50 transition-colors">
                            <span className="font-medium text-foreground">What are Vins?</span>
                            <ChevronRight className="w-5 h-5 text-muted-foreground group-open:rotate-90 transition-transform" />
                          </summary>
                          <div className="px-4 pb-4 text-sm text-muted-foreground">
                            Vins are short-form videos on Tolanice. Create and share engaging video content with your followers and discover trending videos from the community.
                          </div>
                        </details>
                      </div>
                    </motion.div>
                  )}

                  {settingsView === 'contact' && (
                    <motion.div key="contact" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-4 pb-8">
                      <div className="text-center py-3">
                        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-3"><Mail className="w-8 h-8 text-blue-500" /></div>
                        <h3 className="font-bold text-foreground">Get in Touch</h3>
                        <p className="text-xs text-muted-foreground">Have questions, feedback, or need assistance? We'd love to hear from you.</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-gradient-to-br from-accent/20 to-accent/5 rounded-xl p-3 text-center border border-accent/20">
                          <MessageCircle className="w-6 h-6 text-accent mx-auto mb-2" />
                          <p className="font-medium text-foreground text-sm">Live Chat</p>
                          <p className="text-xs text-muted-foreground mb-2">Chat with our support team in real-time</p>
                          <button onClick={() => toast.success("Starting live chat...")} className="text-xs bg-accent text-white px-3 py-1.5 rounded-full hover:bg-accent/90 transition-colors">Start Chat</button>
                        </div>
                        <div className="bg-gradient-to-br from-blue-500/20 to-blue-500/5 rounded-xl p-3 text-center border border-blue-500/20">
                          <Mail className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                          <p className="font-medium text-foreground text-sm">Email Support</p>
                          <p className="text-xs text-muted-foreground mb-2">Get help via email within 24 hours</p>
                          <span className="text-xs text-blue-500">See below</span>
                        </div>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm flex items-center gap-2">
                          <Mail className="w-4 h-4 text-accent" />Email Addresses
                        </h4>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="w-2 h-2 rounded-full bg-accent"></span>
                            <span className="text-foreground">support@allthingswebtechnology.com</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm flex items-center gap-2">
                          <Globe className="w-4 h-4 text-green-500" />Office Locations
                        </h4>
                        <div className="space-y-3">
                          <div className="flex items-start gap-3">
                            <span className="text-lg">🇨🇦</span>
                            <div>
                              <p className="font-medium text-foreground text-sm">Head Office</p>
                              <p className="text-xs text-muted-foreground">Queenston, Ontario, Canada</p>
                              <p className="text-xs text-muted-foreground">All Things Web Technology Inc.</p>
                            </div>
                          </div>
                          <div className="flex items-start gap-3">
                            <span className="text-lg">🇦🇺</span>
                            <div>
                              <p className="font-medium text-foreground text-sm">Australia Office</p>
                              <p className="text-xs text-muted-foreground">Sydney, Australia</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm flex items-center gap-2">
                          📞 Phone Numbers
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Main</span>
                            <span className="text-foreground">+1 (613) 416-2953</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Support</span>
                            <span className="text-foreground">+1 (289) 278-1839</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">US Line</span>
                            <span className="text-foreground">+1 (917) 947-0126</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-secondary/30 rounded-xl p-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm flex items-center gap-2">
                          🕐 Business Hours
                        </h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Mon - Fri</span>
                            <span className="text-foreground">9AM - 6PM EST</span>
                          </div>
                          <p className="text-xs text-accent mt-2">Weekend support available for Pro users</p>
                        </div>
                      </div>

                      <div className="border-t border-border pt-4">
                        <h4 className="font-semibold text-foreground mb-3 text-sm">Send us a message</h4>
                        <div className="space-y-3">
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Subject</label>
                            <select className="w-full px-3 py-2.5 bg-secondary/50 rounded-xl text-foreground text-sm outline-none focus:ring-2 focus:ring-accent transition-all">
                              <option value="">Select a topic</option>
                              <option value="account">Account Issues</option>
                              <option value="bug">Report a Bug</option>
                              <option value="feature">Feature Request</option>
                              <option value="safety">Safety Concern</option>
                              <option value="business">Business Inquiry</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Your Email</label>
                            <input type="email" className="w-full px-3 py-2.5 bg-secondary/50 rounded-xl text-foreground text-sm outline-none focus:ring-2 focus:ring-accent transition-all" placeholder="your@email.com" />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-muted-foreground mb-1 block">Message</label>
                            <textarea className="w-full px-3 py-2.5 bg-secondary/50 rounded-xl text-foreground text-sm outline-none focus:ring-2 focus:ring-accent transition-all resize-none" placeholder="Describe your issue or question..." rows={3} />
                          </div>
                          <button onClick={() => toast.success("Message sent! We'll get back to you within 24 hours. 📧")} className="w-full py-2.5 bg-accent hover:bg-accent/90 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm">
                            <Send className="w-4 h-4" />Send Message
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {settingsView === 'guidelines' && (
                    <motion.div key="guidelines" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-4">
                      <div className="text-center py-4">
                        <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3"><FileText className="w-8 h-8 text-green-500" /></div>
                        <p className="text-sm text-muted-foreground">Our community standards</p>
                      </div>
                      <div className="space-y-4">
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                            <Heart className="w-4 h-4 text-red-500" />Be Respectful
                          </h4>
                          <p className="text-sm text-muted-foreground">Treat others with kindness and respect. Harassment, bullying, and hate speech are not tolerated.</p>
                        </div>
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                            <Shield className="w-4 h-4 text-blue-500" />Keep It Safe
                          </h4>
                          <p className="text-sm text-muted-foreground">Don't share harmful content, dangerous activities, or anything that could put others at risk.</p>
                        </div>
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                            <User className="w-4 h-4 text-purple-500" />Be Authentic
                          </h4>
                          <p className="text-sm text-muted-foreground">Use your real identity. Impersonation and fake accounts are prohibited.</p>
                        </div>
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                            <Lock className="w-4 h-4 text-yellow-500" />Respect Privacy
                          </h4>
                          <p className="text-sm text-muted-foreground">Don't share others' personal information without consent. Respect boundaries.</p>
                        </div>
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-cyan-500" />Follow the Law
                          </h4>
                          <p className="text-sm text-muted-foreground">Don't post illegal content or use Tolanice for illegal activities.</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground text-center pt-2">Violations may result in content removal or account suspension.</p>
                    </motion.div>
                  )}

                  {settingsView === 'privacy' && (
                    <motion.div key="privacy" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4 space-y-4">
                      <div className="text-center py-4">
                        <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-3"><Shield className="w-8 h-8 text-purple-500" /></div>
                        <p className="text-sm text-muted-foreground">Your privacy matters to us</p>
                      </div>
                      <div className="space-y-4">
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2">Data We Collect</h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            <li>• Account information (name, email, username)</li>
                            <li>• Content you create (posts, comments, messages)</li>
                            <li>• Usage data (how you interact with the app)</li>
                            <li>• Device information for security purposes</li>
                          </ul>
                        </div>
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2">How We Use Your Data</h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            <li>• To provide and improve our services</li>
                            <li>• To personalize your experience</li>
                            <li>• To keep our platform safe and secure</li>
                            <li>• To communicate important updates</li>
                          </ul>
                        </div>
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2">Your Rights</h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            <li>• Access your personal data</li>
                            <li>• Request data deletion</li>
                            <li>• Control your privacy settings</li>
                            <li>• Opt out of marketing communications</li>
                          </ul>
                        </div>
                        <div className="bg-secondary/30 rounded-xl p-4">
                          <h4 className="font-semibold text-foreground mb-2">Data Security</h4>
                          <p className="text-sm text-muted-foreground">We use industry-standard encryption and security measures to protect your data. Your information is stored securely and accessed only when necessary.</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground text-center pt-2">Last updated: December 2024</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


      <div className="h-full overflow-y-auto pb-24 scrollbar-hide lg:pl-24">
        <div className="relative h-48 lg:h-72">
          <img src={profileUser?.coverImage} alt="Cover" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
        </div>
        <div id="profile-header" className="relative px-4 lg:px-8 -mt-16 lg:-mt-20">
          <div className="relative inline-block">
            <button 
              onClick={() => setShowProfilePicture(true)}
              className="relative group cursor-pointer"
            >
              <img src={profileUser?.avatar} alt="Profile" className="w-28 h-28 lg:w-36 lg:h-36 rounded-full object-cover border-4 border-background transition-transform group-hover:scale-105" />
              <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <Eye className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </button>
            <div className="absolute bottom-1 right-1 w-5 h-5 lg:w-6 lg:h-6 bg-green-500 rounded-full border-2 border-background" />
          </div>
          <div className="mt-4">
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground">{profileUser?.displayName}</h1>
            <p className="text-muted-foreground text-base">@{profileUser?.username}</p>
          </div>
          <p className="mt-3 text-sm text-foreground/80 leading-relaxed">{profileUser?.bio}</p>
          
          {/* Action buttons - different for own profile vs other user */}
          {isOwnProfile ? (
            <button onClick={() => { setShowSettings(true); openEditProfile(); }} className="mt-4 w-full py-2.5 bg-secondary/50 text-foreground rounded-full font-medium hover:bg-secondary/70 transition-colors">Edit Profile</button>
          ) : (
            <div className="flex gap-3 mt-4">
              <motion.button 
                onClick={handleNice}
                className={cn(
                  "flex-1 py-2.5 rounded-full font-medium transition-all",
                  isNiced 
                    ? "bg-accent/20 text-accent border border-accent" 
                    : "bg-accent text-white hover:bg-accent/90"
                )}
                whileTap={{ scale: 0.95 }}
              >
                {isNiced ? (
                  <span className="flex items-center justify-center gap-2">
                    <Check className="w-4 h-4" />
                    Niced
                  </span>
                ) : (
                  "Nice"
                )}
              </motion.button>
              <button 
                onClick={() => navigate(`/chat/${profileUser?._id}`, { 
                  state: { 
                    user: {
                      recipientId: profileUser?._id,
                      recipientName: profileUser?.displayName,
                      recipientUsername: profileUser?.username,
                      recipientAvatar: profileUser?.avatar,
                      isOnline: profileUser?.isOnline
                    }
                  }
                })}
                className="flex-1 py-2.5 bg-secondary/50 text-foreground rounded-full font-medium hover:bg-secondary/70 transition-colors"
              >
                Message
              </button>
            </div>
          )}
          
          <div className="flex gap-6 mt-6">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {followers.slice(0, 3).map((follower, i) => (
                  <img key={i} src={follower.avatar} alt={follower.username} className="w-8 h-8 rounded-full object-cover border-2 border-background" />
                ))}
              </div>
              <div>
                <span className="font-semibold text-foreground">{(profileUser?.followerCount || 0) > 1000 ? `${((profileUser?.followerCount || 0) / 1000).toFixed(1)}K` : profileUser?.followerCount || 0}</span>
                <span className="text-muted-foreground text-sm ml-1">Nicers</span>
              </div>
            </div>
            <div>
              <span className="font-semibold text-foreground">{(profileUser?.followingCount || 0) > 1000 ? `${((profileUser?.followingCount || 0) / 1000).toFixed(1)}K` : profileUser?.followingCount || 0}</span>
              <span className="text-muted-foreground text-sm ml-1">Nicing</span>
            </div>
          </div>
          <div className="flex justify-around mt-6 border-b border-border">
            <button 
              onClick={() => setActiveTab("grid")} 
              className={cn(
                "flex-1 p-3 transition-colors relative",
                activeTab === "grid" ? "text-foreground" : "text-muted-foreground hover:text-foreground/70"
              )}
            >
              <Grid3X3 className="w-6 h-6 mx-auto" />
              {activeTab === "grid" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
              )}
            </button>
            <button 
              onClick={() => setActiveTab("posts")} 
              className={cn(
                "flex-1 p-3 transition-colors relative",
                activeTab === "posts" ? "text-foreground" : "text-muted-foreground hover:text-foreground/70"
              )}
            >
              <Image className="w-6 h-6 mx-auto" />
              {activeTab === "posts" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
              )}
            </button>
            <button 
              onClick={() => setActiveTab("vins")} 
              className={cn(
                "flex-1 p-3 transition-colors relative",
                activeTab === "vins" ? "text-foreground" : "text-muted-foreground hover:text-foreground/70"
              )}
            >
              <Film className="w-6 h-6 mx-auto" />
              {activeTab === "vins" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
              )}
            </button>
            {isOwnProfile && (
              <button 
                onClick={() => setActiveTab("saved")} 
                className={cn(
                  "flex-1 p-3 transition-colors relative",
                  activeTab === "saved" ? "text-foreground" : "text-muted-foreground hover:text-foreground/70"
                )}
              >
                <Bookmark className="w-6 h-6 mx-auto" />
                {activeTab === "saved" && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />
                )}
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-0.5 lg:gap-1 mt-2">
            {displayPosts.length === 0 ? (
              <div className="col-span-full py-12 text-center">
                <p className="text-muted-foreground">
                  {activeTab === 'vins' ? 'No Vins yet' : activeTab === 'posts' ? 'No posts yet' : activeTab === 'saved' ? 'No saved posts yet' : 'No content yet'}
                </p>
              </div>
            ) : (
              displayPosts.map((post, i) => {
                const isVideo = post.mediaType === 'video' || post.type === 'video' || post.mediaUrl?.includes('.mp4') || post.mediaUrl?.includes('.webm');
                return (
                  <div 
                    key={post._id} 
                    className="aspect-square overflow-hidden animate-scale-in relative group cursor-pointer" 
                    style={{ animationDelay: `${i * 50}ms` }}
                    onClick={() => {
                      if (isVideo) {
                        navigate(`/vins?id=${post._id}`);
                      } else {
                        navigate(`/post/${post._id}`);
                      }
                    }}
                  >
                    {isVideo ? (
                      <>
                        <video 
                          src={post.mediaUrl} 
                          className="w-full h-full object-cover"
                          muted
                          preload="metadata"
                        />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Film className="w-8 h-8 text-white" />
                        </div>
                        <div className="absolute bottom-2 left-2">
                          <Film className="w-4 h-4 text-white drop-shadow-lg" />
                        </div>
                      </>
                    ) : (
                      <img 
                        src={post.mediaUrl} 
                        alt={`Post ${i + 1}`} 
                        className="w-full h-full object-cover hover:opacity-80 transition-opacity" 
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Profile Picture Preview Modal */}
      <AnimatePresence>
        {showProfilePicture && profileUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[200] flex flex-col"
            onClick={() => {
              setShowProfilePicture(false);
              setProfilePicZoom(1);
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <button
                onClick={() => {
                  setShowProfilePicture(false);
                  setProfilePicZoom(1);
                }}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-6 h-6 text-white" />
              </button>
              <div className="flex items-center gap-3">
                <img src={profileUser.avatar} alt="" className="w-8 h-8 rounded-full" />
                <div>
                  <p className="text-white font-semibold text-sm">{profileUser.displayName}</p>
                  <p className="text-white/60 text-xs">Profile Photo</p>
                </div>
              </div>
              <div className="w-10" />
            </div>

            {/* Image Container with Zoom */}
            <div 
              className="flex-1 flex items-center justify-center overflow-hidden p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.img
                src={profileUser.avatar}
                alt="Profile"
                className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl"
                style={{ 
                  transform: `scale(${profilePicZoom})`,
                  transition: 'transform 0.2s ease-out'
                }}
                drag={profilePicZoom > 1}
                dragConstraints={{ left: -100, right: 100, top: -100, bottom: 100 }}
              />
            </div>

            {/* Zoom Controls */}
            <div 
              className="absolute left-1/2 -translate-x-1/2 bottom-48 flex items-center gap-2 bg-black/60 backdrop-blur-xl rounded-full px-4 py-2"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setProfilePicZoom(Math.max(0.5, profilePicZoom - 0.25))}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                disabled={profilePicZoom <= 0.5}
              >
                <Minus className="w-5 h-5 text-white" />
              </button>
              <span className="text-white font-medium min-w-[60px] text-center">{Math.round(profilePicZoom * 100)}%</span>
              <button
                onClick={() => setProfilePicZoom(Math.min(3, profilePicZoom + 0.25))}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                disabled={profilePicZoom >= 3}
              >
                <Plus className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Bottom Actions & Comments */}
            <div 
              className="bg-black/80 backdrop-blur-xl border-t border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Like & Comment Stats */}
              <div className="flex items-center gap-6 p-4 border-b border-white/10">
                <button
                  onClick={() => {
                    setProfilePicLiked(!profilePicLiked);
                    setProfilePicLikes(prev => profilePicLiked ? prev - 1 : prev + 1);
                    if (!profilePicLiked) {
                      toast.success("Liked profile photo! ❤️");
                    }
                  }}
                  className="flex items-center gap-2 group"
                >
                  <motion.div
                    whileTap={{ scale: 0.8 }}
                    animate={profilePicLiked ? { scale: [1, 1.3, 1] } : {}}
                  >
                    <Heart className={cn(
                      "w-7 h-7 transition-colors",
                      profilePicLiked ? "fill-red-500 text-red-500" : "text-white group-hover:text-red-400"
                    )} />
                  </motion.div>
                  <span className="text-white font-medium">{profilePicLikes}</span>
                </button>
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-7 h-7 text-white" />
                  <span className="text-white font-medium">{profilePicComments.length}</span>
                </div>
              </div>

              {/* Comments List */}
              {profilePicComments.length > 0 && (
                <div className="max-h-32 overflow-y-auto p-4 space-y-3 scrollbar-hide">
                  {profilePicComments.map((comment) => (
                    <div key={comment.id} className="flex items-start gap-3">
                      <img src={comment.avatar} alt="" className="w-8 h-8 rounded-full" />
                      <div className="flex-1">
                        <p className="text-white text-sm">
                          <span className="font-semibold">{comment.username}</span>{' '}
                          <span className="text-white/80">{comment.text}</span>
                        </p>
                        <p className="text-white/40 text-xs mt-1">{comment.createdAt}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Comment Input */}
              <div className="flex items-center gap-3 p-4">
                <img src={currentUser.avatar} alt="" className="w-10 h-10 rounded-full" />
                <div className="flex-1 flex items-center gap-2 bg-white/10 rounded-full px-4 py-2">
                  <input
                    type="text"
                    value={profilePicCommentText}
                    onChange={(e) => setProfilePicCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 bg-transparent outline-none text-white placeholder:text-white/50 text-sm"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && profilePicCommentText.trim()) {
                        const newComment = {
                          id: Date.now().toString(),
                          username: currentUser.username,
                          avatar: currentUser.avatar,
                          text: profilePicCommentText.trim(),
                          createdAt: 'Just now'
                        };
                        setProfilePicComments([...profilePicComments, newComment]);
                        setProfilePicCommentText('');
                        toast.success("Comment added! 💬");
                      }
                    }}
                  />
                </div>
                {profilePicCommentText.trim() && (
                  <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    onClick={() => {
                      if (profilePicCommentText.trim()) {
                        const newComment = {
                          id: Date.now().toString(),
                          username: currentUser.username,
                          avatar: currentUser.avatar,
                          text: profilePicCommentText.trim(),
                          createdAt: 'Just now'
                        };
                        setProfilePicComments([...profilePicComments, newComment]);
                        setProfilePicCommentText('');
                        toast.success("Comment added! 💬");
                      }
                    }}
                    className="w-10 h-10 rounded-full bg-accent flex items-center justify-center hover:bg-accent/90 transition-colors"
                  >
                    <Send className="w-5 h-5 text-white" />
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
};

export default Profile;
