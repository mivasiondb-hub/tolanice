import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function checkMessages() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check conversations
    const conversations = await mongoose.connection.db.collection('conversations').find({}).toArray();
    console.log('\n📬 CONVERSATIONS:', conversations.length);
    conversations.forEach((conv, i) => {
      console.log(`\n--- Conversation ${i + 1} ---`);
      console.log('ID:', conv._id);
      console.log('Type:', conv.type);
      console.log('Participants:', conv.participants);
      console.log('Last Message:', conv.lastMessage);
      console.log('Created:', conv.createdAt);
    });

    // Check messages
    const messages = await mongoose.connection.db.collection('messages').find({}).toArray();
    console.log('\n\n💬 MESSAGES:', messages.length);
    messages.forEach((msg, i) => {
      console.log(`\n--- Message ${i + 1} ---`);
      console.log('ID:', msg._id);
      console.log('ConversationId:', msg.conversationId);
      console.log('Sender:', msg.sender);
      console.log('Text:', msg.text);
      console.log('Created:', msg.createdAt);
    });

    // Check users for reference
    const users = await mongoose.connection.db.collection('users').find({}).project({ _id: 1, username: 1, displayName: 1 }).toArray();
    console.log('\n\n👥 USERS:', users.length);
    users.forEach(u => console.log(`  - ${u._id}: ${u.displayName} (@${u.username})`));

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected');
  }
}

checkMessages();
