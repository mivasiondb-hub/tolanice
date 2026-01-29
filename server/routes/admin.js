import express from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Admin from '../models/Admin.js';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Report from '../models/Report.js';
import AuditLog from '../models/AuditLog.js';
import { adminAuth, requirePermission, requireRole } from '../middleware/adminAuth.js';

const router = express.Router();

// Helper to log admin actions
const logAction = async (admin, action, targetType, targetId, details, req) => {
  try {
    await AuditLog.create({
      admin: admin._id,
      action,
      targetType,
      targetId,
      details,
      ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown'
    });
  } catch (error) {
    console.error('Failed to log action:', error);
  }
};

// ==================== AUTH ====================

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';

    console.log('Login attempt:', { email: email.toLowerCase(), passwordLength: password?.length });

    const admin = await Admin.findOne({ email: email.toLowerCase() });
    
    if (!admin) {
      console.log('Admin not found for email:', email.toLowerCase());
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('Admin found:', { id: admin._id, email: admin.email, isActive: admin.isActive });

    if (admin.isLockedOut()) {
      const remainingTime = Math.ceil((admin.lockoutUntil - Date.now()) / 60000);
      console.log('Account locked until:', admin.lockoutUntil);
      return res.status(423).json({ 
        error: `Account locked. Try again in ${remainingTime} minutes.` 
      });
    }

    if (!admin.isActive) {
      console.log('Account is not active');
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    console.log('Comparing password...');
    const isMatch = await bcrypt.compare(password, admin.password);
    console.log('Password match:', isMatch);
    
    if (!isMatch) {
      admin.recordLoginAttempt(ip, userAgent, false);
      await admin.save();
      console.log('Password mismatch, failed attempts:', admin.failedLoginAttempts);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    admin.recordLoginAttempt(ip, userAgent, true);
    const token = admin.generateSessionToken();
    await admin.save();

    await logAction(admin, 'login', 'system', null, { ip }, req);

    console.log('Login successful, token generated');

    res.json({
      token,
      admin: {
        id: admin._id,
        email: admin.email,
        displayName: admin.displayName,
        role: admin.role,
        permissions: admin.permissions
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/auth/logout', adminAuth, async (req, res) => {
  try {
    await logAction(req.admin, 'logout', 'system', null, {}, req);
    req.admin.sessionToken = null;
    req.admin.sessionExpiry = null;
    await req.admin.save();
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

router.get('/auth/me', adminAuth, async (req, res) => {
  res.json({
    id: req.admin._id,
    email: req.admin.email,
    displayName: req.admin.displayName,
    role: req.admin.role,
    permissions: req.admin.permissions,
    twoFactorEnabled: req.admin.twoFactorEnabled
  });
});

// ==================== DASHBOARD ====================

router.get('/dashboard/stats', adminAuth, async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalUsers, newUsersToday, newUsersWeek, totalPosts, newPostsToday, pendingReports, totalReports] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: today } }),
      User.countDocuments({ createdAt: { $gte: thisWeek } }),
      Post.countDocuments(),
      Post.countDocuments({ createdAt: { $gte: today } }),
      Report.countDocuments({ status: 'pending' }),
      Report.countDocuments()
    ]);

    const userGrowth = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);
      const count = await User.countDocuments({ createdAt: { $gte: date, $lt: nextDate } });
      userGrowth.push({ date: date.toISOString().split('T')[0], count });
    }

    res.json({
      users: { total: totalUsers, today: newUsersToday, week: newUsersWeek },
      posts: { total: totalPosts, today: newPostsToday },
      reports: { pending: pendingReports, total: totalReports },
      charts: { userGrowth }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ==================== USERS ====================

router.get('/users', adminAuth, requirePermission('users', 'view'), async (req, res) => {
  try {
    const { page = 1, limit = 20, search, sort = '-createdAt' } = req.query;
    const query = {};
    
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { displayName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password -sessionToken')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.get('/users/:id', adminAuth, requirePermission('users', 'view'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -sessionToken');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const postCount = await Post.countDocuments({ user: user._id });
    await logAction(req.admin, 'user_view', 'user', user._id, {}, req);
    res.json({ ...user.toObject(), postCount });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

router.patch('/users/:id', adminAuth, requirePermission('users', 'edit'), async (req, res) => {
  try {
    const { displayName, bio, isVerified } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { displayName, bio, isVerified },
      { new: true }
    ).select('-password -sessionToken');

    await logAction(req.admin, 'user_edit', 'user', user._id, req.body, req);
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

router.delete('/users/:id', adminAuth, requirePermission('users', 'delete'), async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    await Post.deleteMany({ user: user._id });
    await logAction(req.admin, 'user_delete', 'user', req.params.id, { username: user.username }, req);
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

router.post('/users/:id/ban', adminAuth, requirePermission('users', 'ban'), async (req, res) => {
  try {
    const { reason, duration } = req.body;
    const banUntil = duration ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000) : null;
    
    // Fast database update
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { 
        isBanned: true, 
        banReason: reason, 
        banUntil: banUntil 
      },
      { new: true, runValidators: false }
    ).select('-password -sessionToken').lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Send response immediately - don't wait for notification/logging
    res.json(user);

    // Create notification and log in background (non-blocking)
    setImmediate(async () => {
      try {
        const Notification = mongoose.model('Notification');
        await Notification.create({
          user: user._id,
          type: 'system',
          title: 'Account Suspended',
          message: banUntil 
            ? `Your account has been suspended until ${banUntil.toLocaleDateString()}. Reason: ${reason}`
            : `Your account has been permanently suspended. Reason: ${reason}`,
          read: false
        });
      } catch (notifError) {
        console.error('Failed to create ban notification:', notifError.message);
      }

      try {
        await logAction(req.admin, 'user_ban', 'user', user._id, { reason, duration }, req);
      } catch (logError) {
        console.error('Failed to log ban action:', logError.message);
      }
    });
  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({ error: 'Failed to ban user', details: error.message });
  }
});

router.post('/users/:id/unban', adminAuth, requirePermission('users', 'ban'), async (req, res) => {
  try {
    // Fast database update
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: false, banReason: null, banUntil: null },
      { new: true, runValidators: false }
    ).select('-password -sessionToken').lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Send response immediately - don't wait for notification/logging
    res.json(user);

    // Create notification and log in background (non-blocking)
    setImmediate(async () => {
      try {
        const Notification = mongoose.model('Notification');
        await Notification.create({
          user: user._id,
          type: 'system',
          title: 'Account Restored',
          message: 'Your account has been restored. You can now use all features again.',
          read: false
        });
      } catch (notifError) {
        console.error('Failed to create unban notification:', notifError.message);
      }

      try {
        await logAction(req.admin, 'user_unban', 'user', user._id, {}, req);
      } catch (logError) {
        console.error('Failed to log unban action:', logError.message);
      }
    });
  } catch (error) {
    console.error('Unban user error:', error);
    res.status(500).json({ error: 'Failed to unban user', details: error.message });
  }
});

router.post('/users/:id/verify', adminAuth, requirePermission('users', 'verify'), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isVerified: true },
      { new: true }
    ).select('-password');

    await logAction(req.admin, 'user_verify', 'user', user._id, {}, req);
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to verify user' });
  }
});

router.post('/users/:id/warn', adminAuth, requirePermission('users', 'edit'), async (req, res) => {
  try {
    const { message } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $push: { warnings: { message, issuedBy: req.admin._id, issuedAt: new Date() } } },
      { new: true }
    ).select('-password');

    await logAction(req.admin, 'user_warn', 'user', user._id, { message }, req);
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to warn user' });
  }
});

// ==================== POSTS/CONTENT ====================

router.get('/posts', adminAuth, requirePermission('content', 'view'), async (req, res) => {
  try {
    const { page = 1, limit = 20, search, type, sort = '-createdAt' } = req.query;
    
    const query = {};
    if (type) query.type = type;
    if (search) {
      query.$or = [
        { caption: { $regex: search, $options: 'i' } },
        { hashtags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const posts = await Post.find(query)
      .populate('user', 'username displayName avatar')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Post.countDocuments(query);

    res.json({
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Posts fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

router.delete('/posts/:id', adminAuth, requirePermission('content', 'delete'), async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    await logAction(req.admin, 'post_delete', 'post', post._id, { userId: post.user }, req);
    await Post.findByIdAndDelete(req.params.id);

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

// ==================== REPORTS ====================

router.get('/reports', adminAuth, requirePermission('reports', 'view'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status, priority, type, sort = '-createdAt' } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (type) query.reportType = type; // Changed from 'type' to 'reportType'

    const reports = await Report.find(query)
      .populate('reporter', 'username displayName avatar email')
      .populate('reportedContent') // Dynamic population based on contentModel
      .populate('resolution.resolvedBy', 'displayName')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Report.countDocuments(query);

    res.json({
      reports,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin reports fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch reports', details: error.message });
  }
});

router.patch('/reports/:id/resolve', adminAuth, requirePermission('reports', 'resolve'), async (req, res) => {
  try {
    const { action, notes } = req.body;

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      {
        status: 'resolved',
        resolution: {
          action,
          notes,
          resolvedBy: req.admin._id,
          resolvedAt: new Date()
        }
      },
      { new: true }
    ).populate('reporter').populate('reportedContent');

    await logAction(req.admin, 'report_resolve', 'report', report._id, { action, notes }, req);

    res.json(report);
  } catch (error) {
    console.error('Resolve report error:', error);
    res.status(500).json({ error: 'Failed to resolve report', details: error.message });
  }
});

router.patch('/reports/:id/dismiss', adminAuth, requirePermission('reports', 'resolve'), async (req, res) => {
  try {
    const { notes } = req.body;

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      {
        status: 'dismissed',
        resolution: {
          action: 'no_action',
          notes,
          resolvedBy: req.admin._id,
          resolvedAt: new Date()
        }
      },
      { new: true }
    ).populate('reporter').populate('reportedContent');

    await logAction(req.admin, 'report_dismiss', 'report', report._id, { notes }, req);

    res.json(report);
  } catch (error) {
    console.error('Dismiss report error:', error);
    res.status(500).json({ error: 'Failed to dismiss report', details: error.message });
  }
});

// Reply to a report (for contact messages)
router.patch('/reports/:id/reply', adminAuth, requirePermission('reports', 'resolve'), async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Reply message is required' });
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      {
        adminReply: {
          message,
          repliedBy: req.admin._id,
          repliedAt: new Date()
        },
        status: 'resolved' // Mark as resolved when admin replies
      },
      { new: true }
    ).populate('reporter', 'username displayName email')
      .populate('adminReply.repliedBy', 'displayName');

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    await logAction(req.admin, 'report_reply', 'report', report._id, { message }, req);

    res.json(report);
  } catch (error) {
    console.error('Reply error:', error);
    res.status(500).json({ error: 'Failed to send reply' });
  }
});

// ==================== ADMIN MANAGEMENT ====================

router.get('/admins', adminAuth, requirePermission('admins', 'view'), async (req, res) => {
  try {
    const admins = await Admin.find()
      .select('-password -sessionToken -twoFactorSecret')
      .sort('-createdAt');

    res.json(admins);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch admins' });
  }
});

router.post('/admins', adminAuth, requirePermission('admins', 'create'), async (req, res) => {
  try {
    const { email, password, displayName, role } = req.body;

    const existing = await Admin.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    
    const admin = new Admin({
      email: email.toLowerCase(),
      password: hashedPassword,
      displayName,
      role,
      createdBy: req.admin._id
    });

    await admin.save();
    await logAction(req.admin, 'admin_create', 'admin', admin._id, { email, role }, req);

    res.status(201).json({
      id: admin._id,
      email: admin.email,
      displayName: admin.displayName,
      role: admin.role
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create admin' });
  }
});

router.delete('/admins/:id', adminAuth, requireRole('super_admin'), async (req, res) => {
  try {
    if (req.params.id === req.admin._id.toString()) {
      return res.status(400).json({ error: 'Cannot delete yourself' });
    }

    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    await logAction(req.admin, 'admin_delete', 'admin', admin._id, { email: admin.email }, req);
    await Admin.findByIdAndDelete(req.params.id);

    res.json({ message: 'Admin deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete admin' });
  }
});

// ==================== AUDIT LOGS ====================

router.get('/audit-logs', adminAuth, requireRole('super_admin'), async (req, res) => {
  try {
    const { page = 1, limit = 50, action, adminId } = req.query;
    
    const query = {};
    if (action) query.action = action;
    if (adminId) query.admin = adminId;

    const logs = await AuditLog.find(query)
      .populate('admin', 'displayName email')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await AuditLog.countDocuments(query);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

export default router;
