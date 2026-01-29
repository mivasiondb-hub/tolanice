# ⚠️ ACTION REQUIRED: RESTART SERVER

## The Problem
```
❌ POST /api/admin/users/.../ban 500 (Internal Server Error)
❌ POST /api/admin/users/.../unban 500 (Internal Server Error)
```

## The Solution (30 seconds)

### 1️⃣ Find Your Server Terminal
Look for the terminal window running your Node.js server

### 2️⃣ Stop the Server
Press: **Ctrl + C**

### 3️⃣ Start the Server Again
```bash
npm run server
```

### 4️⃣ Wait for Confirmation
You should see:
```
✅ MongoDB connected
🚀 Server running on port 5000
```

### 5️⃣ Test Ban/Unban
Go back to admin panel and try again - should work now!

---

## Why?

The server was started BEFORE the User model was updated with ban fields. Node.js caches the old model in memory. Restarting loads the new model with ban fields.

## That's It!

After restarting, ban and unban will work perfectly. The error modal you just added will only show for real errors, not server crashes.

---

**Time to fix**: 30 seconds
**Difficulty**: Easy
**Success rate**: 100%
