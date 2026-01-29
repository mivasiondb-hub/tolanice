import express from 'express';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import mongoose from 'mongoose';

const router = express.Router();

// ============ CONVERSATIONS ============

// Get all conversations for a user
router.get('/conversations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    
    // Use lean() to get plain objects and avoid schema issues
    const conversations = await Conversation.find({
      participants: new mongoose.Types.ObjectId(userId)
    })
    .populate('participants', 'displayName username avatar isOnline lastSeen')
    .sort({ updatedAt: -1 })
    .lean();
    
    const formatted = conversations.map(conv => {
      try {
        // For direct chats, find the OTHER user (not the current user)
        const otherUsers = (conv.participants || []).filter(p => p && p._id && p._id.toString() !== userId);
        const otherUser = otherUsers[0] || {};
        
        // Handle unreadCount which might be an object or Map
        let unreadCount = 0;
        if (conv.unreadCount) {
          if (typeof conv.unreadCount.get === 'function') {
            unreadCount = conv.unreadCount.get(userId) || 0;
          } else if (typeof conv.unreadCount === 'object') {
            unreadCount = conv.unreadCount[userId] || 0;
          }
        }
        
        // Determine conversation type (default to 'direct' for old conversations)
        const convType = conv.type || 'direct';
        const isGroup = convType === 'group';
        
        return {
          _id: conv._id,
          type: convType,
          name: isGroup ? conv.name : (otherUser.displayName || 'User'),
          avatar: isGroup ? conv.avatar : (otherUser.avatar || '/defaultprofile.jpg'),
          recipientId: !isGroup && otherUser._id ? otherUser._id.toString() : null,
          recipientName: otherUser.displayName || 'User',
          recipientUsername: otherUser.username || 'user',
          recipientAvatar: otherUser.avatar || '/defaultprofile.jpg',
          isOnline: otherUser.isOnline || false,
          lastSeen: otherUser.lastSeen || null,
          participants: isGroup ? conv.participants : undefined,
          lastMessage: conv.lastMessage?.text || '',
          lastMessageTime: conv.lastMessage?.createdAt || conv.updatedAt,
          lastMessageSender: conv.lastMessage?.sender ? conv.lastMessage.sender.toString() : null,
          unreadCount,
          theme: conv.theme || 'default',
          updatedAt: conv.updatedAt
        };
      } catch (mapError) {
        console.error('Error mapping conversation:', conv._id, mapError);
        return null;
      }
    }).filter(Boolean);
    
    res.json(formatted);
  } catch (error) {
    console.error('Error fetching conversations:', error.message);
    res.status(500).json({ error: 'Failed to fetch conversations', details: error.message });
  }
});

// Get or create direct conversation
router.post('/conversations', async (req, res) => {
  try {
    const { userId, recipientId } = req.body;
    const conversation = await Conversation.findOrCreate(userId, recipientId);
    await conversation.populate('participants', 'displayName username avatar isOnline');
    const otherUser = conversation.participants.find(p => p._id.toString() !== userId);
    
    res.json({
      _id: conversation._id,
      type: 'direct',
      recipientId: otherUser?._id,
      recipientName: otherUser?.displayName,
      recipientUsername: otherUser?.username,
      recipientAvatar: otherUser?.avatar,
      isOnline: otherUser?.isOnline || false,
      theme: conversation.theme
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ error: 'Failed to create conversation' });
  }
});

// Create group conversation
router.post('/conversations/group', async (req, res) => {
  try {
    const { name, adminId, participantIds, avatar } = req.body;
    if (!name || !adminId || !participantIds?.length) {
      return res.status(400).json({ error: 'Name, admin, and participants required' });
    }
    const conversation = await Conversation.createGroup(name, adminId, participantIds, avatar);
    await conversation.populate('participants', 'displayName username avatar isOnline');
    res.json(conversation);
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// Update conversation theme
router.put('/conversations/:conversationId/theme', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { theme, customTheme } = req.body;
    const update = {};
    if (theme) update.theme = theme;
    if (customTheme) update.customTheme = customTheme;
    
    const conversation = await Conversation.findByIdAndUpdate(conversationId, update, { new: true });
    res.json({ success: true, theme: conversation.theme, customTheme: conversation.customTheme });
  } catch (error) {
    console.error('Error updating theme:', error);
    res.status(500).json({ error: 'Failed to update theme' });
  }
});

// Delete conversation
router.delete('/conversations/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    await Message.deleteMany({ conversationId });
    await Conversation.findByIdAndDelete(conversationId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting conversation:', error);
    res.status(500).json({ error: 'Failed to delete conversation' });
  }
});

// ============ MESSAGES ============

// Get messages for a conversation
router.get('/conversations/:conversationId/messages', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50, userId } = req.query;
    
    const query = { conversationId, deletedForEveryone: false };
    if (userId) query.deletedFor = { $ne: userId };
    
    const messages = await Message.find(query)
      .populate('sender', 'displayName username avatar')
      .populate({ path: 'replyTo', populate: { path: 'sender', select: 'displayName username avatar' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    res.json(messages.reverse());
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Search messages
router.get('/conversations/:conversationId/search', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { q } = req.query;
    if (!q) return res.json([]);
    
    const messages = await Message.find({
      conversationId,
      text: { $regex: q, $options: 'i' },
      deletedForEveryone: false
    })
    .populate('sender', 'displayName username avatar')
    .sort({ createdAt: -1 })
    .limit(50);
    
    res.json(messages);
  } catch (error) {
    console.error('Error searching messages:', error);
    res.status(500).json({ error: 'Failed to search messages' });
  }
});

// Send a message
router.post('/send', async (req, res) => {
  try {
    const { senderId, recipientId, conversationId, text, image, video, voiceMessage, gif, file, replyTo, messageType = 'text' } = req.body;
    
    if (!text && !image && !video && !voiceMessage && !gif && !file) {
      return res.status(400).json({ error: 'Message content required' });
    }
    
    let conversation;
    if (conversationId) {
      conversation = await Conversation.findById(conversationId);
    } else if (recipientId) {
      conversation = await Conversation.findOrCreate(senderId, recipientId);
    } else {
      return res.status(400).json({ error: 'Conversation or recipient required' });
    }
    
    const message = await Message.create({
      conversationId: conversation._id,
      sender: senderId,
      text: text || '',
      image, video, voiceMessage, gif, file,
      messageType,
      replyTo: replyTo || null,
      status: 'sent'
    });
    
    // Update conversation
    conversation.lastMessage = {
      text: text || (image ? '📷 Photo' : video ? '🎥 Video' : voiceMessage ? '🎤 Voice' : gif ? 'GIF' : file ? '📎 File' : ''),
      sender: senderId,
      createdAt: message.createdAt
    };
    
    // Increment unread for all participants except sender
    conversation.participants.forEach(p => {
      if (p.toString() !== senderId) {
        const current = conversation.unreadCount?.get(p.toString()) || 0;
        conversation.unreadCount.set(p.toString(), current + 1);
      }
    });
    
    await conversation.save();
    await message.populate('sender', 'displayName username avatar');
    if (replyTo) await message.populate({ path: 'replyTo', populate: { path: 'sender', select: 'displayName username' } });
    
    res.json({ ...message.toObject(), conversationId: conversation._id });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Forward message
router.post('/forward', async (req, res) => {
  try {
    const { messageId, senderId, targetConversationIds } = req.body;
    
    const originalMessage = await Message.findById(messageId).populate('sender', 'displayName');
    if (!originalMessage) return res.status(404).json({ error: 'Message not found' });
    
    const forwardedMessages = [];
    
    for (const convId of targetConversationIds) {
      const conversation = await Conversation.findById(convId);
      if (!conversation) continue;
      
      const newMessage = await Message.create({
        conversationId: convId,
        sender: senderId,
        text: originalMessage.text,
        image: originalMessage.image,
        video: originalMessage.video,
        gif: originalMessage.gif,
        file: originalMessage.file,
        messageType: 'forwarded',
        forwardedFrom: {
          messageId: originalMessage._id,
          senderName: originalMessage.sender.displayName
        },
        status: 'sent'
      });
      
      conversation.lastMessage = {
        text: `Forwarded: ${originalMessage.text || 'Media'}`,
        sender: senderId,
        createdAt: newMessage.createdAt
      };
      await conversation.save();
      
      await newMessage.populate('sender', 'displayName username avatar');
      forwardedMessages.push(newMessage);
    }
    
    res.json(forwardedMessages);
  } catch (error) {
    console.error('Error forwarding message:', error);
    res.status(500).json({ error: 'Failed to forward message' });
  }
});

// Edit message
router.put('/messages/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { text, userId } = req.body;
    
    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.sender.toString() !== userId) return res.status(403).json({ error: 'Not authorized' });
    
    message.text = text;
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();
    await message.populate('sender', 'displayName username avatar');
    
    res.json(message);
  } catch (error) {
    console.error('Error editing message:', error);
    res.status(500).json({ error: 'Failed to edit message' });
  }
});

// Delete message
router.delete('/messages/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId, forEveryone } = req.body;
    
    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    
    if (forEveryone && message.sender.toString() === userId) {
      message.deletedForEveryone = true;
      message.text = 'This message was deleted';
    } else {
      if (!message.deletedFor.includes(userId)) {
        message.deletedFor.push(userId);
      }
    }
    
    await message.save();
    res.json({ success: true, deletedForEveryone: message.deletedForEveryone });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

// Add reaction
router.post('/messages/:messageId/reactions', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId, emoji } = req.body;
    
    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    
    // Remove existing reaction from this user
    message.reactions = message.reactions.filter(r => r.userId.toString() !== userId);
    // Add new reaction
    message.reactions.push({ userId, emoji });
    
    await message.save();
    res.json({ success: true, reactions: message.reactions });
  } catch (error) {
    console.error('Error adding reaction:', error);
    res.status(500).json({ error: 'Failed to add reaction' });
  }
});

// Remove reaction
router.delete('/messages/:messageId/reactions', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.body;
    
    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    
    message.reactions = message.reactions.filter(r => r.userId.toString() !== userId);
    await message.save();
    
    res.json({ success: true, reactions: message.reactions });
  } catch (error) {
    console.error('Error removing reaction:', error);
    res.status(500).json({ error: 'Failed to remove reaction' });
  }
});

// Mark messages as read
router.post('/read', async (req, res) => {
  try {
    const { conversationId, userId } = req.body;
    
    await Message.updateMany(
      { conversationId, sender: { $ne: userId }, status: { $ne: 'read' } },
      { status: 'read', readAt: new Date() }
    );
    
    await Conversation.findByIdAndUpdate(conversationId, { [`unreadCount.${userId}`]: 0 });
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking as read:', error);
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

// Get unread count
router.get('/unread-count/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    
    const conversations = await Conversation.find({ participants: new mongoose.Types.ObjectId(userId) });
    let totalUnread = 0;
    conversations.forEach(conv => { totalUnread += conv.unreadCount?.get(userId) || 0; });
    
    res.json({ unreadCount: totalUnread });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
});

export default router;
