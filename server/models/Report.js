import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reportedContent: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'contentModel',
    required: true
  },
  contentModel: {
    type: String,
    enum: ['User', 'Post', 'Comment', 'Message', 'Story'],
    required: true
  },
  reportType: {
    type: String,
    enum: ['spam', 'harassment', 'hate_speech', 'violence', 'misinformation', 'nudity', 'copyright', 'impersonation', 'other'],
    required: true
  },
  description: {
    type: String,
    maxlength: 1000
  },
  status: {
    type: String,
    enum: ['pending', 'under_review', 'resolved', 'dismissed'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  adminReply: {
    message: String,
    repliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin'
    },
    repliedAt: Date
  },
  resolution: {
    action: {
      type: String,
      enum: ['no_action', 'warning_issued', 'content_removed', 'user_suspended', 'user_banned', 'other']
    },
    notes: String,
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin'
    },
    resolvedAt: Date
  },
  actionHistory: [{
    action: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin'
    },
    timestamp: { type: Date, default: Date.now },
    notes: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

reportSchema.pre('save', function() {
  this.updatedAt = new Date();
});

const Report = mongoose.model('Report', reportSchema);

export default Report;
