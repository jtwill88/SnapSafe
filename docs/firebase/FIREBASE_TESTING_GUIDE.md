# 🧪 Firebase Testing Guide

## Quick Start Testing

You have Firebase configured and ready to test! Here are your options:

## Option 1: Test with Live Firebase (Recommended)

### Step 1: Deploy Rules to Firebase
Since you already have Firebase credentials configured in `firebase-config.js`, we just need to deploy the security rules.

```bash
# Login to Firebase (opens browser)
firebase login

# Deploy Firestore and Storage rules
firebase deploy --only firestore:rules,storage
```

### Step 2: Open the Test Page
Open `firebase-test.html` in your browser to run comprehensive tests:

```bash
# If using a dev server
npx http-server -p 8000
# Then open: http://localhost:8000/firebase-test.html

# Or use VS Code Live Server
# Right-click firebase-test.html → "Open with Live Server"
```

### Step 3: Run Tests
The test page includes:
- ✅ Connection verification
- ✅ User registration
- ✅ User login/logout  
- ✅ Firestore read/write
- ✅ Create submissions
- ✅ Cloud Storage upload/download

---

## Option 2: Test with Firebase Emulator (Local Testing)

Perfect for development without affecting production data.

### Step 1: Start the Emulator
```bash
firebase emulators:start
```

This will start:
- 🔐 Auth Emulator on port 9099
- 🗄️ Firestore Emulator on port 8080
- 📦 Storage Emulator on port 9199
- 🎛️ Emulator UI on http://localhost:4000

### Step 2: Configure for Emulator
Update your `firebase-config.js` to use emulators during development:

```javascript
// Add after firebaseConfig
if (location.hostname === 'localhost') {
  connectAuthEmulator(auth, 'http://localhost:9099');
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectStorageEmulator(storage, 'localhost', 9199);
}
```

---

## Current Status

✅ **Completed:**
- [x] Firebase project created (snapsafe-f79f0)
- [x] Firebase config file created
- [x] Firebase service layer implemented
- [x] Firestore rules defined
- [x] Storage rules defined
- [x] Test page created
- [x] Firebase initialized in index.html

⏳ **Remaining:**
- [ ] Deploy Firestore rules to production
- [ ] Deploy Storage rules to production
- [ ] Run comprehensive tests

---

## Quick Test Commands

```bash
# Login to Firebase
firebase login

# Deploy all rules
firebase deploy --only firestore:rules,storage

# Start emulator for local testing
firebase emulators:start

# Run the setup script (interactive)
./firebase-setup.sh
```

---

## Test Checklist

### Authentication Tests
- [ ] Register a new user
- [ ] Login with registered user
- [ ] Logout
- [ ] Auth state persists on refresh

### Firestore Tests
- [ ] Read user document
- [ ] Write/update user document
- [ ] Create submission
- [ ] Query submissions
- [ ] Test security rules (try unauthorized access)

### Storage Tests
- [ ] Upload image
- [ ] Download image
- [ ] List user's images
- [ ] Test file size limits
- [ ] Test file type restrictions

### Integration Tests
- [ ] Complete PPE submission flow
- [ ] Worker can view own submissions
- [ ] Supervisor can view all submissions
- [ ] Admin has full access

---

## Troubleshooting

### Issue: "Failed to authenticate"
**Solution:** Run `firebase login` and authenticate via browser

### Issue: "Permission denied" errors
**Solution:** Deploy rules with `firebase deploy --only firestore:rules,storage`

### Issue: Can't connect to Firebase
**Solution:** Check `firebase-config.js` has correct credentials

### Issue: CORS errors
**Solution:** Use a proper dev server (http-server, Live Server, etc.)

---

## Next Steps

1. **Deploy Rules** - Run `firebase deploy --only firestore:rules,storage`
2. **Open Test Page** - Load `firebase-test.html` in browser
3. **Run Tests** - Click "Run Complete Test Suite" button
4. **Integrate with App** - Use `window.firebaseService` in app.js

---

## Files Reference

- `firebase-config.js` - Your Firebase credentials
- `firebase-service.js` - Firebase service layer (auth, db, storage)
- `firebase-integration.js` - Integration helpers
- `firestore.rules` - Database security rules
- `storage.rules` - Storage security rules
- `firebase-test.html` - Comprehensive test page
- `firebase.json` - Firebase CLI configuration

---

## Production Deployment

When ready for production:

1. ✅ Ensure rules are deployed
2. ✅ Test all features thoroughly
3. ✅ Verify security rules work correctly
4. ✅ Test on mobile devices
5. ✅ Monitor Firebase Console for errors

---

**Ready to test?** Run:
```bash
firebase login
firebase deploy --only firestore:rules,storage
```

Then open `firebase-test.html` in your browser! 🚀
