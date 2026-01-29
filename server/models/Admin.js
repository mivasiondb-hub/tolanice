import mongoose from 'mongoose';
import crypto from 'crypto';

const adminSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  displayName: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['super_admin', 'moderator', 'support_admin', 'analytics_admin'],
    default: 'moderator'
  },
  permissions: {
    users: {
      view: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
      ban: { type: Boolean, default: false },
      verify: { type: Boolean, default: false }
    },
    content: {
      view: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      delete: { type: Boolean, default: false },
      moderate: { type: Boolean, default: false }
    },
    reports: {
      view: { type: Boolean, default: false },
      resolve: { type: Boolean, default: false }
    },
    analytics: {
      view: { type: Boolean, default: false },
      export: { type: Boolean, default: false }
    },
    settings: {
      view: { type: Boolean, default: false },
      edit: { type: Boolean, default: false }
    },
    admins: {
      view: { type: Boolean, default: false },
      create: { type: Boolean, default: false },
      edit: { type: Boolean, default: false },
      delete: { type: Boolean, default: false }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: String,
  sessionToken: String,
  sessionExpiry: Date,
  lastLogin: Date,
  lastLoginIP: String,
  loginHistory: [{
    ip: String,
    userAgent: String,
    timestamp: { type: Date, default: Date.now },
    success: Boolean
  }],
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lockoutUntil: Date,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Set default permissions based on role
adminSchema.pre('save', async function() {
  if (this.isModified('role')) {
    const rolePermissions = {
      super_admin: {
        users: { view: true, edit: true, delete: true, ban: true, verify: true },
        content: { view: true, edit: true, delete: true, moderate: true },
        reports: { view: true, resolve: true },
        analytics: { view: true, export: true },
        settings: { view: true, edit: true },
        admins: { view: true, create: true, edit: true, delete: true }
      },
      moderator: {
        users: { view: true, edit: false, delete: false, ban: true, verify: false },
        content: { view: true, edit: true, delete: true, moderate: true },
        reports: { view: true, resolve: true },
        analytics: { view: false, export: false },
        settings: { view: false, edit: false },
        admins: { view: false, create: false, edit: false, delete: false }
      },
      support_admin: {
        users: { view: true, edit: true, delete: false, ban: false, verify: false },
        content: { view: true, edit: false, delete: false, moderate: false },
        reports: { view: true, resolve: true },
        analytics: { view: false, export: false },
        settings: { view: false, edit: false },
        admins: { view: false, create: false, edit: false, delete: false }
      },
      analytics_admin: {
        users: { view: true, edit: false, delete: false, ban: false, verify: false },
        content: { view: true, edit: false, delete: false, moderate: false },
        reports: { view: true, resolve: false },
        analytics: { view: true, export: true },
        settings: { view: true, edit: false },
        admins: { view: false, create: false, edit: false, delete: false }
      }
    };
    this.permissions = rolePermissions[this.role] || rolePermissions.moderator;
  }
  this.updatedAt = new Date();
});

// Generate session token
adminSchema.methods.generateSessionToken = function() {
  this.sessionToken = crypto.randomBytes(32).toString('hex');
  this.sessionExpiry = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 hours
  return this.sessionToken;
};

// Check if locked out
adminSchema.methods.isLockedOut = function() {
  return this.lockoutUntil && this.lockoutUntil > new Date();
};

// Record login attempt
adminSchema.methods.recordLoginAttempt = function(ip, userAgent, success) {
  this.loginHistory.unshift({
    ip,
    userAgent,
    timestamp: new Date(),
    success
  });
  // Keep only last 50 login attempts
  if (this.loginHistory.length > 50) {
    this.loginHistory = this.loginHistory.slice(0, 50);
  }
  
  if (success) {
    this.failedLoginAttempts = 0;
    this.lockoutUntil = null;
    this.lastLogin = new Date();
    this.lastLoginIP = ip;
  } else {
    this.failedLoginAttempts += 1;
    // Lock out after 5 failed attempts for 30 minutes
    if (this.failedLoginAttempts >= 5) {
      this.lockoutUntil = new Date(Date.now() + 30 * 60 * 1000);
    }
  }
};

const Admin = mongoose.model('Admin', adminSchema);

export default Admin;
