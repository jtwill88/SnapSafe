#!/bin/bash
# Firebase Setup and Deployment Script

echo "🔥 Firebase Setup for SnapSafe"
echo "================================"
echo ""

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found. Installing..."
    npm install -g firebase-tools
else
    echo "✅ Firebase CLI is installed"
fi

echo ""
echo "📋 Setup Options:"
echo "1. Login to Firebase (opens browser)"
echo "2. Deploy Firestore Rules"
echo "3. Deploy Storage Rules"
echo "4. Deploy All Rules"
echo "5. Start Firebase Emulator (for local testing)"
echo ""

read -p "Choose an option (1-5): " choice

case $choice in
    1)
        echo "🔐 Opening browser for Firebase login..."
        firebase login
        ;;
    2)
        echo "📤 Deploying Firestore rules..."
        firebase deploy --only firestore:rules
        ;;
    3)
        echo "📤 Deploying Storage rules..."
        firebase deploy --only storage
        ;;
    4)
        echo "📤 Deploying all rules..."
        firebase deploy --only firestore:rules,storage
        ;;
    5)
        echo "🚀 Starting Firebase Emulator..."
        firebase emulators:start
        ;;
    *)
        echo "❌ Invalid option"
        ;;
esac
