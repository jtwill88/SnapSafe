# 🏗️ SnapSafe Firebase Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│                        (index.html)                             │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                ┌───────────┴──────────┐
                │                      │
        ┌───────▼────────┐    ┌───────▼────────┐
        │ Firebase Setup │    │  Main App      │
        │ (Module Script)│    │  (app.js)      │
        └───────┬────────┘    └───────┬────────┘
                │                     │
    ┌───────────┴───────┐            │
    │                   │            │
┌───▼───────┐  ┌────────▼────┐      │
│ firebase-  │  │ firebase-   │      │
│ config.js  │  │ service.js  │      │
│ (YOUR      │  │ (Firebase   │      │
│ CREDS)     │  │  SDK API)   │      │
└───┬────────┘  └────┬────────┘      │
    │                │               │
    │    ┌───────────▼───────┐       │
    │    │                   │       │
    └────▶  firebase-        ◀───────┘
         │  integration.js  │
         │  (Hybrid Logic)  │
         └────────┬──────────┘
                  │
      ┌───────────┴───────────┐
      │                       │
      ▼                       ▼
┌────────────┐         ┌──────────────┐
│ Firebase   │         │ localStorage │
│ Cloud      │         │ (Fallback)   │
└────────────┘         └──────────────┘
```

---

## Data Flow Diagrams

### 1. User Registration Flow

```
┌──────┐
│ User │ Clicks "Register"
└───┬──┘
    │
    ▼
┌──────────────────┐
│ app.js           │
│ handleEmployee   │
│ Registration()   │
└────────┬─────────┘
         │ email, password, userData
         ▼
┌────────────────────────┐
│ firebase-integration.js│
│ registerUser()         │
└────────┬───────────────┘
         │
         ▼
┌─────────────────────┐
│ firebase-service.js │
│ registerUser()      │
└────────┬────────────┘
         │
         ├──────────────────┐
         │                  │
         ▼                  ▼
┌──────────────┐    ┌─────────────┐
│ Firebase Auth│    │  Firestore  │
│ Create User  │    │  /users/    │
│ with Email   │    │  {userData} │
└──────────────┘    └─────────────┘
         │                  │
         └──────┬───────────┘
                │
                ▼
         ┌─────────────┐
         │ Audit Log   │
         │ Created     │
         └─────────────┘
```

### 2. PPE Submission Flow

```
┌──────┐
│Worker│ Takes photos & submits
└───┬──┘
    │
    ▼
┌────────────────┐
│ app.js         │
│ handleSubmit() │
└────────┬───────┘
         │ submission data + base64 photos
         ▼
┌────────────────────────┐
│ firebase-integration.js│
│ createSubmission()     │
└────────┬───────────────┘
         │
         ├──────────────────┬──────────────────┐
         │                  │                  │
         ▼                  ▼                  ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│Upload Photos │   │Upload        │   │Create        │
│to Storage    │   │Signature     │   │Submission    │
│/ppe-photos/  │   │/signatures/  │   │in Firestore  │
└──────┬───────┘   └──────┬───────┘   └──────┬───────┘
       │                  │                  │
       └──────────────────┼──────────────────┘
                          │ URLs + data
                          ▼
                  ┌───────────────┐
                  │  Firestore    │
                  │ /submissions/ │
                  │  {document}   │
                  └───────────────┘
```

### 3. Supervisor Approval Flow

```
┌────────────┐
│ Supervisor │ Approves/Denies
└──────┬─────┘
       │
       ▼
┌────────────────────┐
│ app.js             │
│ approveSubmission()│
└────────┬───────────┘
         │ submissionId, updates
         ▼
┌────────────────────────┐
│ firebase-integration.js│
│ updateSubmission()     │
└────────┬───────────────┘
         │
         ▼
┌─────────────────────┐
│ firebase-service.js │
│ updateSubmission()  │
└────────┬────────────┘
         │
         ├─────────────────────┐
         │                     │
         ▼                     ▼
┌──────────────────┐   ┌──────────────┐
│ Firestore        │   │ Audit Log    │
│ /submissions/    │   │ /auditLogs/  │
│ {status updated} │   │ {log entry}  │
└──────────────────┘   └──────────────┘
```

---

## Firebase Collections Structure

```
Firestore Database
├── /users/{userId}
│   ├── email: string
│   ├── name: string
│   ├── role: "worker" | "supervisor" | "admin"
│   ├── companyId: string
│   ├── employeeId: string
│   ├── createdAt: timestamp
│   └── updatedAt: timestamp
│
├── /submissions/{submissionId}
│   ├── id: string
│   ├── userId: string
│   ├── companyId: string
│   ├── worker: string
│   ├── timestamp: timestamp
│   ├── checkType: "check-in" | "check-out"
│   ├── photos: {
│   │   "hard-hat": "https://storage.../photo.jpg"
│   │   "safety-vest": "https://storage.../photo.jpg"
│   │   ...
│   │}
│   ├── signature: "https://storage.../signature.png"
│   ├── ppeItems: ["hard-hat", "safety-vest", ...]
│   ├── aiEnabled: boolean
│   ├── aiResults: {
│   │   detected: ["hard-hat", ...]
│   │   confidence: {"hard-hat": 95, ...}
│   │   overall: 92
│   │}
│   ├── status: "pending" | "approved" | "denied"
│   ├── reviewedBy: string
│   ├── reviewedAt: timestamp
│   ├── supervisorNotes: string
│   └── notes: string
│
├── /auditLogs/{logId}
│   ├── userId: string
│   ├── action: "user_registered" | "user_login" | "submission_created" | ...
│   ├── details: string
│   ├── timestamp: timestamp
│   ├── submissionId: string (optional)
│   └── companyId: string (optional)
│
└── /config/app
    ├── requiredPPE: {
    │   "hard-hat": true,
    │   "safety-vest": true,
    │   ...
    │}
    ├── aiEnabled: boolean
    ├── acknowledgementText: string
    └── updatedAt: timestamp
```

---

## Cloud Storage Structure

```
Firebase Storage
├── /ppe-photos/
│   └── {userId}/
│       ├── 1704067200000_hard-hat.jpg
│       ├── 1704067200001_safety-vest.jpg
│       └── 1704067200002_safety-glasses.jpg
│
├── /signatures/
│   └── {userId}/
│       └── 1704067200000_signature.png
│
└── /company-assets/
    ├── logo.png
    └── banner.jpg
```

---

## Security Rules Architecture

### Firestore Security Rules

```
┌──────────────────────────────────────┐
│       Request to Firestore           │
└───────────────┬──────────────────────┘
                │
                ▼
        ┌───────────────┐
        │ Is user       │─── NO ──▶ ❌ DENY
        │ authenticated?│
        └───────┬───────┘
                │ YES
                ▼
        ┌───────────────┐
        │ Check user    │
        │ role & rules  │
        └───────┬───────┘
                │
    ┌───────────┼───────────┐
    │           │           │
    ▼           ▼           ▼
┌────────┐ ┌────────┐ ┌─────────┐
│Worker  │ │Supervisor│ │Admin  │
│Rules   │ │Rules     │ │Rules  │
└───┬────┘ └────┬─────┘ └────┬──┘
    │           │            │
    ▼           ▼            ▼
┌─────────────────────────────┐
│ • Read own data             │
│ • Create submissions        │
│ • Read own submissions      │
└─────────────────────────────┘
    │           │            │
    │           ▼            │
    │   ┌──────────────┐    │
    │   │ + Read all   │    │
    │   │   company    │    │
    │   │   submissions│    │
    │   │ + Approve/   │    │
    │   │   Deny       │    │
    │   └──────────────┘    │
    │                       │
    │                       ▼
    │              ┌─────────────┐
    │              │ + Full access│
    │              │ + Manage     │
    │              │   users      │
    │              │ + Config     │
    │              └─────────────┘
    │                       │
    └───────────┬───────────┘
                │
                ▼
        ┌───────────────┐
        │ Allow/Deny    │
        │ request       │
        └───────────────┘
```

### Storage Security Rules

```
┌──────────────────────────────────────┐
│       Upload to Storage              │
└───────────────┬──────────────────────┘
                │
                ▼
        ┌───────────────┐
        │ Is user       │─── NO ──▶ ❌ DENY
        │ authenticated?│
        └───────┬───────┘
                │ YES
                ▼
        ┌───────────────┐
        │ Check path &  │
        │ file rules    │
        └───────┬───────┘
                │
    ┌───────────┼───────────┐
    │           │           │
    ▼           ▼           ▼
┌─────────┐ ┌─────────┐ ┌──────────┐
│Own      │ │File     │ │Size      │
│Folder?  │ │is image?│ │< 10MB?   │
└────┬────┘ └────┬────┘ └─────┬────┘
     │ YES       │ YES        │ YES
     └───────────┴────────────┘
                 │
                 ▼
         ┌───────────────┐
         │ ✅ ALLOW      │
         │    Upload     │
         └───────────────┘
```

---

## Hybrid Mode Architecture

```
┌───────────────────────────────────┐
│    App starts                     │
└────────────┬──────────────────────┘
             │
             ▼
    ┌────────────────┐
    │ Check Firebase │
    │ available?     │
    └────────┬───────┘
             │
      ┌──────┴──────┐
      │             │
      ▼             ▼
  YES: Firebase  NO: localStorage
      │             │
      ▼             ▼
┌──────────────┐ ┌──────────────┐
│ Cloud Mode   │ │ Local Mode   │
├──────────────┤ ├──────────────┤
│ • Firebase   │ │ • localStorage│
│   Auth       │ │   simulation │
│ • Firestore  │ │ • Base64     │
│   database   │ │   photos     │
│ • Cloud      │ │ • Local      │
│   Storage    │ │   data       │
│ • Real-time  │ │ • No sync    │
│   sync       │ │              │
└──────────────┘ └──────────────┘
      │             │
      └──────┬──────┘
             │
             ▼
    ┌────────────────┐
    │ App functions  │
    │ normally       │
    └────────────────┘
```

---

## Code Module Relationships

```
┌─────────────────────────────────────────────┐
│          index.html (Entry Point)           │
└─────────────────┬───────────────────────────┘
                  │
    ┌─────────────┴─────────────┐
    │                           │
    ▼                           ▼
┌──────────┐              ┌──────────┐
│ Module   │              │ Regular  │
│ Scripts  │              │ Script   │
└─────┬────┘              └────┬─────┘
      │                        │
      ├─ firebase-config.js    └─ app.js (main)
      ├─ firebase-service.js        │
      └─ (imported as modules)      │
                                    │
      ┌─────────────────────────────┘
      │
      ▼
┌──────────────────────┐
│ firebase-            │
│ integration.js       │
│ (global singleton)   │
└──────┬───────────────┘
       │
       │ provides methods to app.js:
       ├─ registerUser()
       ├─ loginUser()
       ├─ createSubmission()
       ├─ updateSubmission()
       ├─ getSubmissions()
       └─ etc...
```

---

## Authentication Flow

```
┌──────────┐
│ User     │
│ enters   │
│ email &  │
│ password │
└────┬─────┘
     │
     ▼
┌──────────────────┐
│ firebase-        │
│ integration      │
│ loginUser()      │
└────┬─────────────┘
     │
     ▼
┌──────────────────┐
│ firebase-service │
│ signInWith...()  │
└────┬─────────────┘
     │
     ▼
┌──────────────────┐
│ Firebase Auth    │
│ verifies         │
│ credentials      │
└────┬─────────────┘
     │
     ├──── Valid ────▶ ┌──────────────┐
     │                 │ Get user doc │
     │                 │ from /users/ │
     │                 └──────┬───────┘
     │                        │
     │                        ▼
     │                 ┌──────────────┐
     │                 │ Return user  │
     │                 │ + userData   │
     │                 └──────┬───────┘
     │                        │
     └──── Invalid ───────────┘
                              │
                              ▼
                       ┌──────────────┐
                       │ App updates  │
                       │ currentUser  │
                       │ & shows      │
                       │ dashboard    │
                       └──────────────┘
```

---

## Real-time Subscription Architecture

```
┌──────────────┐
│ Supervisor   │
│ opens        │
│ dashboard    │
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│ app.js           │
│ subscribeToSubs()│
└──────┬───────────┘
       │
       ▼
┌────────────────────────┐
│ firebase-integration   │
│ subscribeToSubmissions│
└──────┬─────────────────┘
       │
       ▼
┌──────────────────┐
│ firebase-service │
│ onSnapshot()     │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ Firestore        │
│ Real-time        │
│ listener         │
└──────┬───────────┘
       │
       │ When data changes:
       ▼
┌──────────────────┐
│ Callback fires   │
│ with new data    │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ UI updates       │
│ automatically    │
└──────────────────┘
```

---

## File Dependency Graph

```
index.html
    ├── styles.css
    ├── manifest.json
    │
    ├── (Module Scripts)
    │   ├── firebase-config.js
    │   │   └── exports: firebaseConfig
    │   │
    │   └── firebase-service.js
    │       ├── imports: firebaseConfig
    │       ├── imports: Firebase SDK (CDN)
    │       └── exports: firebaseService
    │
    ├── firebase-integration.js
    │   ├── uses: window.firebaseService
    │   └── exports: window.firebaseIntegration
    │
    └── app.js
        ├── uses: window.firebaseIntegration
        └── class: SnapSafeApp
```

---

## Summary

This architecture provides:

✅ **Separation of Concerns**
- Config, service, integration, and app layers are separate

✅ **Flexibility**
- Works with or without Firebase automatically

✅ **Security**
- Multi-layer security with Firebase rules

✅ **Scalability**
- Cloud infrastructure handles growth

✅ **Maintainability**
- Clear module boundaries and responsibilities

✅ **User Experience**
- Real-time updates and fast performance
