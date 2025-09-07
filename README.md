# Live Speech Translation System

A real-time speech translation system that provides synchronous Japanese ↔ Thai translation with 5-second window updates. The system streams microphone audio to a Spring Boot backend, performs speech-to-text using OpenAI Whisper, translates with ChatGPT, and updates the React frontend every 5 seconds.

## Features

- **Real-time Translation**: Live audio streaming with 5-second windowed updates
- **Bidirectional Support**: Japanese ↔ Thai translation with auto-detection
- **Modern UI**: React + TypeScript frontend with Tailwind CSS
- **WebSocket Communication**: Efficient bi-directional real-time communication
- **Export Functionality**: Copy to clipboard or download translation sessions
- **Performance Monitoring**: Real-time latency and packet rate monitoring

## Tech Stack

### Frontend
- React 18 + TypeScript
- Vite build tool
- Tailwind CSS for styling
- Web Audio API for microphone capture
- WebSocket for real-time communication

### Backend
- Java 21 + Spring Boot 3
- Spring WebFlux (Reactive)
- WebSocket support
- OpenAI API integration (Whisper + ChatGPT)
- OkHttp for HTTP client

### AI Services
- **STT**: OpenAI Whisper API (whisper-1 model)
- **Translation**: OpenAI ChatGPT (gpt-4o-mini model, temperature 0.2)

## Prerequisites

- Java 21 or higher
- Node.js 18 or higher
- OpenAI API key
- Docker (optional, for containerized deployment)

## Quick Start

### 1. Clone and Setup

```bash
git clone <repository-url>
cd live-speech-translator
cp .env.example .env
```

### 2. Configure Environment

Edit `.env` file with your OpenAI API key:

```env
OPENAI_API_KEY=your-openai-api-key-here
OPENAI_TRANSLATE_MODEL=gpt-4o-mini
OPENAI_STT_MODEL=whisper-1
```

### 3. Run with Docker (Recommended)

```bash
# Build and start all services
docker-compose up --build

# Access the application
# Frontend: http://localhost:5173
# Backend API: http://localhost:8080
```

### 4. Run Locally (Development)

#### Backend
```bash
cd backend
./mvnw spring-boot:run
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Usage

1. **Start Translation**: Click "Start Translation" button
2. **Grant Permissions**: Allow microphone access when prompted
3. **Select Languages**: Choose translation direction (JA→TH, TH→JA, Auto)
4. **Speak**: The system will capture audio and update translations every 5 seconds
5. **Monitor**: Watch the live window for current translations
6. **Review**: Finalized segments appear in the history panel
7. **Export**: Copy or download your translation session
8. **Stop**: Click "Stop Translation" to end the session

## System Architecture

### WebSocket Protocol

**Client → Server Messages:**
```json
// Initialize session
{
  "type": "init",
  "sourceLang": "ja|th|auto",
  "targetLang": "ja|th",
  "sampleRate": 16000,
  "format": "pcm16le"
}

// Stop session
{ "type": "stop" }

// Binary audio data (PCM16LE frames)
```

**Server → Client Messages:**
```json
// Session ready
{ "type": "ready" }

// Translation window (every 5 seconds)
{
  "type": "window",
  "windowStartMs": 123450,
  "windowEndMs": 128450,
  "transcript": "recognized speech",
  "translation": "translated text",
  "isFinal": false
}

// Session closed
{ "type": "closed" }

// Error occurred
{
  "type": "error",
  "message": "error description"
}
```

### Audio Processing

1. **Capture**: Web Audio API captures microphone at 16kHz mono
2. **Chunking**: Audio split into 250-500ms PCM16LE chunks
3. **Streaming**: Chunks sent via WebSocket to backend
4. **Windowing**: Backend buffers audio into 5-second windows
5. **STT**: OpenAI Whisper processes audio windows
6. **Translation**: ChatGPT translates recognized text
7. **Response**: Combined transcript + translation sent to frontend

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | - | OpenAI API key (required) |
| `OPENAI_TRANSLATE_MODEL` | `gpt-4o-mini` | ChatGPT model for translation |
| `OPENAI_STT_MODEL` | `whisper-1` | Whisper model for STT |
| `MAX_SESSION_MINUTES` | `30` | Maximum session duration |
| `MAX_CONCURRENT_SESSIONS` | `10` | Maximum concurrent sessions |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Allowed CORS origins |

### Performance Tuning

- **Chunk Size**: Adjust `chunkDurationMs` (250-500ms) for latency vs accuracy
- **Window Size**: Currently fixed at 5 seconds for cost efficiency
- **Model Selection**: Use `gpt-4o-mini` for speed, `gpt-4` for quality
- **Temperature**: Set to 0.2 for consistent translations

## Testing

### WebSocket Connection Test

```bash
cd scripts
node test-websocket.js
```

### Manual Testing

1. **Health Check**: `curl http://localhost:8080/api/health`
2. **WebSocket**: Use browser dev tools to test WebSocket connection
3. **Audio**: Test microphone permissions and audio capture

## API Endpoints

- `GET /api/health` - Health check endpoint
- `WS /ws/translate` - WebSocket endpoint for translation sessions

## Troubleshooting

### Common Issues

1. **Microphone Permission Denied**
   - Ensure HTTPS or localhost for microphone access
   - Check browser permissions settings

2. **WebSocket Connection Failed**
   - Verify backend is running on port 8080
   - Check CORS configuration
   - Ensure WebSocket URL is correct

3. **OpenAI API Errors**
   - Verify API key is valid and has sufficient credits
   - Check rate limits and quotas
   - Ensure models (whisper-1, gpt-4o-mini) are accessible

4. **Audio Quality Issues**
   - Check microphone quality and positioning
   - Adjust chunk size for better/worse quality trade-off
   - Ensure stable internet connection

### Logs and Debugging

- **Backend Logs**: Check Spring Boot console output
- **Frontend Logs**: Open browser developer console
- **WebSocket**: Monitor WebSocket frames in browser dev tools
- **Audio**: Check Web Audio API status and permissions

## Development

### Project Structure

```
live-speech-translator/
├── backend/                 # Spring Boot backend
│   ├── src/main/java/
│   │   └── com/translator/
│   │       ├── config/      # WebSocket & CORS config
│   │       ├── controller/  # REST controllers
│   │       ├── model/       # Data models
│   │       ├── service/     # Business logic
│   │       └── websocket/   # WebSocket handlers
│   └── pom.xml
├── frontend/                # React frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/          # Custom hooks
│   │   └── types/          # TypeScript types
│   └── package.json
├── docker/                  # Docker configurations
├── scripts/                 # Test scripts
└── docker-compose.yml
```

### Adding Features

1. **New Languages**: Update language options in frontend and backend
2. **Different Models**: Modify OpenAI client configuration
3. **Audio Formats**: Extend audio processing pipeline
4. **UI Enhancements**: Add components to React frontend

## License

This project is licensed under the MIT License.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review logs for error messages
3. Test with the provided scripts
4. Open an issue with detailed information
