import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/hooks/useUsers';

interface UserContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

// Default demo user for testing
const DEMO_USER: User = {
  _id: '676539d5e8b9c123456789ab',
  username: 'sophia.lens',
  displayName: 'Sophia Anderson',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
  coverImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop&q=80',
  bio: 'Photographer & Visual Artist 📸 Capturing moments that tell stories. Based in NYC. Available for collaborations ✨',
  followers: [],
  following: [],
  isOnline: true,
  savedPosts: [],
  likedPosts: [],
  followerCount: 245000,
  followingCount: 1200,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBanned, setIsBanned] = useState(false);
  const [banInfo, setBanInfo] = useState<{ reason?: string; until?: string } | null>(null);

  useEffect(() => {
    // Load user from localStorage only
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);
        // Check ban status immediately after loading
        checkUserBanStatus(user._id);
      } catch (error) {
        console.error('Failed to parse saved user:', error);
        localStorage.removeItem('currentUser');
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
    }
  }, []);

  const checkUserBanStatus = async (userId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}`);
      if (response.ok) {
        const userData = await response.json();
        if (userData.isBanned) {
          console.log('🚫 User is banned, logging out');
          setIsBanned(true);
          setBanInfo({
            reason: userData.banReason,
            until: userData.banUntil
          });
          setCurrentUser(null);
          localStorage.removeItem('currentUser');
        } else {
          // Update user data in case ban was lifted
          setCurrentUser(userData);
          localStorage.setItem('currentUser', JSON.stringify(userData));
          setIsBanned(false);
          setBanInfo(null);
        }
      }
    } catch (error) {
      console.error('Failed to check ban status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Save user to localStorage whenever it changes
    if (currentUser) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      console.log('✅ User saved to localStorage:', currentUser.username);
    } else {
      localStorage.removeItem('currentUser');
      console.log('🗑️  User removed from localStorage');
    }
  }, [currentUser]);

  // Check if user is banned every 30 seconds
  useEffect(() => {
    if (!currentUser) return;

    const interval = setInterval(() => {
      checkUserBanStatus(currentUser._id);
    }, 30000);

    return () => clearInterval(interval);
  }, [currentUser]);

  // Show ban screen if user is banned
  if (isBanned && banInfo) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800 rounded-lg p-8 text-center">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">Account Suspended</h1>
          <p className="text-slate-300 mb-6">
            {banInfo.until 
              ? `Your account has been suspended until ${new Date(banInfo.until).toLocaleDateString()}.`
              : 'Your account has been permanently suspended.'}
          </p>
          {banInfo.reason && (
            <div className="bg-slate-700 rounded-lg p-4 mb-6">
              <p className="text-sm text-slate-400 mb-1">Reason:</p>
              <p className="text-white">{banInfo.reason}</p>
            </div>
          )}
          <p className="text-sm text-slate-400 mb-6">
            If you believe this is a mistake, please contact support.
          </p>
          <button
            onClick={() => {
              setIsBanned(false);
              setBanInfo(null);
              window.location.href = '/signin';
            }}
            className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <UserContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        isAuthenticated: !!currentUser,
        isLoading,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useCurrentUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useCurrentUser must be used within UserProvider');
  }
  return context;
};
