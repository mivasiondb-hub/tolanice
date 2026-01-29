import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import { createServer } from 'http';
import { Server } from 'socket.io';

// Import routes
import postRoutes from './routes/posts.js';
import userRoutes from './routes/users.js';
import storyRoutes from './routes/stories.js';
import uploadRoutes from './routes/upload.js';
import notificationRoutes from './routes/notifications.js';
import messageRoutes from './routes/messages.js';
import adminRoutes from './routes/admin.js';
import reportRoutes from './routes/reports.js';

dotenv.config({ path: '.env.local' });

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:8080", "http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

const PORT = process.env.PORT || 5000;

// Store online users: { userId: socketId }
const onlineUsers = new Map();

// Simple rate limiter for messages
const messageRateLimiter = new Map(); // userId -> { count, resetTime }
const MAX_MESSAGES_PER_MINUTE = 60;

const checkMessageRateLimit = (userId) => {
  const now = Date.now();
  const userLimit = messageRateLimiter.get(userId);
  
  if (!userLimit || now > userLimit.resetTime) {
    messageRateLimiter.set(userId, { count: 1, resetTime: now + 60000 });
    return true;
  }
  
  if (userLimit.count >= MAX_MESSAGES_PER_MINUTE) {
    return false;
  }
  
  userLimit.count++;
  return true;
};

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Make io accessible to routes
app.set('io', io);
app.set('onlineUsers', onlineUsers);

// Request logging middleware
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/admin/health', (req, res) => {
  res.json({ status: 'ok', message: 'Admin API is working', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('🔌 User connected:', socket.id);
  
  // User comes online
  socket.on('user_online', (userId) => {
    onlineUsers.set(userId, socket.id);
    socket.userId = userId;
    console.log(`👤 User ${userId} is online`);
    
    // Broadcast to all users that this user is online
    io.emit('user_status', { userId: userId, isOnline: true });
  });
  
  // Join a conversation room
  socket.on('join_conversation', (conversationId) => {
    socket.join(conversationId);
    console.log(`📬 User joined conversation: ${conversationId}`);
  });
  
  // Leave a conversation room
  socket.on('leave_conversation', (conversationId) => {
    socket.leave(conversationId);
  });
  
  // Send message with rate limiting
  socket.on('send_message', (data) => {
    const { conversationId, message, recipientId } = data;
    
    // Check rate limit
    if (socket.userId && !checkMessageRateLimit(socket.userId)) {
      socket.emit('rate_limited', { message: 'Too many messages. Please slow down.' });
      return;
    }
    
    // Emit to conversation room
    socket.to(conversationId).emit('new_message', message);
    
    // Also emit to recipient if they're online but not in the conversation
    const recipientSocket = onlineUsers.get(recipientId);
    if (recipientSocket) {
      io.to(recipientSocket).emit('message_notification', { conversationId, message });
      // Send delivery confirmation
      io.to(recipientSocket).emit('message_delivered', { conversationId, messageId: message._id });
    }
  });
  
  // Typing indicator
  socket.on('typing', (data) => {
    const { conversationId, userId, isTyping } = data;
    socket.to(conversationId).emit('user_typing', { userId, isTyping });
  });
  
  // Message read
  socket.on('messages_read', (data) => {
    const { conversationId, userId } = data;
    socket.to(conversationId).emit('messages_read', { conversationId, userId });
  });
  
  // Reaction
  socket.on('reaction', (data) => {
    const { conversationId, messageId, userId, emoji } = data;
    socket.to(conversationId).emit('reaction_update', { conversationId, messageId, userId, emoji });
  });
  
  // Edit message
  socket.on('edit_message', (data) => {
    const { conversationId, messageId, newText } = data;
    socket.to(conversationId).emit('message_edited', { conversationId, messageId, newText });
  });
  
  // Delete message
  socket.on('delete_message', (data) => {
    const { conversationId, messageId, forEveryone } = data;
    socket.to(conversationId).emit('message_deleted', { conversationId, messageId, forEveryone });
  });
  
  // Ping for connection quality check
  socket.on('ping', (callback) => {
    if (typeof callback === 'function') callback();
  });
  
  // Disconnect
  socket.on('disconnect', () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      console.log(`👤 User ${socket.userId} went offline`);
      io.emit('user_status', { userId: socket.userId, isOnline: false });
    }
    console.log('🔌 User disconnected:', socket.id);
  });
});

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
.then(() => {
  console.log('✅ Connected to MongoDB');
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🔌 WebSocket server ready`);
  });
})
.catch((error) => {
  console.error('❌ MongoDB connection error:', error);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

export default app;
