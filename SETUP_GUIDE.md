# Pixel Perfect UI - Full Stack Social Media App

A fully functional social media application with a beautiful UI, built with React, TypeScript, Node.js, Express, MongoDB, and Cloudflare R2 for image storage.

## 🚀 Features

- **User Profiles** - View and edit user profiles with avatar, cover image, bio, followers/following
- **Feed** - Infinite scroll feed with posts, likes, comments, and shares
- **Community** - Browse posts from the community with stories
- **Create Posts** - Upload images/videos with captions and location
- **Stories** - 24-hour expiring stories feature
- **Real-time Interactions** - Like, comment, save, and share posts
- **Image Upload** - Cloudflare R2 integration for media storage
- **Responsive Design** - Mobile-first design with smooth animations

## 📋 Prerequisites

Before you begin, ensure you have:

- Node.js 18+ installed
- MongoDB Atlas account (free tier works)
- Cloudflare R2 account (optional, for image uploads)

## 🛠️ Setup Instructions

### 1. MongoDB Atlas Setup

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Go to **Network Access** and click **Add IP Address**
4. Click **Allow Access from Anywhere** (or add your specific IP)
5. Go to **Database Access** and create a database user
6. Get your connection string from **Connect** → **Connect your application**

### 2. Cloudflare R2 Setup (Optional)

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to R2 Object Storage
3. Create a bucket
4. Generate API keys (Account ID, Access Key ID, Secret Access Key)
5. Set up public access for the bucket

### 3. Environment Variables

The `.env.local` file is already configured. Update it with your credentials:

```env
# MongoDB Configuration
MONGODB_URI=your_mongodb_connection_string

# Cloudflare R2 Configuration (if using)
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key
R2_SECRET_ACCESS_KEY=your_secret_key
R2_BUCKET_NAME=your_bucket_name
R2_PUBLIC_URL=your_r2_public_url
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Seed the Database

Populate the database with sample data:

```bash
npm run seed
```

This will create:
- 4 sample users
- 5 sample posts with likes and comments
- 3 sample stories

### 6. Start the Backend Server

```bash
npm run server
```

The server will run on `http://localhost:5000`

### 7. Start the Frontend (in a new terminal)

```bash
npm run dev
```

The app will run on `http://localhost:8080`

## 📁 Project Structure

```
pixel-perfect-ui/
├── server/                    # Backend code
│   ├── models/               # MongoDB schemas
│   │   ├── User.js          # User model
│   │   ├── Post.js          # Post model
│   │   └── Story.js         # Story model
│   ├── routes/              # API routes
│   │   ├── users.js         # User endpoints
│   │   ├── posts.js         # Post endpoints
│   │   ├── stories.js       # Story endpoints
│   │   └── upload.js        # File upload endpoints
│   ├── services/            # Business logic
│   │   └── r2Upload.js      # Cloudflare R2 integration
│   ├── index.js             # Express server
│   └── seed.js              # Database seeding script
├── src/                      # Frontend code
│   ├── components/          # React components
│   ├── contexts/            # React contexts
│   │   └── UserContext.tsx  # User authentication context
│   ├── hooks/               # Custom React hooks
│   │   ├── usePosts.ts      # Post operations
│   │   ├── useUsers.ts      # User operations
│   │   ├── useStories.ts    # Story operations
│   │   └── useUpload.ts     # File upload
│   ├── lib/                 # Utilities
│   │   └── apiClient.ts     # API client
│   ├── pages/               # Page components
│   │   ├── Feed.tsx         # Feed page
│   │   ├── Community.tsx    # Community page
│   │   ├── Profile.tsx      # Profile page
│   │   └── Create.tsx       # Create post page
│   └── App.tsx              # Main app component
└── .env.local               # Environment variables
```

## 🔌 API Endpoints

### Posts
- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get single post
- `POST /api/posts` - Create new post
- `PUT /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post
- `POST /api/posts/:id/like` - Like/unlike post
- `POST /api/posts/:id/comment` - Add comment
- `DELETE /api/posts/:postId/comment/:commentId` - Delete comment
- `POST /api/posts/:id/share` - Share post
- `POST /api/posts/:id/save` - Save/unsave post

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID or username
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user profile
- `POST /api/users/:id/follow` - Follow/unfollow user
- `GET /api/users/:id/followers` - Get user's followers
- `GET /api/users/:id/following` - Get user's following
- `GET /api/users/:id/saved` - Get user's saved posts

### Stories
- `GET /api/stories` - Get all active stories
- `GET /api/stories/user/:userId` - Get user's stories
- `GET /api/stories/:id` - Get single story
- `POST /api/stories` - Create new story
- `POST /api/stories/:id/view` - Add view to story
- `DELETE /api/stories/:id` - Delete story

### Upload
- `POST /api/upload/single` - Upload single file
- `POST /api/upload/multiple` - Upload multiple files

## 🎨 UI Features

- **Modern Design** - Clean, minimalist interface with smooth animations
- **Dark Mode Support** - Automatic theme switching
- **Mobile Responsive** - Optimized for all screen sizes
- **Gesture Support** - Swipe and tap interactions
- **Loading States** - Beautiful loading indicators
- **Error Handling** - User-friendly error messages

## 🔧 Tech Stack

**Frontend:**
- React 18
- TypeScript
- Vite
- TanStack Query (React Query)
- Tailwind CSS
- Shadcn/ui
- Framer Motion
- React Router DOM

**Backend:**
- Node.js
- Express
- MongoDB with Mongoose
- Cloudflare R2 (AWS S3-compatible)
- Multer (file uploads)
- CORS

## 📝 Development Tips

### Running Both Servers Simultaneously

You can use a tool like `concurrently` to run both servers:

```bash
npm install -g concurrently
concurrently "npm run server" "npm run dev"
```

### Testing the API

Use tools like Postman or Thunder Client to test the API endpoints.

### Debugging

- Backend logs are in the terminal running `npm run server`
- Frontend logs are in the browser console
- Check MongoDB Atlas logs for database issues

## 🐛 Troubleshooting

**MongoDB Connection Error:**
- Make sure your IP is whitelisted in MongoDB Atlas
- Check your connection string in `.env.local`
- Verify your database user has the correct permissions

**Image Upload Not Working:**
- Verify Cloudflare R2 credentials in `.env.local`
- Check that your R2 bucket has public access enabled
- Ensure CORS is configured on your R2 bucket

**Posts Not Loading:**
- Make sure the backend server is running
- Check the browser console for API errors
- Verify the database was seeded properly

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## 🎉 Enjoy!

Your fully functional social media app is ready to use! Start by:

1. Running the seed script to populate data
2. Starting both servers
3. Opening the app in your browser
4. Exploring the features and creating new posts

Happy coding! 🚀
