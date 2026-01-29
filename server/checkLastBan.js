import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config({ path: '.env.local' });

async function checkLastBan() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // The user ID from the error
    const userId = '694c2298582a1fe2ddf4f953';
    
    console.log('🔍 Checking user:', userId);
    const user = await User.findById(userId);
    
    if (!user) {
      console.log('❌ User not found');
      process.exit(1);
    }

    console.log('\n📋 User Status:');
    console.log('Username:', user.username);
    console.log('Display Name:', user.displayName);
    console.log('Is Banned:', user.isBanned);
    console.log('Ban Reason:', user.banReason);
    console.log('Ban Until:', user.banUntil);

    if (user.isBanned) {
      console.log('\n✅ USER IS BANNED');
      console.log('The ban worked! The 500 error is likely from notification creation.');
      console.log('\n💡 Solution: Restart the server to fix the notification issue.');
    } else {
      console.log('\n❌ USER IS NOT BANNED');
      console.log('The ban did not work. Server needs to be restarted.');
    }

    process.exit(0);
  } catch (error) {
    console.error('\n❌ ERROR:', error);
    process.exit(1);
  }
}

checkLastBan();
