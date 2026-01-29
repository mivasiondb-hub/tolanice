/**
 * Get default avatar URL for users without a profile picture
 * Uses DiceBear API to generate consistent avatars based on username
 */
export const getDefaultAvatar = (username?: string): string => {
  const seed = username || 'default';
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&backgroundColor=ff6b6b,ee5a6f,f06595,cc5de8,845ef7,5c7cfa,339af0,22b8cf,15aabf,12b886,20c997,51cf66,94d82d,fcc419,ff922b,fd7e14`;
};

/**
 * Get avatar URL with fallback to default
 */
export const getAvatarUrl = (avatarUrl?: string, username?: string): string => {
  if (!avatarUrl || avatarUrl.trim() === '') {
    return getDefaultAvatar(username);
  }
  return avatarUrl;
};
