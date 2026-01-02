# 🔥 Firebase Manual Setup & Testing Guide

Since we're in a development container, we need to manually deploy the Firebase rules through the Firebase Console.

## Step 1: Deploy Firestore Rules

1. **Open Firebase Console**
   - Go to: https://console.firebase.google.com
   - Select project: **snapsafe-f79f0**

2. **Navigate to Firestore Rules**
   - Click "Firestore Database" in left sidebar
   - Click on "Rules" tab

3. **Copy and Paste Rules**
   - Open `/workspaces/SnapSafe/firestore.rules` (see below)
   - Copy the ENTIRE contents
   - Paste into the Firebase Console editor
   - Click "Publish"

### Firestore Rules Content:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is authenticated
    function isSignedIn() {
      return request.auth != null;
    }
    
    // Helper function to get user data
    function getUserData() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }
    
    // Helper function to check user role
    function hasRole(role) {
      return isSignedIn() && getUserData().role == role;
    }
    
    // Helper function to check if user belongs to company
    function belongsToCompany(companyId) {
      return isSignedIn() && getUserData().companyId == companyId;
    }
    
    // Users collection - users can only read/write their own data
    match /users/{userId} {
      allow read: if isSignedIn() && (
        request.auth.uid == userId || 
        hasRole('admin') || 
        hasRole('supervisor')
      );
      allow create: if isSignedIn();
      allow update: if isSignedIn() && (
        request.auth.uid == userId || 
        hasRole('admin')
      );
      allow delete: if hasRole('admin');
    }
    
    // Companies collection
    match /companies/{companyId} {
      allow read: if isSignedIn() && belongsToCompany(companyId);
      allow write: if hasRole('admin');
    }
    
    // Submissions collection
    match /submissions/{submissionId} {
      allow create: if isSignedIn();
      allow read: if isSignedIn() && (
        resource.data.userId == request.auth.uid ||
        hasRole('supervisor') ||
        hasRole('admin')
      );
      allow update: if isSignedIn() && (
        hasRole('supervisor') || 
        hasRole('admin')
      );
      allow delete: if hasRole('admin');
    }
    
    // Configuration - read by all, write by admin only
    match /config/{document=**} {
      allow read: if isSignedIn();
      allow write: if hasRole('admin');
    }
    
    // Audit logs - create by all authenticated, read by admin/supervisor
    match /auditLogs/{logId} {
      allow create: if isSignedIn();
      allow read: if hasRole('admin') || hasRole('supervisor');
      allow update, delete: if false;
    }
  }
}
```

---

## Step 2: Deploy Storage Rules

1. **Navigate to Storage Rules**
   - Click "Storage" in left sidebar
   - Click on "Rules" tab

2. **Copy and Paste Rules**
   - Open `/workspaces/SnapSafe/storage.rules` (see below)
   - Copy the ENTIRE contents
   - Paste into the Firebase Console editor
   - Click "Publish"

### Storage Rules Content:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    function isSignedIn() {
      return request.auth != null;
    }
    
    function isValidSize() {
      return request.resource.size < 10 * 1024 * 1024;
    }
    
    function isImage() {
      return request.resource.contentType.matches('image/.*');
    }
    
    match /ppe-photos/{userId}/{allPaths=**} {
      allow write: if isSignedIn() && 
                      request.auth.uid == userId && 
                      isImage() && 
                      isValidSize();
      allow read: if isSignedIn();
    }
    
    match /signatures/{userId}/{allPaths=**} {
      allow write: if isSignedIn() && 
                      request.auth.uid == userId && 
                      isImage() && 
                      isValidSize();
      allow read: if isSignedIn();
    }
    
    match /company-assets/{allPaths=**} {
      allow read: if isSignedIn();
      allow write: if false;
    }
  }
}
```

---

## Step 3: Start Test Server

In your terminal, run:

```bash
./start-test-server.sh
```

Or manually:

```bash
cd /workspaces/SnapSafe
npx http-server -p 8000
```

---

## Step 4: Open Test Page

Open your browser to:
- **Main Test Page**: http://localhost:8000/firebase-test.html
- **Main App**: http://localhost:8000/index.html

---

## Step 5: Run Firebase Tests

### Test 1: Connection Test
- The page should automatically show "✅ Connected" status
- If it shows an error, check your `firebase-config.js`

### Test 2: Authentication Test
1. Enter test credentials:
   - Email: test@snapsafe.com
   - Password: TestPass123!
   - Name: Test User
2. Click "Register New User"
3. Should see: ✅ User registered successfully

### Test 3: Login Test
1. Use the same credentials
2. Click "Login"
3. Should see: ✅ Login successful

### Test 4: Firestore Test
1. Click "Test Read" - should read user document
2. Click "Test Write" - should write to Firestore
3. Click "Create Submission" - should create a submission

### Test 5: Storage Test
1. Click "Choose File" and select an image
2. Click "Upload Test Image"
3. Should see: ✅ File uploaded successfully
4. Click "List Files" to see uploaded files

### Test 6: Run All Tests
- Click "Run Complete Test Suite" button
- Watch the activity log for all test results

---

## Expected Results

✅ **All tests should pass if:**
- Firestore rules are deployed correctly
- Storage rules are deployed correctly
- Firebase config is correct
- You're connected to the internet

❌ **Common Errors:**

### "Permission Denied"
- **Cause**: Rules not deployed
- **Fix**: Deploy rules through Firebase Console (Steps 1 & 2)

### "Network Error"
- **Cause**: No internet or wrong config
- **Fix**: Check internet connection and firebase-config.js

### "CORS Error"
- **Cause**: Not using proper dev server
- **Fix**: Use http-server or Live Server

---

## Verification Checklist

After testing, verify in Firebase Console:

### Firestore Database
- [ ] Go to Firestore Database → Data tab
- [ ] You should see:
  - `users` collection with your test user
  - `submissions` collection with test submissions

### Storage
- [ ] Go to Storage → Files tab
- [ ] You should see:
  - `ppe-photos/[userId]/` folder
  - Uploaded test images

### Authentication
- [ ] Go to Authentication → Users tab
- [ ] You should see:
  - test@snapsafe.com user

---

## Troubleshooting

### Issue: Rules won't publish
- Make sure you're signed in to Firebase Console
- Check for syntax errors in rules
- Wait 30 seconds and try again

### Issue: Tests keep failing
1. Open browser console (F12)
2. Look for specific error messages
3. Check Network tab for failed requests
4. Verify Firebase config matches console

### Issue: Can't upload files
- Check file is under 10MB
- Check file is an image
- Check storage rules are deployed

---

## Next Steps

Once all tests pass:

1. ✅ **Integrate with Main App**
   - The `window.firebaseService` is already available
   - Check `firebase-integration.js` for helper functions

2. ✅ **Test Main App**
   - Open http://localhost:8000/index.html
   - Try registering as an employee
   - Test the full PPE submission flow

3. ✅ **Test Different Roles**
   - Register as worker, supervisor, admin
   - Test permissions for each role

4. ✅ **Mobile Testing**
   - Test on actual mobile device
   - Test camera functionality
   - Test offline capabilities

---

## Quick Reference

**Firebase Console**: https://console.firebase.google.com/project/snapsafe-f79f0

**Your Project ID**: snapsafe-f79f0

**Test Page**: http://localhost:8000/firebase-test.html

**Main App**: http://localhost:8000/index.html

---

## Manual Rule Deployment Commands (if you have Firebase CLI access)

```bash
# Login
firebase login

# Deploy Firestore rules only
firebase deploy --only firestore:rules

# Deploy Storage rules only
firebase deploy --only storage

# Deploy all rules
firebase deploy --only firestore:rules,storage
```

---

✨ **You're all set!** Follow the steps above to deploy rules and start testing.
