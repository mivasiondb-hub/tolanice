import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config({ path: '.env.local' });

async function directUnban() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // The user ID from the error
    const userId = '6961290e8d7822ecd28cb198';
    
    console.log('🔍 Finding user:', userId);
    const user = await User.findById(userId);
    
    if (!user) {
      console.log('❌ User not found');
      process.exit(1);
    }

    console.log('\n📋 User before unban:');
    console.log('Username:', user.username);
    console.log('Display Name:', user.displayName);
    console.log('Is Banned:', user.isBanned);
    console.log('Ban Reason:', user.banReason);
    console.log('Ban Until:', user.banUntil);

    console.log('\n🔧 Attempting to unban...');
    
    // Try the same update that the API does
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { isBanned: false, banReason: null, banUntil: null },
      { new: true, runValidators: false }
    ).select('-password -sessionToken');

    if (!updatedUser) {
      console.log('❌ Update failed - user not found');
      process.exit(1);
    }

    console.log('\n✅ User after unban:');
    console.log('Username:', updatedUser.username);
    console.log('Is Banned:', updatedUser.isBanned);
    console.log('Ban Reason:', updatedUser.banReason);
    console.log('Ban Until:', updatedUser.banUntil);

    console.log('\n✅ SUCCESS! User has been unbanned.');
    console.log('Try refreshing the admin panel to see the change.');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ ERROR:', error);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  }
}

directUnban();
