# 🔥 Firebase Setup Guide - Quick Start

## Current Issue: Registration Not Working

**Most Common Cause**: Firebase security rules are not deployed yet.

## 📋 Step-by-Step Setup

### **Step 1: Enable Email/Password Authentication**

1. Go to https://console.firebase.google.com/project/snapsafe-f79f0/authentication
2. Click on the **"Sign-in method"** tab
3. Find **"Email/Password"** in the list
4. Click on it and toggle **"Enable"** to ON
5. Click **"Save"**

### **Step 2: Deploy Firestore Security Rules**

1. Go to https://console.firebase.google.com/project/snapsafe-f79f0/firestore/rules
2. Delete ALL existing content in the editor
3. Copy and paste these rules:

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

4. Click **"Publish"** button (top right)
5. Wait for "Rules published successfully" message

### **Step 3: Deploy Storage Security Rules**

1. Go to https://console.firebase.google.com/project/snapsafe-f79f0/storage/rules
2. Delete ALL existing content in the editor
3. Copy and paste these rules:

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

4. Click **"Publish"** button
5. Wait for success message

---

## ✅ Test Registration

After deploying the rules, try registering again:

1. Go to your app: http://localhost:8000/index.html
2. Click **"Employee"** button
3. Try to register with:
   - Username: testuser (or any username)
   - Password: Test123! (or any password)
   - Name: Test User

### What Should Happen:
- ✅ Registration succeeds
- ✅ User is created in Firebase Authentication
- ✅ User document is created in Firestore
- ✅ You're logged into the app

### If It Still Fails:
1. Open browser console (F12)
2. Look for error messages
3. Check the "Console" tab for specific errors
4. Share the error message with me

---

## 🐛 Common Issues

### Issue: "Permission Denied"
**Cause**: Rules not deployed or not applied yet
**Fix**: 
- Wait 30-60 seconds after publishing rules
- Hard refresh the browser (Ctrl+Shift+R or Cmd+Shift+R)
- Try again

### Issue: "Email already in use"
**Cause**: You already registered with that username
**Fix**: 
- Use a different username
- Or delete the user from Firebase Console → Authentication → Users

### Issue: "Network error"
**Cause**: No internet or Firebase config wrong
**Fix**: 
- Check your internet connection
- Verify firebase-config.js has correct credentials

### Issue: "CORS error"
**Cause**: Not using proper dev server
**Fix**: Already handled - you're using http-server ✅

---

## 📞 Quick Links

- **Firebase Console**: https://console.firebase.google.com/project/snapsafe-f79f0
- **Authentication**: https://console.firebase.google.com/project/snapsafe-f79f0/authentication
- **Firestore Rules**: https://console.firebase.google.com/project/snapsafe-f79f0/firestore/rules
- **Storage Rules**: https://console.firebase.google.com/project/snapsafe-f79f0/storage/rules
- **Your App**: http://localhost:8000/index.html
- **Test Page**: http://localhost:8000/tests/firebase-test.html

---

## 🎯 Checklist

Complete setup:
- [ ] Step 1: Enable Email/Password authentication
- [ ] Step 2: Deploy Firestore rules (click Publish)
- [ ] Step 3: Deploy Storage rules (click Publish)
- [ ] Step 4: Wait 30 seconds for rules to apply
- [ ] Step 5: Try registering a user
- [ ] Step 6: Check browser console if it fails (F12)

---

**Once you've completed these steps, try registering again and let me know if you see any errors!** 

I can help troubleshoot specific error messages.
