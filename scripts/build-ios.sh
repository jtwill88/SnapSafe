#!/bin/bash

# SnapSafe iOS Build Script
echo "🔨 Building SnapSafe for iOS..."

# Copy latest files to www directory
echo "📁 Copying files to www..."
cp *.html *.css *.js *.svg www/ 2>/dev/null
cp manifest.json www/ 2>/dev/null

# Sync with Capacitor
echo "🔄 Syncing with Capacitor..."
npx cap sync ios

echo "✅ Build complete!"
echo "📱 Next step: npx cap open ios (requires Mac with Xcode)"
