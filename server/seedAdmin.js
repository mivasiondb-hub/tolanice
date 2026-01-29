import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import Admin from './models/Admin.js';

dotenv.config({ path: '.env.local' });

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const existingAdmin = await Admin.findOne({ email: 'tolanicead@gmail.com' });
    
    if (existingAdmin) {
      console.log('Admin already exists. Updating password...');
      existingAdmin.password = await bcrypt.hash('112Teamall', 12);
      existingAdmin.role = 'super_admin';
      existingAdmin.isActive = true;
      await existingAdmin.save();
      console.log('Admin password updated successfully');
    } else {
      const hashedPassword = await bcrypt.hash('112Teamall', 12);
      
      await Admin.create({
        email: 'tolanicead@gmail.com',
        password: hashedPassword,
        displayName: 'Tolanice Admin',
        role: 'super_admin',
        isActive: true
      });
      
      console.log('Super admin created successfully');
      console.log('Email: tolanicead@gmail.com');
      console.log('Password: 112Teamall');
    }

    await mongoose.disconnect();
    console.log('Done');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();
