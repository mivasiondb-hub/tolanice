import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import Admin from './models/Admin.js';

dotenv.config({ path: '.env.local' });

const resetAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const email = 'tolanicead@gmail.com';
    const password = '112Teamall@';

    // Find admin
    let admin = await Admin.findOne({ email: email.toLowerCase() });
    
    if (!admin) {
      console.log('Admin not found. Creating new admin...');
      const hashedPassword = await bcrypt.hash(password, 12);
      
      admin = await Admin.create({
        email: email.toLowerCase(),
        password: hashedPassword,
        displayName: 'Tolanice Admin',
        role: 'super_admin',
        isActive: true,
        failedLoginAttempts: 0,
        lockoutUntil: null
      });
      
      console.log('✅ Super admin created successfully');
    } else {
      console.log('Admin found. Resetting password and clearing lockout...');
      
      // Hash new password
      admin.password = await bcrypt.hash(password, 12);
      admin.role = 'super_admin';
      admin.isActive = true;
      admin.failedLoginAttempts = 0;
      admin.lockoutUntil = null;
      admin.sessionToken = null;
      admin.sessionExpiry = null;
      
      await admin.save();
      console.log('✅ Admin password reset and account unlocked');
    }

    console.log('\n=================================');
    console.log('Admin Credentials:');
    console.log('Email:', email);
    console.log('Password:', password);
    console.log('=================================\n');

    // Verify password works
    const testMatch = await bcrypt.compare(password, admin.password);
    console.log('Password verification test:', testMatch ? '✅ PASS' : '❌ FAIL');

    await mongoose.disconnect();
    console.log('\nDone!');
    process.exit(0);
  } catch (error) {
    console.error('Error resetting admin:', error);
    process.exit(1);
  }
};

resetAdmin();
