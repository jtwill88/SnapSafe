# 🔥 Firebase Setup Checklist

Use this checklist to set up Firebase for SnapSafe in production.

## Pre-Setup

- [ ] Google account created/available
- [ ] Browser ready (Chrome, Firefox, or Safari recommended)
- [ ] Text editor open for copying configuration

---

## Firebase Console Setup

### Step 1: Create Project
- [ ] Go to https://console.firebase.google.com
- [ ] Click "Add project"
- [ ] Name: **SnapSafe** (or your company name)
- [ ] Enable Google Analytics (optional)
- [ ] Click "Create project"
- [ ] Wait for project creation (~30 seconds)

### Step 2: Enable Authentication
- [ ] Click "Authentication" in left sidebar
- [ ] Click "Get started"
- [ ] Click "Email/Password" sign-in method
- [ ] Toggle "Enable" to ON
- [ ] Click "Save"

### Step 3: Create Firestore Database
- [ ] Click "Firestore Database" in left sidebar
- [ ] Click "Create database"
- [ ] Select "Start in **production mode**"
- [ ] Choose location (same as your users):
  - [ ] `us-central1` (USA - Iowa)
  - [ ] `us-east1` (USA - South Carolina)
  - [ ] `europe-west1` (Belgium)
  - [ ] `asia-southeast1` (Singapore)
- [ ] Click "Enable"
- [ ] Wait for database creation (~1 minute)

### Step 4: Enable Cloud Storage
- [ ] Click "Storage" in left sidebar
- [ ] Click "Get started"
- [ ] Click "Next" (keep default rules)
- [ ] Choose **same location** as Firestore
- [ ] Click "Done"

### Step 5: Register Web App
- [ ] Click ⚙️ Settings gear → "Project settings"
- [ ] Scroll to "Your apps" section
- [ ] Click Web icon (`</>`)
- [ ] App nickname: **"SnapSafe Web"**
- [ ] Don't check "Firebase Hosting"
- [ ] Click "Register app"
- [ ] **Copy the firebaseConfig object** (looks like below)

```javascript
{
  apiKey: "AIzaSyC_XXXXX...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
}
```

---

## Local Project Setup

### Step 6: Update Firebase Config
- [ ] Open `/workspaces/SnapSafe/firebase-config.js`
- [ ] Replace `YOUR_API_KEY_HERE` with your actual `apiKey`
- [ ] Replace `your-project.firebaseapp.com` with your `authDomain`
- [ ] Replace `your-project-id` with your `projectId`
- [ ] Replace `your-project.appspot.com` with your `storageBucket`
- [ ] Replace `123456789012` with your `messagingSenderId`
- [ ] Replace `1:123456789012:web:abcdef123456` with your `appId`
- [ ] Save the file
- [ ] **Verify** `firebase-config.js` is in `.gitignore`

### Step 7: Deploy Firestore Rules
- [ ] Open Firebase Console
- [ ] Go to "Firestore Database" → "Rules" tab
- [ ] Open `/workspaces/SnapSafe/firestore.rules` in text editor
- [ ] Copy entire contents
- [ ] Paste into Firebase Console editor (replace all)
- [ ] Click "Publish"
- [ ] Wait for "Rules published successfully" message

### Step 8: Deploy Storage Rules
- [ ] Go to "Storage" → "Rules" tab
- [ ] Open `/workspaces/SnapSafe/storage.rules` in text editor
- [ ] Copy entire contents
- [ ] Paste into Firebase Console editor (replace all)
- [ ] Click "Publish"
- [ ] Wait for "Rules published successfully" message

---

## Testing

### Step 9: Test Firebase Connection
- [ ] Open `index.html` in browser
- [ ] Open browser console (F12)
- [ ] Look for these messages:
  - [ ] ✅ Firebase initialized successfully
  - [ ] ✅ Firebase ready
  - [ ] ✅ Firebase integration enabled
  - [ ] ✅ App using Firebase backend

### Step 10: Test User Registration
- [ ] Click "Employee" button
- [ ] Click "Register as Employee" link
- [ ] Fill in registration form:
  - Name: Test User
  - Employee ID: EMP001
  - Email: test@example.com
  - Username: testuser
  - Password: password123 (6+ characters required)
- [ ] Click "Register"
- [ ] Should see "Registration successful" toast

### Step 11: Verify User in Firebase
- [ ] Go to Firebase Console
- [ ] Click "Authentication" → "Users"
- [ ] Should see test@example.com in user list
- [ ] Click "Firestore Database"
- [ ] Should see `users` collection
- [ ] Click on user document
- [ ] Verify user data exists

### Step 12: Test User Login
- [ ] Go back to app
- [ ] Login with:
  - Username: test@example.com
  - Password: password123
- [ ] Should login successfully
- [ ] Should see worker dashboard

### Step 13: Test Photo Upload
- [ ] Complete PPE workflow
- [ ] Upload/take a photo
- [ ] Select PPE items
- [ ] Sign and submit
- [ ] Should see "PPE check submitted successfully"

### Step 14: Verify Submission in Firebase
- [ ] Go to Firebase Console
- [ ] Click "Firestore Database"
- [ ] Should see `submissions` collection
- [ ] Click on submission document
- [ ] Verify data exists
- [ ] Check that photos are URLs (not base64)

### Step 15: Verify Photos in Storage
- [ ] Go to Firebase Console
- [ ] Click "Storage" → "Files"
- [ ] Navigate to `/ppe-photos/[userId]/`
- [ ] Should see uploaded photo files
- [ ] Click on a photo to preview

### Step 16: Test Supervisor Flow
- [ ] Register another user as supervisor/employer
- [ ] Login as supervisor
- [ ] Should see pending submissions
- [ ] Click on a submission to review
- [ ] Approve or deny
- [ ] Should update in Firestore

### Step 17: Verify Audit Logs
- [ ] Go to Firebase Console
- [ ] Click "Firestore Database"
- [ ] Should see `auditLogs` collection
- [ ] Should contain log entries for actions

---

## Production Deployment

### Step 18: Security Review
- [ ] Verify Firestore rules are deployed
- [ ] Verify Storage rules are deployed
- [ ] Test that users can't access other users' data
- [ ] Test that workers can't approve their own submissions
- [ ] Test file size limits (10MB max)

### Step 19: Set Up Billing (Optional)
- [ ] Go to Firebase Console → Usage and billing
- [ ] Add payment method if needed
- [ ] Set up budget alerts
- [ ] Monitor usage regularly

### Step 20: Deploy to Hosting
- [ ] Choose hosting platform:
  - [ ] GitHub Pages
  - [ ] Netlify
  - [ ] Vercel
  - [ ] Firebase Hosting
- [ ] Deploy application files
- [ ] Test live URL
- [ ] Verify Firebase still works in production

---

## Post-Deployment

### Step 21: Create Production Users
- [ ] Create supervisor accounts
- [ ] Create admin accounts
- [ ] Test role-based access

### Step 22: Configure App Settings
- [ ] Login as admin
- [ ] Go to Configuration tab
- [ ] Set required PPE items
- [ ] Set acknowledgement text
- [ ] Configure AI detection settings

### Step 23: Documentation
- [ ] Share login credentials with team (securely)
- [ ] Train supervisors on review process
- [ ] Train workers on submission process
- [ ] Document backup procedures

### Step 24: Monitoring
- [ ] Set up Firebase usage alerts
- [ ] Monitor authentication logs
- [ ] Review audit logs regularly
- [ ] Check for errors in Firebase Console

---

## Troubleshooting

### If you see "Firebase initialization failed"
- [ ] Check that `firebase-config.js` has real values (not placeholders)
- [ ] Check browser console for specific error
- [ ] Verify Firebase project exists and is active
- [ ] Check internet connection

### If you see "Permission denied" errors
- [ ] Verify Firestore rules are deployed
- [ ] Verify Storage rules are deployed
- [ ] Check that user is authenticated
- [ ] Check user role matches required permission

### If registration fails
- [ ] Ensure Email/Password auth is enabled in Firebase Console
- [ ] Check password is at least 6 characters
- [ ] Check email format is valid
- [ ] Check browser console for errors

### If photos fail to upload
- [ ] Check file size is under 10MB
- [ ] Verify file is an image
- [ ] Check Storage rules are deployed
- [ ] Verify user is authenticated

---

## Quick Reference

**Firebase Console**: https://console.firebase.google.com

**Project ID**: _________________ (fill in after creating project)

**Useful Firebase Console Links**:
- Authentication: `/project/_/authentication/users`
- Firestore: `/project/_/firestore/databases`
- Storage: `/project/_/storage/files`
- Rules: `/project/_/firestore/rules` and `/project/_/storage/rules`

**Local Files**:
- Config: `/workspaces/SnapSafe/firebase-config.js`
- Rules: `/workspaces/SnapSafe/firestore.rules` and `storage.rules`

**Documentation**:
- Setup Guide: [FIREBASE_INTEGRATION_GUIDE.md](FIREBASE_INTEGRATION_GUIDE.md)
- Quick Reference: [FIREBASE_QUICK_REFERENCE.md](FIREBASE_QUICK_REFERENCE.md)
- Summary: [FIREBASE_IMPLEMENTATION_SUMMARY.md](FIREBASE_IMPLEMENTATION_SUMMARY.md)

---

## ✅ Completion

When all items are checked:
- ✅ Firebase is fully configured
- ✅ Security rules are deployed
- ✅ App is tested and working
- ✅ Ready for production use

**Estimated time**: 20-30 minutes for first-time setup

**Need help?** See [FIREBASE_INTEGRATION_GUIDE.md](FIREBASE_INTEGRATION_GUIDE.md) for detailed instructions.
