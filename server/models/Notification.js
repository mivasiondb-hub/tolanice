import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['like', 'comment', 'follow', 'mention', 'repost', 'message', 'system', 'reply', 'like_comment', 'like_reply'],
    required: true
  },
  contentRef: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'contentModel'
  },
  contentModel: {
    type: String,
    enum: ['Post', 'User', 'Story', null],
    default: null
  },
  message: {
    type: String,
    required: true
  },
  preview: {
    type: String,
    default: ''
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  // Deep linking fields
  targetType: {
    type: String,
    enum: ['post', 'comment', 'reply', 'profile', 'message', 'story', 'system', null],
    default: null
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  parentId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null // e.g., post ID when target is a comment
  },
  route: {
    type: String,
    default: null // Frontend route path e.g., "/post/123" or "/profile/456"
  },
  // Enhanced navigation fields for visual highlighting
  highlightTarget: {
    type: Boolean,
    default: true // Whether to highlight the target element
  },
  scrollBehavior: {
    type: String,
    enum: ['auto', 'smooth', 'none'],
    default: 'smooth'
  },
  highlightElementId: {
    type: String,
    default: null // CSS selector or element ID to highlight
  },
  // Activity context for richer notifications
  activityContext: {
    type: String,
    default: null // Additional context like "in your post" or "on your comment"
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

// Index for duplicate prevention - uses targetId for more granular control
// This allows multiple comment notifications on the same post (different comments)
notificationSchema.index(
  { recipient: 1, actor: 1, type: 1, targetId: 1 },
  { 
    unique: true,
    partialFilterExpression: { targetId: { $exists: true, $ne: null } },
    sparse: true
  }
);

// Static method to create notification with duplicate prevention
notificationSchema.statics.createNotification = async function(data) {
  // Don't notify yourself
  if (data.recipient.toString() === data.actor.toString()) {
    return null;
  }

  try {
    // For comments/replies, use targetId (comment/reply ID) for duplicate check
    // For likes/follows, use contentRef (post/user ID)
    const duplicateCheckField = data.targetId ? 'targetId' : 'contentRef';
    const duplicateCheckValue = data.targetId || data.contentRef;
    
    // Check for recent duplicate (within last 30 seconds for same exact action)
    const duplicateQuery = {
      recipient: data.recipient,
      actor: data.actor,
      type: data.type,
      createdAt: { $gte: new Date(Date.now() - 30000) }
    };
    
    if (duplicateCheckValue) {
      duplicateQuery[duplicateCheckField] = duplicateCheckValue;
    }
    
    const recentDuplicate = await this.findOne(duplicateQuery);

    if (recentDuplicate) {
      console.log('Duplicate notification prevented:', data.type);
      return recentDuplicate;
    }

    const notification = new this(data);
    await notification.save();
    console.log('Notification created:', data.type, data.targetId || data.contentRef);
    return notification;
  } catch (error) {
    // Handle duplicate key error gracefully
    if (error.code === 11000) {
      console.log('Duplicate key error, finding existing notification');
      const findQuery = {
        recipient: data.recipient,
        actor: data.actor,
        type: data.type
      };
      if (data.targetId) {
        findQuery.targetId = data.targetId;
      } else if (data.contentRef) {
        findQuery.contentRef = data.contentRef;
      }
      return await this.findOne(findQuery);
    }
    throw error;
  }
};

export default mongoose.model('Notification', notificationSchema);
