# 🔥 Firebase Quick Reference

## Check Firebase Status

Open browser console (F12) and look for:
```
✅ Firebase initialized successfully
✅ Firebase ready
✅ App using Firebase backend
```

Or:
```
ℹ️ App using localStorage backend
```

## Files Overview

| File | Purpose | Commit to Git? |
|------|---------|----------------|
| `firebase-config.js` | Your Firebase credentials | ❌ NO (gitignored) |
| `firebase-config.template.js` | Template for credentials | ✅ YES |
| `firebase-service.js` | Firebase SDK wrapper | ✅ YES |
| `firebase-integration.js` | App integration layer | ✅ YES |
| `firestore.rules` | Database security rules | ✅ YES |
| `storage.rules` | File storage security rules | ✅ YES |

## Quick Commands

### Test Firebase Connection
```javascript
// In browser console
console.log(window.firebaseService);
console.log(window.firebaseIntegration.useFirebase);
```

### Check Current User
```javascript
// In browser console
console.log(window.firebaseIntegration.getCurrentUser());
```

### Force LocalStorage Mode
Rename `firebase-config.js` to `firebase-config.js.bak` and refresh.

### Force Firebase Mode
Ensure `firebase-config.js` exists with valid credentials.

## Firebase Console Quick Links

After logging into https://console.firebase.google.com:

- **Authentication**: Check registered users
- **Firestore Database**: View submissions and audit logs  
- **Storage**: View uploaded photos
- **Rules**: Update security rules

## Data Structure

### Firestore Collections
```
/users/{userId}          → User profiles
/submissions/{subId}     → PPE submissions
/auditLogs/{logId}       → Audit trail
/config/app              → App configuration
```

### Storage Paths
```
/ppe-photos/{userId}/    → User's PPE photos
/signatures/{userId}/    → User's signatures
```

## Security Rules Summary

### Firestore
- ✅ Users read own data
- ✅ Supervisors read company submissions
- ✅ Workers create submissions
- ✅ Supervisors/admins approve/deny
- ✅ Audit logs are immutable

### Storage
- ✅ Users upload to own folders
- ✅ All authenticated users can read
- ✅ 10MB max file size
- ✅ Images only

## Common Tasks

### Deploy Firestore Rules
1. Go to Firebase Console → Firestore → Rules
2. Copy from `firestore.rules`
3. Paste and Publish

### Deploy Storage Rules
1. Go to Firebase Console → Storage → Rules
2. Copy from `storage.rules`
3. Paste and Publish

### View Users
Firebase Console → Authentication → Users

### View Data
Firebase Console → Firestore Database → Data

### View Files
Firebase Console → Storage → Files

## Debugging

### "Permission denied" errors
- Check that security rules are deployed
- Verify user is authenticated
- Check user role matches required permission

### "Firebase not initialized"
- Check `firebase-config.js` exists and has valid values
- Open browser console for error details
- Verify Firebase project is created

### Photos not uploading
- Check file size (max 10MB)
- Verify file is an image
- Check Storage rules are deployed
- Confirm user is authenticated

## Cost Monitoring

Firebase Console → Usage and billing

**Free Tier Limits:**
- Firestore: 1GB storage, 50K reads/day, 20K writes/day
- Storage: 5GB stored, 1GB downloads/day
- No credit card required for free tier

## Need Help?

📖 Full Guide: [FIREBASE_INTEGRATION_GUIDE.md](FIREBASE_INTEGRATION_GUIDE.md)
📖 Firebase Docs: https://firebase.google.com/docs
🔧 Firebase Console: https://console.firebase.google.com
