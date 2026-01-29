import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'login',
      'logout',
      'user_view',
      'user_edit',
      'user_delete',
      'user_ban',
      'user_unban',
      'user_suspend',
      'user_verify',
      'user_warn',
      'post_view',
      'post_edit',
      'post_delete',
      'comment_delete',
      'report_view',
      'report_resolve',
      'report_dismiss',
      'admin_create',
      'admin_edit',
      'admin_delete',
      'settings_change',
      'export_data'
    ]
  },
  targetType: {
    type: String,
    enum: ['user', 'post', 'comment', 'report', 'admin', 'settings', 'system']
  },
  targetId: mongoose.Schema.Types.ObjectId,
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ip: String,
  userAgent: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient querying
auditLogSchema.index({ admin: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1 });

export default mongoose.model('AuditLog', auditLogSchema);
