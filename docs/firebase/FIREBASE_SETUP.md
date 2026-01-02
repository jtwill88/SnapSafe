# Firebase Setup Instructions

## ✅ Step-by-Step Firebase Configuration

### Step 1: Create Firebase Project (5 minutes)

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com
   - Sign in with your Google account

2. **Create New Project**
   - Click "Add project"
   - Project name: **SnapSafe**
   - Click "Continue"

3. **Google Analytics** (Optional but recommended)
   - Enable Google Analytics: **Yes**
   - Choose or create Analytics account
   - Click "Create project"
   - Wait ~30 seconds for project creation
   - Click "Continue"

---

### Step 2: Enable Authentication (2 minutes)

1. In your Firebase project, click **"Authentication"** in the left menu
2. Click **"Get started"**
3. Click **"Email/Password"** under "Sign-in method"
4. Toggle **"Enable"** to ON
5. Click **"Save"**

✅ Authentication is now enabled!

---

### Step 3: Create Firestore Database (3 minutes)

1. Click **"Firestore Database"** in the left menu
2. Click **"Create database"**
3. **Security rules**: Select **"Start in production mode"**
   - (We'll add custom rules in Step 6)
4. **Location**: Choose closest to your users
   - `us-central` for USA
   - `europe-west` for Europe
   - `asia-southeast` for Asia
5. Click **"Enable"**
6. Wait for database creation (~1 minute)

✅ Firestore Database is ready!

---

### Step 4: Enable Storage (2 minutes)

1. Click **"Storage"** in the left menu
2. Click **"Get started"**
3. **Security rules**: Click **"Next"** (we'll customize later)
4. **Location**: Use same as Firestore
5. Click **"Done"**

✅ Storage is configured!

---

### Step 5: Get Your Configuration (3 minutes)

1. Click the **⚙️ gear icon** (Project settings) next to "Project Overview"
2. Scroll down to **"Your apps"** section
3. Click the **Web icon** `</>`
4. **App nickname**: Enter **"SnapSafe Web"**
5. **Do NOT** check "Also set up Firebase Hosting"
6. Click **"Register app"**

7. **Copy the configuration** - You'll see something like:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyC...",
  authDomain: "snapsafe-xxx.firebaseapp.com",
  projectId: "snapsafe-xxx",
  storageBucket: "snapsafe-xxx.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc123def456"
};
```

8. **SAVE THIS!** You'll need it in Step 7

---

### Step 6: Deploy Security Rules (5 minutes)

**Option A: Using Firebase Console (Easier)**

**For Firestore:**
1. Go to **"Firestore Database"** → **"Rules"** tab
2. Delete existing rules
3. Copy content from `firestore.rules` file
4. Paste into the editor
5. Click **"Publish"**

**For Storage:**
1. Go to **"Storage"** → **"Rules"** tab
2. Delete existing rules
3. Copy content from `storage.rules` file
4. Paste into the editor
5. Click **"Publish"**

**Option B: Using Firebase CLI (Advanced)**
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize project
firebase init

# Deploy rules
firebase deploy --only firestore:rules,storage:rules
```

✅ Security rules deployed!

---

### Step 7: Add Configuration to Your App (2 minutes)

1. **Create firebase-config.js**
   ```bash
   # In your SnapSafe directory
   cp firebase-config.template.js firebase-config.js
   ```

2. **Edit firebase-config.js**
   - Open the file
   - Paste YOUR configuration from Step 5
   - Save the file

   Example:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIzaSyC...", // YOUR actual key
     authDomain: "snapsafe-xxx.firebaseapp.com", // YOUR domain
     projectId: "snapsafe-xxx", // YOUR project ID
     storageBucket: "snapsafe-xxx.appspot.com",
     messagingSenderId: "123456789012",
     appId: "1:123456789012:web:abc123def456"
   };

   export default firebaseConfig;
   ```

3. **IMPORTANT**: `firebase-config.js` is already in `.gitignore`
   - Your API keys will NOT be committed to git
   - This is safe and normal for web apps

---

### Step 8: Initialize Firebase in Your App (1 minute)

Add this to your `index.html` BEFORE the closing `</body>` tag:

```html
<!-- Firebase Integration -->
<script type="module">
  import firebaseService from './firebase-service.js';
  import firebaseConfig from './firebase-config.js';
  
  // Initialize Firebase
  firebaseService.initialize(firebaseConfig).then((success) => {
    if (success) {
      console.log('🔥 Firebase ready!');
      window.firebaseService = firebaseService;
    } else {
      console.error('❌ Firebase failed to initialize');
    }
  });
</script>
```

---

### Step 9: Test Your Setup (2 minutes)

1. **Open your app** in a browser
2. **Open Developer Console** (F12)
3. **Look for**: `✅ Firebase initialized successfully`
4. If you see errors, check:
   - Is firebase-config.js created?
   - Are all values filled in correctly?
   - Did you enable Authentication, Firestore, and Storage?

---

### Step 10: Create Initial Configuration (Optional)

Run this in your browser console to create initial config:

```javascript
// Create default app configuration
await firebaseService.updateConfig({
  requiredPPE: ['hard-hat', 'safety-vest', 'safety-glasses', 'full-ppe-photo'],
  photoViews: [
    { id: 'side', label: 'Side View' },
    { id: 'top', label: 'Top View' },
    { id: 'bottom', label: 'Bottom View' }
  ],
  aiEnabled: true,
  acknowledgementText: 'I acknowledge that I have been trained...'
});
```

---

## 🎉 You're Done!

Firebase is now:
- ✅ Configured and initialized
- ✅ Authentication enabled
- ✅ Database ready
- ✅ Storage ready
- ✅ Security rules deployed
- ✅ Ready to use!

---

## 🔐 Security Checklist

- ✅ firebase-config.js is in .gitignore
- ✅ Security rules are deployed
- ✅ Storage has file size limits (10MB)
- ✅ Only images can be uploaded
- ✅ Role-based access control enabled

---

## 💰 Cost Tracking

**Free Tier Limits:**
- Firestore: 50K reads, 20K writes, 1GB storage per day
- Storage: 1GB stored, 10GB transfer per month
- Authentication: Unlimited users

**Monitor Usage:**
1. Go to Firebase Console
2. Click "Usage" in left menu
3. See real-time usage stats
4. Set up billing alerts

---

## 🆘 Troubleshooting

**Error: "Firebase not defined"**
- Check that firebase-config.js exists
- Verify script tag is `type="module"`

**Error: "Permission denied"**
- Deploy security rules (Step 6)
- Check user is authenticated

**Error: "App already exists"**
- Only initialize Firebase once
- Check for duplicate initialization

**Storage upload fails**
- File must be under 10MB
- File must be an image
- User must be signed in

---

## 📚 Next Steps

1. **Test registration**: Create a new user account
2. **Test login**: Sign in with the account
3. **Submit PPE check**: Upload photos and create submission
4. **Review as supervisor**: Approve/deny submissions
5. **View audit logs**: Check all activities are logged

---

## 🔗 Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Storage Security Rules](https://firebase.google.com/docs/storage/security)
- [Firebase Pricing](https://firebase.google.com/pricing)

---

**Setup Complete! 🚀**

Your SnapSafe app is now connected to Firebase with enterprise-grade security!
