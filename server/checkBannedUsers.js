import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config({ path: '.env.local' });

const checkBannedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Find all banned users
    const bannedUsers = await User.find({ isBanned: true });
    
    console.log(`🚫 Total banned users: ${bannedUsers.length}\n`);
    
    if (bannedUsers.length > 0) {
      bannedUsers.forEach((user, index) => {
        console.log(`Banned User ${index + 1}:`);
        console.log(`  ID: ${user._id}`);
        console.log(`  Username: ${user.username}`);
        console.log(`  Display Name: ${user.displayName}`);
        console.log(`  Email: ${user.email}`);
        console.log(`  Ban Reason: ${user.banReason || 'Not specified'}`);
        console.log(`  Ban Until: ${user.banUntil ? user.banUntil.toLocaleString() : 'Permanent'}`);
        console.log(`  Is Banned: ${user.isBanned}`);
        console.log('---');
      });
    } else {
      console.log('✅ No banned users found');
    }

    // Also check kane specifically
    const kane = await User.findOne({ username: 'kane' });
    if (kane) {
      console.log('\n📋 Kane\'s Account Status:');
      console.log(`  Username: ${kane.username}`);
      console.log(`  Is Banned: ${kane.isBanned}`);
      console.log(`  Ban Reason: ${kane.banReason || 'N/A'}`);
      console.log(`  Ban Until: ${kane.banUntil ? kane.banUntil.toLocaleString() : 'N/A'}`);
    }

    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

checkBannedUsers();
