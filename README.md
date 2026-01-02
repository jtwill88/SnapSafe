# SnapSafe - PPE Compliance & Safety Monitoring

A comprehensive Progressive Web Application (PWA) for managing Personal Protective Equipment (PPE) compliance in workplace environments. Workers can submit PPE photos for verification, supervisors can review and approve/deny submissions, and administrators can export detailed audit logs for OSHA compliance and legal documentation.

## ✨ New: Firebase Integration

SnapSafe now includes **full Firebase integration** for production deployment:

- ☁️ **Cloud Storage**: All data synced to Firebase Cloud
- 🔐 **Authentication**: Secure email/password login with Firebase Auth
- 📸 **File Storage**: Photos stored in Firebase Cloud Storage (not in database)
- 🔄 **Real-time Sync**: Instant updates across all devices
- 📊 **Audit Logs**: Immutable compliance records in Firestore
- 🔒 **Security Rules**: Role-based access control
- 🌐 **Scalable**: Ready for enterprise deployment

**Hybrid Mode**: Works with Firebase (cloud) OR localStorage (local testing) automatically!

👉 **[Firebase Setup Guide](FIREBASE_INTEGRATION_GUIDE.md)** - Get started in 5 minutes

---

## 🚀 Features

### For Workers
- **Photo Upload**: Take photos with camera or upload from gallery
- **PPE Checklist**: Select required PPE items (hard hat, safety vest, glasses, gloves, boots)
- **AI Detection**: Automatic PPE verification using simulated AI (ready for real AI integration)
- **Submission History**: View past submissions and their approval status
- **Mobile-First Design**: Optimized for smartphones and tablets

### For Supervisors
- **Review Dashboard**: Real-time statistics and pending review queue
- **Detailed Review**: View full submission details with AI detection results
- **Approve/Deny**: Quick actions with mandatory notes for denials
- **Filtering**: Filter by status and date
- **Compliance Metrics**: Track approval rates and team compliance

### For Audits & Compliance
- **Complete Audit Trail**: Every action is logged with timestamp and user
- **Export Functionality**: Download logs in JSON and CSV formats
- **OSHA Ready**: Structured data for regulatory compliance
- **Legal Documentation**: Comprehensive records for lawsuit defense

### Technical Features
- **Progressive Web App (PWA)**: Install on any device, works offline
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Firebase Backend**: Cloud-based data storage with real-time sync
- **Firebase Authentication**: Secure user management and role-based access
- **Firebase Storage**: Optimized photo storage and delivery
- **Hybrid Mode**: Works with or without Firebase (localStorage fallback)
- **Image Handling**: Efficient image capture, upload, and storage
- **Real-time Updates**: Instant synchronization across screens
- **Security Rules**: Fine-grained access control for data and files

## 📱 Installation & Setup

### Quick Start (Local Testing - No Firebase)
```bash
# Clone the repository
git clone https://github.com/yourusername/SnapSafe.git
cd SnapSafe

# Start a local web server
python -m http.server 8000

# Open in browser
open http://localhost:8000
```

The app will automatically use localStorage for local testing!

### Production Setup (With Firebase)
For production deployment with cloud features:

1. **Follow the [Firebase Integration Guide](FIREBASE_INTEGRATION_GUIDE.md)** (5-minute setup)
2. Configure `firebase-config.js` with your Firebase credentials
3. Deploy security rules to Firebase
4. Test user registration and submission

### Option 1: Simple Web Server
```bash
# Using Python
python -m http.server 8000

# Using Node.js (npx)
npx http-server -p 8000

# Using PHP
php -S localhost:8000
```

Then open: `http://localhost:8000`

### Option 2: Install as PWA
1. Open the app in a browser (Chrome, Edge, Safari)
2. Click the install icon in the address bar
3. App will be installed on your device like a native app
4. Works offline after first load

### Option 3: Deploy to Web
Upload all files to any web hosting service:
- GitHub Pages
- Netlify
- Vercel
- Firebase Hosting
- Any static hosting

## 🎯 Usage

### Worker Flow
1. **Login** with any username/password (demo mode)
2. Select **Worker** role
3. **Take/Upload** a PPE photo
4. **Check** applicable PPE items
5. Toggle **AI Detection** (on by default)
6. Add **notes** if needed
7. **Submit** for supervisor review
8. View submission in **history** section

### Supervisor Flow
1. **Login** with any username/password
2. Select **Supervisor** role
3. View **dashboard statistics**
4. Filter submissions by **status** and **date**
5. Click **Review** on pending submissions
6. Review **AI detection results** (if enabled)
7. **Approve** or **Deny** with notes
8. **Export logs** for audits

## 🤖 AI Detection

The app includes a simulated AI detection system that demonstrates how real AI integration would work:

- **Automatic Detection**: Analyzes uploaded images for PPE items
- **Confidence Scores**: Shows detection confidence percentage
- **Multiple Items**: Detects hard hats, vests, glasses, gloves, boots
- **Compliance Score**: Overall compliance percentage

### Integrating Real AI

To integrate with real AI services (Google Vision API, AWS Rekognition, Azure Computer Vision):

1. Replace the `performAIDetection` method in `app.js`
2. Add API credentials
3. Make API calls to AI service
4. Parse response and map to PPE items

Example integration point in app.js:
```javascript
async performAIDetection(selectedItems) {
    // Replace this section with real API calls
    // Example: await fetch('YOUR_AI_API_ENDPOINT', {...})
}
```

## 📊 Audit Logging

All actions are logged with:
- Timestamp
- User (worker or supervisor)
- Action type (submit, approve, deny)
- Submission details
- PPE items and AI results
- Review notes

### Export Formats

**JSON Export**: Complete structured data including:
- Summary statistics
- All submissions with metadata
- Complete audit trail
- AI detection results

**CSV Export**: Spreadsheet-compatible format with:
- Submission ID and timestamp
- Worker name
- Status and PPE items
- AI compliance scores
- Reviewer and notes

## 🔒 Data Storage

Currently uses browser LocalStorage for demo purposes:
- `snapSafeSession`: User session data
- `snapSafeSubmissions`: All PPE submissions
- `snapSafeAuditLogs`: Complete audit trail

### Production Deployment

For production, migrate to:
- **Backend**: Node.js, Python Flask/Django, PHP
- **Database**: PostgreSQL, MongoDB, MySQL
- **Storage**: AWS S3, Azure Blob Storage, Cloudinary
- **Authentication**: JWT, OAuth, LDAP
- **API**: RESTful or GraphQL

## 📱 Mobile Wrapper Options

### Progressive Web App (Current)
- Installed directly from browser
- No app store approval needed
- Updates instantly
- Works on all platforms

### Native Wrappers
For app store deployment:

**Capacitor** (Recommended)
```bash
npm install @capacitor/core @capacitor/cli
npx cap init
npx cap add ios
npx cap add android
```

**Cordova**
```bash
npm install -g cordova
cordova create snapsafe
cordova platform add ios android
```

**React Native WebView**
```bash
npx react-native init SnapSafe
# Use WebView component
```

## 🔧 Customization

### Adding PPE Items
Edit index.html and app.js:
```html
<label class="checkbox-item">
    <input type="checkbox" class="ppe-item" value="hearing-protection">
    <span>Hearing Protection</span>
</label>
```

### Changing Theme Colors
Edit CSS variables in styles.css:
```css
:root {
    --primary-color: #2196F3;
    --success-color: #4CAF50;
    --danger-color: #f44336;
}
```

### Modifying AI Detection
Edit the `performAIDetection` method in app.js to:
- Change detection logic
- Adjust confidence thresholds
- Add new PPE categories
- Integrate real AI APIs

## 📄 File Structure

```
SnapSafe/
├── index.html              # Main HTML structure
├── styles.css              # Complete styling and responsive design
├── app.js                  # Application logic and state management
├── manifest.json           # PWA manifest
├── service-worker.js       # Offline support
├── icon-192.svg           # App icon (192x192)
├── icon-512.svg           # App icon (512x512)
└── README.md              # This file
```

## 🌐 Browser Support

- ✅ Chrome/Edge 90+
- ✅ Safari 14+
- ✅ Firefox 88+
- ✅ iOS Safari 14+
- ✅ Chrome Android 90+

## 📝 Legal & Compliance

This application provides tools for:
- **OSHA Compliance**: Document PPE usage and enforcement
- **Workplace Safety**: Track and improve compliance rates
- **Legal Defense**: Comprehensive audit trails and timestamped records
- **Insurance**: Evidence of safety program implementation

**Disclaimer**: This software is provided as-is. Consult with legal and safety professionals for your specific compliance requirements.

## 🤝 Contributing

To enhance the application:
1. Fork the repository
2. Make improvements
3. Test thoroughly
4. Submit pull request

### Enhancement Ideas
- Multi-language support
- Advanced analytics dashboard
- Email notifications
- SMS alerts
- Integration with HR systems
- Barcode/QR code scanning
- Location tracking
- Team management
- Shift scheduling
- Training module integration

## 📞 Support

For issues or questions:
1. Check browser console for errors
2. Verify all files are served correctly
3. Test in incognito/private mode
4. Clear browser cache and LocalStorage

## 📜 License

MIT License - Free to use and modify for personal and commercial projects.

## 🎓 Demo Credentials

The application accepts any username/password for demonstration:
- Enter any username (e.g., "john.doe", "supervisor1")
- Enter any password
- Select role: Worker or Supervisor
- Click Login

Each session is independent and stored in browser LocalStorage.

## 🚀 Quick Start

1. **Clone or download** this repository
2. **Serve files** using any web server
3. **Open browser** to localhost
4. **Login** with any credentials
5. **Test worker flow**: Upload photo, check PPE, submit
6. **Test supervisor flow**: Login as supervisor, review submission
7. **Export logs**: Download JSON/CSV audit reports

## 📈 Future Enhancements

### 🔥 Firebase Integration (In Progress)

**Status:** Architecture designed, implementation starting

We're migrating from localStorage to Firebase for:
- ☁️ **Cloud Database** - Real-time sync across devices
- 🔐 **Secure Authentication** - Enterprise-grade security
- 📸 **Cloud Storage** - Encrypted photo storage
- 🤖 **AI Detection** - Google Cloud Vision API
- 📧 **Email Notifications** - Automated alerts
- 📊 **Advanced Analytics** - Compliance insights

#### Firebase Setup Guide

**Step 1: Create Firebase Project**
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project" → Name it "SnapSafe"
3. Enable Google Analytics → Create project

**Step 2: Enable Services**
- **Authentication**: Email/Password sign-in
- **Firestore Database**: Real-time NoSQL database
- **Storage**: Encrypted file storage
- **Cloud Functions**: Email notifications

**Step 3: Get Configuration**
1. Project Settings → Your apps → Web app
2. Copy firebaseConfig object
3. Create `firebase-config.js` (add to .gitignore!)

**Step 4: Deploy Security Rules**
```javascript
// Firestore Rules - Strict access control
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    match /submissions/{submissionId} {
      allow create: if request.auth != null;
      allow read: if request.auth != null;
      allow update: if request.auth != null && 
                    hasRole('supervisor') || hasRole('admin');
    }
  }
}
```

#### Google Cloud Vision AI

**What It Does:**
- Detects PPE items automatically
- Verifies proper wearing
- Identifies missing equipment
- Confidence scoring

**Setup:**
1. Enable Cloud Vision API in Google Cloud Console
2. Configure in Firebase Functions
3. $1.50 per 1,000 images (free tier: 1,000/month)

**Detected Equipment:**
- ✅ Hard hats
- ✅ Safety vests  
- ✅ Safety glasses
- ✅ Gloves
- ✅ Safety boots

#### Cost Estimate

**Free Tier (Small Companies):**
- Firebase: FREE (1GB storage, 50K reads/day)
- Cloud Vision: FREE (1,000 images/month)

**Paid (Growing Companies):**
- Firebase: $5-25/month
- Cloud Vision: $5-20/month
- **Total: $10-50/month**

#### Security Features

🔒 **Enterprise-Grade Protection:**
- Encryption at rest and in transit
- Role-based access control
- Audit logging
- HTTPS only
- Security rules at database level
- No data leakage risk
- GDPR/CCPA compliant

### 📱 Mobile App Deployment

**iOS (Apple App Store)**
- ✅ Platform configured
- ✅ Capacitor integrated
- 📄 See [IOS_DEPLOYMENT_GUIDE.md](IOS_DEPLOYMENT_GUIDE.md)
- ⚠️ Requires Mac + Xcode ($99/year)

**Android (Google Play)**
- Coming soon
- Can build on Windows/Linux
- $25 one-time fee

### Ready-to-implement features:
- [ ] Firebase backend (designed, ready to code)
- [ ] Real AI detection (Google Vision API)
- [ ] Push notifications
- [ ] Multi-company support
- [ ] Advanced reporting
- [ ] Mobile app (iOS ready, Android coming)
- [ ] Biometric authentication
- [ ] Offline queue management
- [ ] Photo annotations
- [ ] Safety incident reporting

---

**Built with ❤️ for workplace safety**
**Designed for 🔒 maximum data security**
