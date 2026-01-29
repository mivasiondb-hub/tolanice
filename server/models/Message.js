import mongoose from 'mongoose';

const reactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  emoji: {
    type: String,
    required: true
  }
}, { _id: false });

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    default: ''
  },
  // Media types
  image: {
    type: String,
    default: null
  },
  video: {
    type: String,
    default: null
  },
  voiceMessage: {
    url: { type: String, default: null },
    duration: { type: Number, default: 0 } // in seconds
  },
  gif: {
    url: { type: String, default: null },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 }
  },
  // File attachment
  file: {
    url: { type: String, default: null },
    name: { type: String, default: null },
    size: { type: Number, default: 0 }, // in bytes
    type: { type: String, default: null } // mime type
  },
  // Message type
  messageType: {
    type: String,
    enum: ['text', 'image', 'video', 'voice', 'gif', 'file', 'forwarded', 'system'],
    default: 'text'
  },
  // Reply to another message
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null
  },
  // Forwarded from
  forwardedFrom: {
    messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
    senderName: { type: String, default: null }
  },
  // Reactions
  reactions: [reactionSchema],
  // Message status
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read'],
    default: 'sent'
  },
  readAt: {
    type: Date,
    default: null
  },
  deliveredAt: {
    type: Date,
    default: null
  },
  // Edit tracking
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date,
    default: null
  },
  // Soft delete
  deletedFor: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  deletedForEveryone: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Index for efficient queries
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ text: 'text' }); // Text search index

export default mongoose.model('Message', messageSchema);
