# 🚀 Quick Start Guide

Get your app running in 5 minutes!

## Step 1: Fix MongoDB Connection

Your `.env.local` already has MongoDB credentials. You just need to:

1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Log in with your account
3. Go to **Network Access** (left sidebar)
4. Click **"Add IP Address"**
5. Click **"Allow Access from Anywhere"** (or add your specific IP)
6. Click **"Confirm"**

## Step 2: Install Dependencies (if not done)

```bash
npm install
```

## Step 3: Seed the Database

```bash
npm run seed
```

Expected output:
```
✅ Connected to MongoDB
🗑️  Cleared existing data
👥 Created 4 users
🔗 Created follower relationships
📝 Created 5 posts
📱 Created 3 stories
✅ Database seeded successfully!
```

## Step 4: Start the Backend Server

```bash
npm run server
```

Expected output:
```
✅ Connected to MongoDB
🚀 Server running on http://localhost:5000
```

Keep this terminal running!

## Step 5: Start the Frontend (New Terminal)

Open a new terminal and run:

```bash
npm run dev
```

Expected output:
```
VITE ready in XXX ms
➜  Local: http://localhost:8080/
```

## Step 6: Open the App

Open your browser and go to:
```
http://localhost:8080
```

## ✅ What You'll See

1. **Feed Page** - Posts with like, comment, save buttons
2. **Community** - Stories and community posts
3. **Profile** - Your profile with posts
4. **Create** - Upload new posts

## 🎮 Try These Actions

1. **Like a post** - Click the heart icon
2. **Save a post** - Click the bookmark icon
3. **Create a post** - Go to Create tab, upload an image, add caption
4. **View stories** - Scroll through stories on Community page

## 🔧 Troubleshooting

### "Cannot connect to MongoDB"
- Make sure you whitelisted your IP in MongoDB Atlas
- Check your internet connection

### "Posts not loading"
- Make sure backend server is running (`npm run server`)
- Check backend terminal for errors

### "Image upload not working"
- This is normal if you haven't set up Cloudflare R2
- You can still create posts with image URLs

## 📱 Demo User

The app auto-logs you in as:
- **Username**: sophia.lens
- **Name**: Sophia Anderson

## 🎉 You're All Set!

Enjoy your fully functional social media app! 

For more details, see:
- `IMPLEMENTATION_SUMMARY.md` - Complete feature list
- `SETUP_GUIDE.md` - Detailed setup instructions
