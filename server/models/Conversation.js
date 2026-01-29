import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  // Conversation type
  type: {
    type: String,
    enum: ['direct', 'group'],
    default: 'direct'
  },
  // Group chat specific fields
  name: {
    type: String,
    default: null // Only for group chats
  },
  avatar: {
    type: String,
    default: null // Group avatar
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // Group admin
  },
  // Participants
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  // Last message info
  lastMessage: {
    text: String,
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: Date
  },
  // Unread count per user
  unreadCount: {
    type: Map,
    of: Number,
    default: {}
  },
  // Chat theme
  theme: {
    type: String,
    enum: ['default', 'love', 'ocean', 'forest', 'sunset', 'midnight', 'lavender', 'fire', 'mint', 'galaxy'],
    default: 'default'
  },
  // Custom theme colors (optional override)
  customTheme: {
    primaryColor: { type: String, default: null },
    backgroundColor: { type: String, default: null },
    bubbleColor: { type: String, default: null }
  },
  // Muted notifications per user
  mutedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Pinned messages
  pinnedMessages: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  }]
}, { timestamps: true });

// Indexes
conversationSchema.index({ participants: 1 });
conversationSchema.index({ updatedAt: -1 });
conversationSchema.index({ type: 1 });

// Find or create direct conversation between two users
conversationSchema.statics.findOrCreate = async function(userId1, userId2) {
  let conversation = await this.findOne({
    type: 'direct',
    participants: { $all: [userId1, userId2], $size: 2 }
  });
  
  if (!conversation) {
    conversation = await this.create({
      type: 'direct',
      participants: [userId1, userId2],
      unreadCount: new Map([[userId1.toString(), 0], [userId2.toString(), 0]])
    });
  }
  
  return conversation;
};

// Create group conversation
conversationSchema.statics.createGroup = async function(name, adminId, participantIds, avatar = null) {
  const allParticipants = [adminId, ...participantIds.filter(id => id !== adminId)];
  
  const unreadMap = new Map();
  allParticipants.forEach(id => unreadMap.set(id.toString(), 0));
  
  const conversation = await this.create({
    type: 'group',
    name,
    avatar,
    admin: adminId,
    participants: allParticipants,
    unreadCount: unreadMap
  });
  
  return conversation;
};

export default mongoose.model('Conversation', conversationSchema);
