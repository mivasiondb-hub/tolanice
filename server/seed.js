import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Post from './models/Post.js';
import Story from './models/Story.js';

dotenv.config({ path: '.env.local' });

const sampleUsers = [
  {
    username: 'sophia.lens',
    displayName: 'Sophia Anderson',
    email: 'sophia@example.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop&q=80',
    bio: 'Photographer & Visual Artist 📸 Capturing moments that tell stories. Based in NYC. Available for collaborations ✨',
    isOnline: true,
  },
  {
    username: 'marco.travels',
    displayName: 'Marco Rivera',
    email: 'marco@example.com',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop&q=80',
    bio: 'World traveler 🌍 Adventure seeker ⛰️ Living life one destination at a time',
    isOnline: false,
  },
  {
    username: 'urban.lens',
    displayName: 'Emma Thompson',
    email: 'emma@example.com',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&auto=format&fit=crop&q=80',
    bio: 'Urban photographer 🏙️ NYC based 🗽 Capturing the city that never sleeps',
    isOnline: true,
  },
  {
    username: 'alex.m',
    displayName: 'Alex Martinez',
    email: 'alex@example.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop&q=80',
    bio: 'Tech enthusiast 💻 Coffee lover ☕ Always learning something new',
    isOnline: false,
  },
];

const samplePosts = [
  {
    mediaUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
    caption: 'Golden hour magic ✨ Chasing light and dreams in the city that never sleeps #photography #goldenhour #portraits',
    location: 'New York City',
    music: { title: 'Original Sound', artist: 'sophia.lens' },
    hashtags: ['photography', 'goldenhour', 'portraits'],
    type: 'image',
    views: 24500,
  },
  {
    mediaUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&auto=format&fit=crop&q=80',
    caption: 'Adventures in the Swiss Alps 🏔️ The views never get old!',
    location: 'Zermatt, Switzerland',
    hashtags: ['travel', 'mountains', 'adventure'],
    type: 'image',
    views: 12400,
  },
  {
    mediaUrl: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&auto=format&fit=crop&q=80',
    caption: 'City lights and late nights 🌃 NYC never disappoints',
    location: 'New York City',
    hashtags: ['nyc', 'cityscape', 'nightphotography'],
    type: 'image',
    views: 8900,
  },
  {
    mediaUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&auto=format&fit=crop&q=80',
    caption: 'Nature at its finest 🌲 Finding peace in the wilderness',
    location: 'Pacific Northwest',
    hashtags: ['nature', 'forest', 'peaceful'],
    type: 'image',
    views: 15600,
  },
  {
    mediaUrl: 'https://images.unsplash.com/photo-1426604966848-d7adac402bff?w=800&auto=format&fit=crop&q=80',
    caption: 'Breathtaking mountain views 🏔️ This is where I feel most alive',
    location: 'Rocky Mountains',
    hashtags: ['mountains', 'hiking', 'adventure'],
    type: 'image',
    views: 11200,
  },
];

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Post.deleteMany({});
    await Story.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create users
    const createdUsers = await User.insertMany(sampleUsers);
    console.log(`👥 Created ${createdUsers.length} users`);

    // Create followers/following relationships
    const sophia = createdUsers[0];
    const marco = createdUsers[1];
    const emma = createdUsers[2];
    const alex = createdUsers[3];

    sophia.followers = [marco._id, emma._id, alex._id];
    sophia.following = [marco._id, emma._id];
    await sophia.save();

    marco.followers = [sophia._id, emma._id];
    marco.following = [sophia._id, alex._id];
    await marco.save();

    emma.followers = [sophia._id, marco._id];
    emma.following = [sophia._id];
    await emma.save();

    alex.followers = [sophia._id];
    alex.following = [sophia._id, marco._id];
    await alex.save();

    console.log('🔗 Created follower relationships');

    // Create posts
    const postsWithUsers = samplePosts.map((post, index) => ({
      ...post,
      user: createdUsers[index % createdUsers.length]._id,
      likes: [
        createdUsers[(index + 1) % createdUsers.length]._id,
        createdUsers[(index + 2) % createdUsers.length]._id,
      ],
      comments: [
        {
          user: createdUsers[(index + 1) % createdUsers.length]._id,
          text: 'Amazing shot! 😍',
          createdAt: new Date(),
        },
        {
          user: createdUsers[(index + 2) % createdUsers.length]._id,
          text: 'Love this! Where is this?',
          createdAt: new Date(),
        },
      ],
      shares: Math.floor(Math.random() * 100) + 50,
    }));

    const createdPosts = await Post.insertMany(postsWithUsers);
    console.log(`📝 Created ${createdPosts.length} posts`);

    // Create some stories
    const stories = [
      {
        user: sophia._id,
        mediaUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
        type: 'image',
        caption: 'Behind the scenes 📸',
      },
      {
        user: marco._id,
        mediaUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&auto=format&fit=crop&q=80',
        type: 'image',
        caption: 'Mountain vibes 🏔️',
      },
      {
        user: emma._id,
        mediaUrl: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=400&auto=format&fit=crop&q=80',
        type: 'image',
        caption: 'NYC nights ✨',
      },
    ];

    const createdStories = await Story.insertMany(stories);
    console.log(`📱 Created ${createdStories.length} stories`);

    console.log('✅ Database seeded successfully!');
    console.log('\n📊 Summary:');
    console.log(`   Users: ${createdUsers.length}`);
    console.log(`   Posts: ${createdPosts.length}`);
    console.log(`   Stories: ${createdStories.length}`);
    console.log('\n🎉 You can now start the server and test the app!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
