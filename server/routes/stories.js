import express from 'express';
import Story from '../models/Story.js';
import User from '../models/User.js';

const router = express.Router();

// Get all active stories (grouped by user)
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    
    // Get stories that haven't expired
    const stories = await Story.find({
      isActive: true,
      expiresAt: { $gt: new Date() }
    })
      .populate('user', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .lean();

    // Group stories by user
    const groupedStories = {};
    stories.forEach(story => {
      const oderId = story.user._id.toString();
      if (!groupedStories[oderId]) {
        groupedStories[oderId] = {
          user: story.user,
          stories: [],
          hasUnviewed: false
        };
      }
      groupedStories[oderId].stories.push(story);
      
      // Check if current user has viewed this story
      if (userId) {
        const hasViewed = story.viewers?.some(v => v.user?.toString() === userId);
        if (!hasViewed) {
          groupedStories[oderId].hasUnviewed = true;
        }
      }
    });

    // Convert to array and sort (own stories first, then unviewed, then viewed)
    let storyGroups = Object.values(groupedStories);
    
    if (userId) {
      storyGroups.sort((a, b) => {
        // Own stories first
        if (a.user._id.toString() === userId) return -1;
        if (b.user._id.toString() === userId) return 1;
        // Then unviewed
        if (a.hasUnviewed && !b.hasUnviewed) return -1;
        if (!a.hasUnviewed && b.hasUnviewed) return 1;
        return 0;
      });
    }

    res.json({ stories: storyGroups });
  } catch (error) {
    console.error('Get stories error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get stories for a specific user
router.get('/user/:userId', async (req, res) => {
  try {
    const stories = await Story.find({
      user: req.params.userId,
      isActive: true,
      expiresAt: { $gt: new Date() }
    })
      .populate('user', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ stories });
  } catch (error) {
    console.error('Get user stories error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create a new story
router.post('/', async (req, res) => {
  try {
    const { userId, mediaUrl, mediaType, caption } = req.body;

    if (!userId || !mediaUrl) {
      return res.status(400).json({ error: 'User ID and media URL are required' });
    }

    const newStory = new Story({
      user: userId,
      mediaUrl,
      mediaType: mediaType || 'image',
      caption: caption || ''
    });

    const savedStory = await newStory.save();
    const populatedStory = await Story.findById(savedStory._id)
      .populate('user', 'username displayName avatar')
      .lean();

    res.status(201).json(populatedStory);
  } catch (error) {
    console.error('Create story error:', error);
    res.status(500).json({ error: error.message });
  }
});

// View a story (mark as viewed)
router.post('/:id/view', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const story = await Story.findById(req.params.id);
    
    if (!story) {
      return res.status(404).json({ error: 'Story not found' });
    }

    // Check if user already viewed
    const alreadyViewed = story.viewers.some(v => v.user?.toString() === userId);
    
    if (!alreadyViewed) {
      story.viewers.push({ user: userId, viewedAt: new Date() });
      await story.save();
    }

    res.json({ 
      viewed: true,
      viewCount: story.viewers.length 
    });
  } catch (error) {
    console.error('View story error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Like/Unlike a story
router.post('/:id/like', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const story = await Story.findById(req.params.id);
    
    if (!story) {
      return res.status(404).json({ error: 'Story not found' });
    }

    const likeIndex = story.likes.findIndex(id => id.toString() === userId);
    
    if (likeIndex > -1) {
      story.likes.splice(likeIndex, 1);
    } else {
      story.likes.push(userId);
    }

    await story.save();

    res.json({ 
      liked: likeIndex === -1,
      likeCount: story.likes.length 
    });
  } catch (error) {
    console.error('Like story error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete a story
router.delete('/:id', async (req, res) => {
  try {
    const { userId } = req.body;
    
    const story = await Story.findById(req.params.id);
    
    if (!story) {
      return res.status(404).json({ error: 'Story not found' });
    }

    // Only owner can delete
    if (story.user.toString() !== userId) {
      return res.status(403).json({ error: 'Not authorized to delete this story' });
    }

    await Story.findByIdAndDelete(req.params.id);

    res.json({ message: 'Story deleted successfully' });
  } catch (error) {
    console.error('Delete story error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get story viewers
router.get('/:id/viewers', async (req, res) => {
  try {
    const story = await Story.findById(req.params.id)
      .populate('viewers.user', 'username displayName avatar')
      .lean();
    
    if (!story) {
      return res.status(404).json({ error: 'Story not found' });
    }

    res.json({ viewers: story.viewers });
  } catch (error) {
    console.error('Get story viewers error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
