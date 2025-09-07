import { useState, useCallback, useEffect, useRef } from 'react';
import { StartStopBar } from './components/StartStopBar';
import { LiveView } from './components/LiveView';
import { FinalizedList } from './components/FinalizedList';
import { ExportPanel } from './components/ExportPanel';
import { StatusBar } from './components/StatusBar';
import { useWebSocket } from './hooks/useWebSocket';
import { useAudioCapture } from './hooks/useAudioCapture';
import type { 
  WebSocketMessage, 
  TranslationWindow, 
  LanguageDirection, 
  SessionStatus,
  WindowMessage 
} from './types/websocket';

const WS_URL = 'ws://localhost:8080/ws/translate';

function App() {
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>('idle');
  const [languageDirection, setLanguageDirection] = useState<LanguageDirection>('ja-th');
  const [currentWindow, setCurrentWindow] = useState<TranslationWindow | null>(null);
  const [finalizedWindows, setFinalizedWindows] = useState<TranslationWindow[]>([]);
  const [windowIndex, setWindowIndex] = useState(0);
  const [packetsPerSecond, setPacketsPerSecond] = useState(0);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  
  const packetCountRef = useRef(0);
  const lastPacketTimeRef = useRef<number>(0);

  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    const now = Date.now();
    
    switch (message.type) {
      case 'ready':
        setSessionStatus('live');
        break;
        
      case 'window':
        const windowMsg = message as WindowMessage;
        const translationWindow: TranslationWindow = {
          id: `${windowMsg.windowStartMs}-${windowMsg.windowEndMs}`,
          windowStartMs: windowMsg.windowStartMs,
          windowEndMs: windowMsg.windowEndMs,
          transcript: windowMsg.transcript,
          translation: windowMsg.translation,
          isFinal: windowMsg.isFinal,
          timestamp: new Date()
        };
        
        if (windowMsg.isFinal) {
          setFinalizedWindows(prev => [...prev, translationWindow]);
          setCurrentWindow(null);
        } else {
          setCurrentWindow(translationWindow);
          setWindowIndex(prev => prev + 1);
        }
        
        // Calculate latency (rough estimate)
        if (lastPacketTimeRef.current > 0) {
          setLatencyMs(now - lastPacketTimeRef.current);
        }
        break;
        
      case 'closed':
        setSessionStatus('stopped');
        break;
        
      case 'error':
        console.error('WebSocket error:', message.message);
        setSessionStatus('idle');
        break;
    }
  }, []);

  const { 
    connectionStatus, 
    connect, 
    disconnect, 
    sendInit, 
    sendStop, 
    sendBinaryData,
    isReady 
  } = useWebSocket({
    url: WS_URL,
    onMessage: handleWebSocketMessage,
    onError: (error) => console.error('WebSocket error:', error),
    onClose: (event) => console.log('WebSocket closed:', event)
  });

  const handleAudioData = useCallback((audioData: ArrayBuffer) => {
    if (sessionStatus === 'live' && isReady) {
      sendBinaryData(audioData);
      packetCountRef.current++;
      lastPacketTimeRef.current = Date.now();
    }
  }, [sessionStatus, isReady, sendBinaryData]);

  const {
    isCapturing,
    hasPermission,
    error: audioError,
    requestPermission,
    startCapture,
    stopCapture
  } = useAudioCapture({
    onAudioData: handleAudioData,
    sampleRate: 16000,
    chunkDurationMs: 250
  });

  // Calculate packets per second
  useEffect(() => {
    const interval = setInterval(() => {
      setPacketsPerSecond(packetCountRef.current);
      packetCountRef.current = 0;
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleStart = useCallback(async () => {
    if (sessionStatus !== 'idle') return;

    setSessionStatus('starting');
    
    try {
      // Request microphone permission if not already granted
      if (hasPermission !== true) {
        const granted = await requestPermission();
        if (!granted) {
          setSessionStatus('idle');
          return;
        }
      }

      // Connect to WebSocket
      connect();
      
      // Wait for connection to be ready
      const checkReady = () => {
        if (isReady) {
          // Send initialization message
          const [sourceLang, targetLang] = languageDirection.split('-') as [string, string];
          sendInit({
            type: 'init',
            sourceLang: sourceLang as 'auto' | 'ja' | 'th',
            targetLang: targetLang as 'ja' | 'th',
            sampleRate: 16000,
            format: 'pcm16le'
          });

          // Start audio capture
          startCapture();
          
          // Reset state
          setCurrentWindow(null);
          setFinalizedWindows([]);
          setWindowIndex(0);
        } else {
          setTimeout(checkReady, 100);
        }
      };
      
      checkReady();
      
    } catch (error) {
      console.error('Failed to start session:', error);
      setSessionStatus('idle');
    }
  }, [sessionStatus, hasPermission, requestPermission, connect, isReady, languageDirection, sendInit, startCapture]);

  const handleStop = useCallback(() => {
    if (sessionStatus !== 'live') return;

    setSessionStatus('stopping');
    
    // Stop audio capture
    stopCapture();
    
    // Send stop message
    sendStop();
    
    // Disconnect WebSocket
    setTimeout(() => {
      disconnect();
      setSessionStatus('stopped');
    }, 1000);
  }, [sessionStatus, stopCapture, sendStop, disconnect]);

  const handleLanguageChange = useCallback((direction: LanguageDirection) => {
    if (sessionStatus === 'idle' || sessionStatus === 'stopped') {
      setLanguageDirection(direction);
    }
  }, [sessionStatus]);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 text-center">
            Live Speech Translation
          </h1>
          <p className="text-center text-gray-600 mt-2">
            Real-time Japanese ↔ Thai translation with 5-second updates
          </p>
        </div>

        <div className="space-y-6">
          <StartStopBar
            sessionStatus={sessionStatus}
            languageDirection={languageDirection}
            onStart={handleStart}
            onStop={handleStop}
            onLanguageChange={handleLanguageChange}
            disabled={connectionStatus === 'error' || hasPermission === false}
          />

          <LiveView
            currentWindow={currentWindow}
            windowIndex={windowIndex}
            isLive={sessionStatus === 'live'}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <FinalizedList finalizedWindows={finalizedWindows} />
            <ExportPanel 
              finalizedWindows={finalizedWindows}
              currentWindow={currentWindow}
            />
          </div>

          <StatusBar
            connectionStatus={connectionStatus}
            sessionStatus={sessionStatus}
            packetsPerSecond={packetsPerSecond}
            latencyMs={latencyMs}
            hasAudioPermission={hasPermission}
            audioError={audioError}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
