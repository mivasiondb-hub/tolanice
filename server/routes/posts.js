import express from 'express';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { createLikeNotification, createCommentNotification, createRepostNotification, createReplyNotification, processMentions } from '../services/notificationService.js';

const router = express.Router();

// Helper to check if post is a video
const isVideoPost = (post) => {
  return post.type === 'video' || 
         post.mediaType === 'video' || 
         post.mediaUrl?.includes('.mp4') || 
         post.mediaUrl?.includes('.webm');
};

// Get all posts (feed)
router.get('/', async (req, res) => {
  try {
    const { type, userId, page = 1, limit = 10 } = req.query;
    const query = { isPublic: true };
    
    if (type) query.type = type;
    if (userId) query.user = userId;

    const posts = await Post.find(query)
      .populate('user', 'username displayName avatar followers')
      .populate('comments.user', 'username displayName avatar')
      .populate('comments.replies.user', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    // Add computed fields
    const postsWithStats = posts.map(post => ({
      ...post,
      likeCount: post.likes.length,
      commentCount: post.comments.length,
      followerCount: post.user.followers.length
    }));

    const total = await Post.countDocuments(query);

    res.json({
      posts: postsWithStats,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get single post by ID
router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('user', 'username displayName avatar followers')
      .populate('comments.user', 'username displayName avatar')
      .populate('comments.replies.user', 'username displayName avatar')
      .lean();

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json({
      ...post,
      likeCount: post.likes.length,
      commentCount: post.comments.length,
      followerCount: post.user.followers.length
    });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create new post
router.post('/', async (req, res) => {
  try {
    const { userId, mediaUrl, caption, location, music, hashtags, type } = req.body;

    if (!userId || !mediaUrl) {
      return res.status(400).json({ error: 'User ID and media URL are required' });
    }

    const newPost = new Post({
      user: userId,
      mediaUrl,
      caption,
      location,
      music,
      hashtags,
      type: type || 'image'
    });

    const savedPost = await newPost.save();
    const populatedPost = await Post.findById(savedPost._id)
      .populate('user', 'username displayName avatar followers')
      .lean();

    res.status(201).json({
      ...populatedPost,
      likeCount: 0,
      commentCount: 0,
      followerCount: populatedPost.user.followers.length
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update post
router.put('/:id', async (req, res) => {
  try {
    const { caption, location, hashtags } = req.body;
    
    const updatedPost = await Post.findByIdAndUpdate(
      req.params.id,
      { caption, location, hashtags },
      { new: true }
    ).populate('user', 'username displayName avatar followers');

    if (!updatedPost) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json(updatedPost);
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete post
router.delete('/:id', async (req, res) => {
  try {
    const deletedPost = await Post.findByIdAndDelete(req.params.id);
    
    if (!deletedPost) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json({ message: 'Post deleted successfully', postId: req.params.id });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Like/Unlike post
router.post('/:id/like', async (req, res) => {
  try {
    const { userId } = req.body;
    const postId = req.params.id;
    
    console.log('Like request:', { postId, userId });
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const post = await Post.findById(postId);
    
    if (!post) {
      console.log('Post not found:', postId);
      return res.status(404).json({ error: 'Post not found' });
    }

    // Convert userId to string for comparison
    const userIdStr = userId.toString();
    const likeIndex = post.likes.findIndex(id => id.toString() === userIdStr);
    
    if (likeIndex > -1) {
      // Unlike
      post.likes.splice(likeIndex, 1);
      await User.findByIdAndUpdate(userId, {
        $pull: { likedPosts: postId }
      });
      console.log('Unliked post:', postId);
    } else {
      // Like
      post.likes.push(userId);
      await User.findByIdAndUpdate(userId, {
        $addToSet: { likedPosts: postId }
      });
      console.log('Liked post:', postId);
      
      // Create notification for post owner (only on like, not unlike)
      const postOwnerId = post.user.toString();
      if (postOwnerId !== userIdStr) {
        try {
          await createLikeNotification(
            post.user,
            userId,
            post._id,
            post.caption || '',
            isVideoPost(post)
          );
        } catch (notifError) {
          console.error('Failed to create like notification:', notifError);
          // Don't fail the like operation if notification fails
        }
      }
    }

    await post.save();

    res.json({ 
      liked: likeIndex === -1,
      likeCount: post.likes.length 
    });
  } catch (error) {
    console.error('Like post error:', error.message, error.stack);
    res.status(500).json({ error: error.message });
  }
});

// Add comment
router.post('/:id/comment', async (req, res) => {
  try {
    const { userId, text, image } = req.body;
    
    if (!userId || !text) {
      return res.status(400).json({ error: 'User ID and comment text are required' });
    }

    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const newComment = {
      user: userId,
      text,
      image,
      createdAt: new Date()
    };

    post.comments.push(newComment);
    await post.save();

    const updatedPost = await Post.findById(req.params.id)
      .populate('comments.user', 'username displayName avatar')
      .populate('comments.replies.user', 'username displayName avatar');

    const latestComment = updatedPost.comments[updatedPost.comments.length - 1];

    // Create notification for post owner with comment ID for deep linking
    if (post.user.toString() !== userId) {
      try {
        await createCommentNotification(
          post.user,
          userId,
          post._id,
          text,
          latestComment._id, // Pass comment ID for deep linking
          isVideoPost(post) // Pass isVideo flag
        );
      } catch (notifError) {
        console.error('Failed to create comment notification:', notifError);
      }
    }

    // Process mentions in comment
    try {
      await processMentions(text, userId, post._id, async (username) => {
        return User.findOne({ username });
      }, latestComment._id, isVideoPost(post)); // Pass comment ID and isVideo flag
    } catch (mentionError) {
      console.error('Failed to process mentions:', mentionError);
    }

    res.json({ 
      comment: latestComment,
      commentCount: updatedPost.comments.length
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete comment
router.delete('/:postId/comment/:commentId', async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const { userId } = req.body;
    
    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Find the comment to verify ownership
    const comment = post.comments.find(c => c._id.toString() === commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Only allow comment owner or post owner to delete
    if (comment.user.toString() !== userId && post.user.toString() !== userId) {
      return res.status(403).json({ error: 'Not authorized to delete this comment' });
    }

    post.comments = post.comments.filter(
      comment => comment._id.toString() !== commentId
    );
    
    await post.save();

    res.json({ 
      message: 'Comment deleted successfully',
      commentCount: post.comments.length
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Edit comment
router.put('/:postId/comment/:commentId', async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const { userId, text } = req.body;
    
    if (!userId || !text) {
      return res.status(400).json({ error: 'User ID and text are required' });
    }

    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comment = post.comments.find(c => c._id.toString() === commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Only allow comment owner to edit
    if (comment.user.toString() !== userId) {
      return res.status(403).json({ error: 'Not authorized to edit this comment' });
    }

    comment.text = text;
    comment.edited = true;
    await post.save();

    const updatedPost = await Post.findById(postId)
      .populate('comments.user', 'username displayName avatar');

    const updatedComment = updatedPost.comments.find(c => c._id.toString() === commentId);

    res.json({ 
      comment: updatedComment,
      message: 'Comment updated successfully'
    });
  } catch (error) {
    console.error('Edit comment error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add reply to comment
router.post('/:postId/comment/:commentId/reply', async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const { userId, text } = req.body;
    
    if (!userId || !text) {
      return res.status(400).json({ error: 'User ID and text are required' });
    }

    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comment = post.comments.find(c => c._id.toString() === commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const newReply = {
      user: userId,
      text,
      createdAt: new Date()
    };

    if (!comment.replies) {
      comment.replies = [];
    }
    comment.replies.push(newReply);
    await post.save();

    const updatedPost = await Post.findById(postId)
      .populate('comments.user', 'username displayName avatar')
      .populate('comments.replies.user', 'username displayName avatar');

    const updatedComment = updatedPost.comments.find(c => c._id.toString() === commentId);
    const latestReply = updatedComment.replies[updatedComment.replies.length - 1];

    // Create notification for comment owner (if not replying to own comment)
    if (comment.user.toString() !== userId) {
      try {
        await createReplyNotification(
          comment.user,
          userId,
          postId,
          commentId,
          latestReply._id,
          text,
          isVideoPost(post)
        );
      } catch (notifError) {
        console.error('Failed to create reply notification:', notifError);
      }
    }

    // Process mentions in reply
    try {
      await processMentions(text, userId, postId, async (username) => {
        return User.findOne({ username });
      }, commentId, isVideoPost(post));
    } catch (mentionError) {
      console.error('Failed to process mentions in reply:', mentionError);
    }

    res.json({ 
      comment: updatedComment,
      reply: latestReply,
      message: 'Reply added successfully'
    });
  } catch (error) {
    console.error('Add reply error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete reply from comment
router.delete('/:postId/comment/:commentId/reply/:replyId', async (req, res) => {
  try {
    const { postId, commentId, replyId } = req.params;
    const { userId } = req.body;
    
    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comment = post.comments.find(c => c._id.toString() === commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const reply = comment.replies?.find(r => r._id.toString() === replyId);
    if (!reply) {
      return res.status(404).json({ error: 'Reply not found' });
    }

    // Only allow reply owner, comment owner, or post owner to delete
    if (reply.user.toString() !== userId && 
        comment.user.toString() !== userId && 
        post.user.toString() !== userId) {
      return res.status(403).json({ error: 'Not authorized to delete this reply' });
    }

    comment.replies = comment.replies.filter(r => r._id.toString() !== replyId);
    await post.save();

    res.json({ 
      message: 'Reply deleted successfully'
    });
  } catch (error) {
    console.error('Delete reply error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Share post
router.post('/:id/share', async (req, res) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { shares: 1 } },
      { new: true }
    );

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json({ shares: post.shares });
  } catch (error) {
    console.error('Share post error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Save/Unsave post
router.post('/:id/save', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const savedIndex = user.savedPosts.indexOf(req.params.id);
    
    if (savedIndex > -1) {
      // Unsave
      user.savedPosts.splice(savedIndex, 1);
    } else {
      // Save
      user.savedPosts.push(req.params.id);
    }

    await user.save();

    res.json({ 
      saved: savedIndex === -1,
      savedCount: user.savedPosts.length
    });
  } catch (error) {
    console.error('Save post error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
