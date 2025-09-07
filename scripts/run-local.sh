#!/bin/bash

# Live Speech Translation - Local Development Script

set -e

echo "🚀 Starting Live Speech Translation System"

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from template..."
    cp .env.example .env
    echo "📝 Please edit .env file with your OpenAI API key before continuing"
    exit 1
fi

# Source environment variables
source .env

# Check if OpenAI API key is set
if [ "$OPENAI_API_KEY" = "your-openai-api-key-here" ] || [ -z "$OPENAI_API_KEY" ]; then
    echo "❌ Please set your OPENAI_API_KEY in the .env file"
    exit 1
fi

echo "✅ Environment configured"

# Function to check if port is in use
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
        echo "⚠️  Port $port is already in use"
        return 1
    fi
    return 0
}

# Check required ports
if ! check_port 8080; then
    echo "❌ Backend port 8080 is in use. Please stop the service or change the port."
    exit 1
fi

if ! check_port 5173; then
    echo "⚠️  Frontend port 5173 is in use. Vite will try to use the next available port."
fi

# Start backend in background
echo "🔧 Starting Spring Boot backend..."
cd backend
./mvnw spring-boot:run > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

echo "⏳ Waiting for backend to start..."
sleep 10

# Check if backend is running
if ! curl -s http://localhost:8080/api/health > /dev/null; then
    echo "❌ Backend failed to start. Check backend.log for details."
    kill $BACKEND_PID 2>/dev/null || true
    exit 1
fi

echo "✅ Backend started successfully"

# Start frontend
echo "🎨 Starting React frontend..."
cd frontend
npm install
npm run dev &
FRONTEND_PID=$!
cd ..

echo "✅ System started successfully!"
echo ""
echo "📱 Frontend: http://localhost:5173"
echo "🔧 Backend:  http://localhost:8080"
echo "🩺 Health:   http://localhost:8080/api/health"
echo ""
echo "📋 To stop the system:"
echo "   kill $BACKEND_PID $FRONTEND_PID"
echo ""
echo "📊 Logs:"
echo "   Backend: tail -f backend.log"
echo "   Frontend: Check the terminal output above"

# Save PIDs for cleanup script
echo "$BACKEND_PID" > .backend.pid
echo "$FRONTEND_PID" > .frontend.pid

# Wait for user interrupt
trap 'echo "🛑 Stopping services..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; rm -f .backend.pid .frontend.pid; exit 0' INT

echo "Press Ctrl+C to stop all services"
wait
