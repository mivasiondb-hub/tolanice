# Ban System Implementation

## Overview
Comprehensive user ban system that prevents banned users from accessing the application and notifies them of their ban status.

## Features Implemented

### 1. Database Schema Updates
**File:** `server/models/User.js`
- Added `isBanned` (Boolean) - Ban status flag
- Added `banReason` (String) - Reason for the ban
- Added `banUntil` (Date) - Expiration date for temporary bans (null = permanent)
- Added `isVerified` (Boolean) - Verification status

### 2. Admin Ban/Unban with Notifications
**File:** `server/routes/admin.js`

**Ban User:**
- Admin can specify ban reason (required)
- Admin can set ban duration in days (optional - empty = permanent)
- Creates system notification for banned user
- Logs action in audit trail

**Unban User:**
- Removes ban status and clears ban reason/duration
- Creates system notification for unbanned user
- Logs action in audit trail

### 3. Login Ban Check
**File:** `server/routes/users.js`

**Signin Route:**
- Checks if user is banned before allowing login
- Automatically unbans if temporary ban has expired
- Returns detailed ban information:
  - Ban reason
  - Ban expiration date (if temporary)
  - Clear error message
- HTTP 403 status for banned users

### 4. Frontend Ban Handling
**File:** `src/pages/SignIn.tsx`

**Enhanced Error Handling:**
- Detects ban status from API response
- Shows detailed toast notification with:
  - Ban reason
  - Expiration date (if temporary)
  - Duration (8 seconds for visibility)
- Prevents login for banned users

### 5. Real-time Ban Detection
**File:** `src/contexts/UserContext.tsx`

**Automatic Ban Checking:**
- Checks user ban status every 30 seconds
- Immediately logs out user if banned
- Redirects to signin page
- Shows alert with ban reason
- Prevents continued app usage

### 6. Admin UI Improvements
**File:** `src/admin/pages/Users.tsx`

**Ban Modal:**
- Professional modal dialog for banning users
- Required ban reason input (textarea)
- Optional ban duration (days)
- Clear indication of permanent vs temporary ban
- Confirmation and cancel buttons

**User Table:**
- Shows "Banned" badge for banned users
- "Ban" button for active users
- "Unban" button for banned users
- Permission-based button visibility

## User Experience Flow

### When Admin Bans a User:
1. Admin clicks "Ban" button on user
2. Modal appears requesting:
   - Ban reason (required)
   - Ban duration in days (optional)
3. Admin confirms ban
4. System creates notification for user
5. User status updated to "Banned"
6. Audit log created

### When Banned User Tries to Login:
1. User enters credentials
2. System checks ban status
3. If banned:
   - Login rejected with HTTP 403
   - Detailed error message shown
   - Toast notification displays:
     - "Your account has been suspended"
     - Ban reason
     - Expiration date (if temporary)
4. User cannot access the app

### When Banned User is Already Logged In:
1. Background check runs every 30 seconds
2. Detects ban status change
3. Immediately logs user out
4. Redirects to signin page
5. Shows alert with ban reason
6. Clears user session

### When Admin Unbans a User:
1. Admin clicks "Unban" button
2. Ban status removed
3. System creates notification for user
4. User can login again
5. Audit log created

### Automatic Unban (Temporary Bans):
1. User tries to login after ban expires
2. System detects expired ban
3. Automatically removes ban
4. Allows login to proceed
5. User can access app normally

## Notifications

### Ban Notification:
```
Title: "Account Suspended"
Message: "Your account has been suspended until [DATE]. Reason: [REASON]"
OR
Message: "Your account has been permanently suspended. Reason: [REASON]"
Type: system
```

### Unban Notification:
```
Title: "Account Restored"
Message: "Your account has been restored. You can now use all features again."
Type: system
```

## API Endpoints

### Ban User
```
POST /api/admin/users/:id/ban
Body: { reason: string, duration?: number }
Response: Updated user object
```

### Unban User
```
POST /api/admin/users/:id/unban
Response: Updated user object
```

### Signin (with ban check)
```
POST /api/users/signin
Body: { email: string, password: string }
Response: User object OR 403 with ban details
```

## Security Features

1. **Permission-based Access:** Only admins with 'users.ban' permission can ban/unban
2. **Audit Logging:** All ban/unban actions logged with admin ID, timestamp, and details
3. **Session Invalidation:** Banned users automatically logged out
4. **Real-time Enforcement:** Ban status checked every 30 seconds for logged-in users
5. **Automatic Expiration:** Temporary bans automatically expire and unban users

## Testing

To test the ban system:

1. **Ban a user:**
   - Login to admin panel (`/tola1`)
   - Go to Users page
   - Click "Ban" on any user
   - Enter reason and optional duration
   - Confirm

2. **Try to login as banned user:**
   - Logout from admin
   - Try to signin with banned user credentials
   - Should see ban message

3. **Unban a user:**
   - Login to admin panel
   - Go to Users page
   - Click "Unban" on banned user
   - User can now login

4. **Test automatic logout:**
   - Login as a regular user
   - Have admin ban that user
   - Wait up to 30 seconds
   - User should be automatically logged out

## Future Enhancements

- Email notifications for bans/unbans
- Ban appeal system
- Ban history tracking
- IP-based bans
- Device-based bans
- Warning system before bans
- Graduated ban durations
