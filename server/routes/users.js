import express from 'express';
import crypto from 'crypto';
import User from '../models/User.js';
import Post from '../models/Post.js';
import { createFollowNotification } from '../services/notificationService.js';

const router = express.Router();

// Get all users
router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { displayName: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await User.countDocuments(query);

    res.json({
      users: users.map(user => ({
        ...user,
        followerCount: user.followers.length,
        followingCount: user.following.length
      })),
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user by ID or username
router.get('/:identifier', async (req, res) => {
  try {
    const { identifier } = req.params;
    
    // Try to find by ID first, then by username
    let user = await User.findById(identifier).lean();
    
    if (!user) {
      user = await User.findOne({ username: identifier }).lean();
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's posts
    const posts = await Post.find({ user: user._id })
      .select('mediaUrl type likes comments')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      ...user,
      followerCount: user.followers.length,
      followingCount: user.following.length,
      posts: posts.map(post => ({
        ...post,
        likeCount: post.likes.length,
        commentCount: post.comments.length
      }))
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create new user
router.post('/', async (req, res) => {
  try {
    const { username, displayName, email, password, gender, avatar, bio } = req.body;

    console.log('📝 Attempting to create user:', { username, displayName, email, gender });

    if (!username || !displayName || !email || !password) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ error: 'Username, display name, email, and password are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    
    if (existingUser) {
      console.log('❌ User already exists:', existingUser.username, existingUser.email);
      if (existingUser.username === username && existingUser.email === email) {
        return res.status(400).json({ error: 'Username and email already exist' });
      } else if (existingUser.username === username) {
        return res.status(400).json({ error: 'Username already exists' });
      } else {
        return res.status(400).json({ error: 'Email already exists' });
      }
    }

    // Generate 30-day session token
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    const newUser = new User({
      username,
      displayName,
      email,
      password, // In production, this should be hashed with bcrypt
      gender: gender || 'male',
      sessionToken,
      sessionExpiry,
      avatar: avatar || (gender === 'female' ? '/female default.png' : '/defaultprofile.jpg'),
      bio: bio || `Hey there! I'm ${displayName} 👋`
    });

    console.log('💾 Saving user to database...');
    const savedUser = await newUser.save();
    console.log('✅ User saved successfully:', savedUser._id);

    res.status(201).json({
      ...savedUser.toObject(),
      followerCount: 0,
      followingCount: 0
    });
  } catch (error) {
    console.error('❌ Create user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sign in user
router.post('/signin', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Sign in attempt:', { email });

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user by email
    const user = await User.findOne({ email });
    
    if (!user) {
      console.log('❌ User not found');
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is banned
    if (user.isBanned) {
      console.log('🚫 User is banned:', user._id);
      
      // Check if ban has expired
      if (user.banUntil && new Date() > user.banUntil) {
        // Automatically unban if ban period has expired
        user.isBanned = false;
        user.banReason = null;
        user.banUntil = null;
        await user.save();
        console.log('✅ Ban expired, user unbanned automatically');
      } else {
        const banMessage = user.banUntil 
          ? `Your account is suspended until ${user.banUntil.toLocaleDateString()}. Reason: ${user.banReason || 'Violation of terms'}`
          : `Your account has been permanently suspended. Reason: ${user.banReason || 'Violation of terms'}`;
        
        return res.status(403).json({ 
          error: 'Account Suspended',
          message: banMessage,
          isBanned: true,
          banReason: user.banReason,
          banUntil: user.banUntil
        });
      }
    }

    // Check password (in production, use bcrypt.compare)
    if (user.password !== password) {
      console.log('❌ Invalid password');
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate new 30-day session token
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    user.sessionToken = sessionToken;
    user.sessionExpiry = sessionExpiry;
    user.isOnline = true;
    await user.save();

    console.log('✅ Sign in successful:', user._id);

    res.json({
      ...user.toObject(),
      followerCount: user.followers.length,
      followingCount: user.following.length
    });
  } catch (error) {
    console.error('❌ Sign in error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update user profile
router.put('/:id', async (req, res) => {
  try {
    const { displayName, bio, avatar, coverImage } = req.body;
    
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { displayName, bio, avatar, coverImage },
      { new: true }
    ).lean();

    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      ...updatedUser,
      followerCount: updatedUser.followers.length,
      followingCount: updatedUser.following.length
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Follow/Unfollow user
router.post('/:id/follow', async (req, res) => {
  try {
    const { userId } = req.body; // The user who is following
    const targetUserId = req.params.id; // The user being followed

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    if (userId === targetUserId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    const user = await User.findById(userId);
    const targetUser = await User.findById(targetUserId);

    if (!user || !targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isFollowing = user.following.includes(targetUserId);

    if (isFollowing) {
      // Unfollow
      user.following = user.following.filter(id => id.toString() !== targetUserId);
      targetUser.followers = targetUser.followers.filter(id => id.toString() !== userId);
    } else {
      // Follow
      user.following.push(targetUserId);
      targetUser.followers.push(userId);
      
      // Create follow notification
      try {
        await createFollowNotification(targetUserId, userId);
      } catch (notifError) {
        console.error('Failed to create follow notification:', notifError);
      }
    }

    await user.save();
    await targetUser.save();

    res.json({
      following: !isFollowing,
      followerCount: targetUser.followers.length,
      followingCount: user.following.length
    });
  } catch (error) {
    console.error('Follow user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's followers
router.get('/:id/followers', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'username displayName avatar')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user.followers);
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's following
router.get('/:id/following', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('following', 'username displayName avatar')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user.following);
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's saved posts
router.get('/:id/saved', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate({
        path: 'savedPosts',
        populate: {
          path: 'user',
          select: 'username displayName avatar'
        }
      })
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user.savedPosts);
  } catch (error) {
    console.error('Get saved posts error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update online status
router.put('/:id/online', async (req, res) => {
  try {
    const { isOnline } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isOnline },
      { new: true }
    ).select('username isOnline');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Update online status error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
