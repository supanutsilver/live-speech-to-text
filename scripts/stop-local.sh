#!/bin/bash

# Live Speech Translation - Stop Local Services Script

echo "🛑 Stopping Live Speech Translation System"

# Stop services using saved PIDs
if [ -f .backend.pid ]; then
    BACKEND_PID=$(cat .backend.pid)
    if kill -0 $BACKEND_PID 2>/dev/null; then
        echo "🔧 Stopping backend (PID: $BACKEND_PID)..."
        kill $BACKEND_PID
        sleep 2
        if kill -0 $BACKEND_PID 2>/dev/null; then
            echo "⚠️  Force killing backend..."
            kill -9 $BACKEND_PID
        fi
    fi
    rm -f .backend.pid
fi

if [ -f .frontend.pid ]; then
    FRONTEND_PID=$(cat .frontend.pid)
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        echo "🎨 Stopping frontend (PID: $FRONTEND_PID)..."
        kill $FRONTEND_PID
        sleep 2
        if kill -0 $FRONTEND_PID 2>/dev/null; then
            echo "⚠️  Force killing frontend..."
            kill -9 $FRONTEND_PID
        fi
    fi
    rm -f .frontend.pid
fi

# Clean up any remaining processes on the ports
echo "🧹 Cleaning up ports..."
lsof -ti:8080 | xargs kill -9 2>/dev/null || true
lsof -ti:5173 | xargs kill -9 2>/dev/null || true

# Clean up log files
rm -f backend.log

echo "✅ All services stopped successfully"
