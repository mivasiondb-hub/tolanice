# Admin Login Credentials

## Current Admin Account

**Email:** `tolanicead@gmail.com`  
**Password:** `112Teamall`

⚠️ **Important:** The password is exactly `112Teamall` (no extra characters)

## Login URL

- Admin Panel: `http://localhost:3000/tola1/login` (or your frontend URL + `/tola1/login`)

## Testing

The API endpoint has been tested and is working correctly:
- ✅ Server is running on `http://localhost:5000`
- ✅ Admin account exists in database
- ✅ Login endpoint responds correctly
- ✅ Password authentication works

## Common Issues

1. **Wrong Password**: Make sure you're typing exactly `112Teamall` (case-sensitive)
2. **Extra Characters**: Don't add any extra characters like `@` at the end
3. **Server Not Running**: Make sure the backend server is running on port 5000
4. **Wrong Email**: Use `tolanicead@gmail.com` (not `tolanice@gmail.com`)

## Reset Admin Password

If you need to reset the admin password, run:

```bash
node server/seedAdmin.js
```

This will reset the password back to `112Teamall`.
