import User from '../models/User.js';

// Simple auth middleware - gets user from userId in request body or query
export const auth = async (req, res, next) => {
  try {
    // Get userId from body, query, or headers
    const userId = req.body.userId || req.query.userId || req.headers['x-user-id'];
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required. Please provide userId.' });
    }

    // Get user from database
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    // Check if user is banned
    if (user.isBanned) {
      return res.status(403).json({ error: 'Your account has been suspended' });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// Optional auth - doesn't fail if no user
export const optionalAuth = async (req, res, next) => {
  try {
    const userId = req.body.userId || req.query.userId || req.headers['x-user-id'];
    
    if (userId) {
      const user = await User.findById(userId);
      if (user && !user.isBanned) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    console.error('Optional auth error:', error);
    next();
  }
};
