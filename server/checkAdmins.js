import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Admin from './models/Admin.js';

dotenv.config({ path: '.env.local' });

const checkAdmins = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const admins = await Admin.find({});
    console.log(`\n📊 Total admins in database: ${admins.length}\n`);
    
    if (admins.length > 0) {
      admins.forEach((admin, index) => {
        console.log(`Admin ${index + 1}:`);
        console.log(`  ID: ${admin._id}`);
        console.log(`  Email: ${admin.email}`);
        console.log(`  Display Name: ${admin.displayName}`);
        console.log(`  Role: ${admin.role}`);
        console.log(`  Is Active: ${admin.isActive}`);
        console.log(`  Created: ${admin.createdAt}`);
        console.log('---');
      });
    } else {
      console.log('❌ No admins found in database!');
      console.log('\n💡 Run "node server/seedAdmin.js" to create an admin account');
    }

    await mongoose.connection.close();
    console.log('\n👋 Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

checkAdmins();
