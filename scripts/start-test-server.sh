#!/bin/bash
# Start SnapSafe Test Server

echo "🚀 Starting SnapSafe Test Server..."
echo ""

# Kill any existing http-server on port 8000
lsof -ti:8000 | xargs kill -9 2>/dev/null

# Start server
cd /workspaces/SnapSafe
npx http-server -p 8000 -c-1 &
SERVER_PID=$!

echo "✅ Server started on http://localhost:8000"
echo "📝 Server PID: $SERVER_PID"
echo ""
echo "📄 Available pages:"
echo "   - Main App: http://localhost:8000/index.html"
echo "   - Firebase Test: http://localhost:8000/tests/firebase-test.html"
echo "   - Viewer: http://localhost:8000/viewer.html"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Wait for server to fully start
sleep 2

# Try to open in browser
if command -v xdg-open &> /dev/null; then
    xdg-open "http://localhost:8000/tests/firebase-test.html"
elif command -v open &> /dev/null; then
    open "http://localhost:8000/tests/firebase-test.html"
fi

# Keep script running
wait $SERVER_PID
