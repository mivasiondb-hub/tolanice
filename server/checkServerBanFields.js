import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config({ path: '.env.local' });

async function checkBanFields() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Check the User schema
    const userSchema = User.schema;
    const paths = userSchema.paths;

    console.log('📋 Checking User Model Schema:\n');
    
    const banFields = ['isBanned', 'banReason', 'banUntil', 'isVerified'];
    
    banFields.forEach(field => {
      if (paths[field]) {
        console.log(`✅ ${field}: EXISTS (Type: ${paths[field].instance})`);
      } else {
        console.log(`❌ ${field}: MISSING`);
      }
    });

    console.log('\n📊 Testing with actual user data:\n');

    // Find a user to test
    const testUser = await User.findOne();
    
    if (testUser) {
      const userObj = testUser.toObject();
      console.log('User ID:', testUser._id);
      console.log('Username:', testUser.username);
      console.log('Has isBanned field:', 'isBanned' in userObj);
      console.log('Has banReason field:', 'banReason' in userObj);
      console.log('Has banUntil field:', 'banUntil' in userObj);
      console.log('Has isVerified field:', 'isVerified' in userObj);
      
      console.log('\n📝 Current values:');
      console.log('isBanned:', testUser.isBanned);
      console.log('banReason:', testUser.banReason);
      console.log('banUntil:', testUser.banUntil);
      console.log('isVerified:', testUser.isVerified);
    } else {
      console.log('No users found in database');
    }

    console.log('\n' + '='.repeat(50));
    console.log('🔍 DIAGNOSIS:');
    console.log('='.repeat(50));
    
    const allFieldsExist = banFields.every(field => paths[field]);
    
    if (allFieldsExist) {
      console.log('✅ All ban fields exist in schema');
      console.log('✅ Server should be able to ban/unban users');
      console.log('\nIf you\'re still getting 500 errors:');
      console.log('1. Check server console for actual error message');
      console.log('2. Verify admin authentication is working');
      console.log('3. Check if User.findByIdAndUpdate is working');
    } else {
      console.log('❌ Ban fields are MISSING from schema');
      console.log('⚠️  SERVER RESTART REQUIRED!');
      console.log('\n🔧 To fix:');
      console.log('1. Stop the server (Ctrl+C)');
      console.log('2. Restart: npm run server');
      console.log('3. Try ban/unban again');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkBanFields();
