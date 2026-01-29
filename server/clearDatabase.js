import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Post from './models/Post.js';
import Story from './models/Story.js';

dotenv.config({ path: '.env.local' });

const clearDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete all documents
    await User.deleteMany({});
    await Post.deleteMany({});
    await Story.deleteMany({});

    console.log('🗑️  All data cleared from database!');
    console.log('✅ Database is now empty and ready for real user data');

    await mongoose.connection.close();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error clearing database:', error);
    process.exit(1);
  }
};

clearDatabase();
