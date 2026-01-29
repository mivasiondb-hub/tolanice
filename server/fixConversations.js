import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function fixConversations() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    
    // 1. Update all conversations without type to have type: 'direct'
    const updateResult = await db.collection('conversations').updateMany(
      { type: { $exists: false } },
      { $set: { type: 'direct' } }
    );
    console.log(`\n✅ Updated ${updateResult.modifiedCount} conversations to have type: 'direct'`);

    // 2. Find and merge duplicate conversations
    const conversations = await db.collection('conversations').find({}).toArray();
    console.log(`\n📬 Total conversations: ${conversations.length}`);
    
    // Group by participant pairs
    const groups = {};
    conversations.forEach(conv => {
      const key = conv.participants.map(p => p.toString()).sort().join('-');
      if (!groups[key]) groups[key] = [];
      groups[key].push(conv);
    });

    // Merge duplicates
    for (const [key, convs] of Object.entries(groups)) {
      if (convs.length > 1) {
        console.log(`\n🔄 Found ${convs.length} duplicate conversations for participants: ${key}`);
        
        // Keep the oldest one, merge messages into it
        convs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        const keepConv = convs[0];
        const deleteConvs = convs.slice(1);
        
        console.log(`   Keeping conversation: ${keepConv._id}`);
        
        for (const delConv of deleteConvs) {
          // Move messages from duplicate to main conversation
          const moveResult = await db.collection('messages').updateMany(
            { conversationId: delConv._id },
            { $set: { conversationId: keepConv._id } }
          );
          console.log(`   Moved ${moveResult.modifiedCount} messages from ${delConv._id}`);
          
          // Update lastMessage if the duplicate has a newer one
          if (delConv.lastMessage?.createdAt > keepConv.lastMessage?.createdAt) {
            await db.collection('conversations').updateOne(
              { _id: keepConv._id },
              { $set: { lastMessage: delConv.lastMessage } }
            );
            console.log(`   Updated lastMessage to newer one`);
          }
          
          // Merge unread counts
          if (delConv.unreadCount) {
            for (const [userId, count] of Object.entries(delConv.unreadCount)) {
              const currentCount = keepConv.unreadCount?.[userId] || 0;
              await db.collection('conversations').updateOne(
                { _id: keepConv._id },
                { $set: { [`unreadCount.${userId}`]: currentCount + count } }
              );
            }
          }
          
          // Delete duplicate conversation
          await db.collection('conversations').deleteOne({ _id: delConv._id });
          console.log(`   Deleted duplicate conversation: ${delConv._id}`);
        }
      }
    }

    // Verify final state
    const finalConvs = await db.collection('conversations').find({}).toArray();
    const finalMsgs = await db.collection('messages').find({}).toArray();
    console.log(`\n✅ Final state: ${finalConvs.length} conversations, ${finalMsgs.length} messages`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected');
  }
}

fixConversations();
