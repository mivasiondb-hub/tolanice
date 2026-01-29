import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Admin from './models/Admin.js';

dotenv.config({ path: '.env.local' });

const unlockAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const admin = await Admin.findOne({ email: 'tolanicead@gmail.com' });
    
    if (!admin) {
      console.log('❌ Admin not found');
      process.exit(1);
    }

    console.log('Current admin status:');
    console.log('  Failed login attempts:', admin.failedLoginAttempts);
    console.log('  Lockout until:', admin.lockoutUntil);
    console.log('  Is locked:', admin.isLockedOut());

    // Reset lockout
    admin.failedLoginAttempts = 0;
    admin.lockoutUntil = null;
    await admin.save();

    console.log('\n✅ Admin account unlocked successfully!');
    console.log('You can now login with:');
    console.log('  Email: tolanicead@gmail.com');
    console.log('  Password: 112Teamall');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

unlockAdmin();
