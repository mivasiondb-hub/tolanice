import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config({ path: '.env.local' });

async function testBanSystem() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Find a test user (Kane)
    const testUser = await User.findOne({ username: 'kane' });
    
    if (!testUser) {
      console.log('❌ Test user "kane" not found');
      console.log('Please create a user with username "kane" first');
      process.exit(1);
    }

    console.log('📋 Current User Status:');
    console.log('Username:', testUser.username);
    console.log('Display Name:', testUser.displayName);
    console.log('Is Banned:', testUser.isBanned);
    console.log('Ban Reason:', testUser.banReason || 'N/A');
    console.log('Ban Until:', testUser.banUntil || 'N/A');
    console.log('\n');

    // Check if ban fields exist in schema
    console.log('✅ Ban System Schema Check:');
    console.log('- isBanned field exists:', 'isBanned' in testUser.toObject());
    console.log('- banReason field exists:', 'banReason' in testUser.toObject());
    console.log('- banUntil field exists:', 'banUntil' in testUser.toObject());
    console.log('\n');

    if (testUser.isBanned) {
      console.log('🚫 User is currently BANNED');
      console.log('To test unban, use the admin panel or run:');
      console.log('node server/unbanUser.js kane');
    } else {
      console.log('✅ User is currently NOT BANNED');
      console.log('To test ban, use the admin panel at:');
      console.log('http://localhost:3000/tola1');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testBanSystem();
