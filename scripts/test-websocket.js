#!/usr/bin/env node

const WebSocket = require('ws');

const WS_URL = 'ws://localhost:8080/ws/translate';

function testWebSocketConnection() {
    console.log('Testing WebSocket connection to:', WS_URL);
    
    const ws = new WebSocket(WS_URL);
    
    ws.on('open', function open() {
        console.log('✅ WebSocket connected successfully');
        
        // Send init message
        const initMessage = {
            type: 'init',
            sourceLang: 'ja',
            targetLang: 'th',
            sampleRate: 16000,
            format: 'pcm16le'
        };
        
        console.log('📤 Sending init message:', JSON.stringify(initMessage));
        ws.send(JSON.stringify(initMessage));
        
        // Simulate window messages every 5 seconds
        let windowCount = 0;
        const interval = setInterval(() => {
            windowCount++;
            const mockWindow = {
                type: 'window',
                windowStartMs: Date.now() - 5000,
                windowEndMs: Date.now(),
                transcript: `Mock transcript ${windowCount}`,
                translation: `Mock translation ${windowCount}`,
                isFinal: windowCount % 3 === 0 // Every 3rd window is final
            };
            
            console.log(`📤 Sending mock window ${windowCount}:`, JSON.stringify(mockWindow));
            ws.send(JSON.stringify(mockWindow));
            
            if (windowCount >= 6) {
                clearInterval(interval);
                
                // Send stop message
                setTimeout(() => {
                    console.log('📤 Sending stop message');
                    ws.send(JSON.stringify({ type: 'stop' }));
                    
                    setTimeout(() => {
                        ws.close();
                    }, 1000);
                }, 2000);
            }
        }, 5000);
    });
    
    ws.on('message', function message(data) {
        try {
            const parsed = JSON.parse(data.toString());
            console.log('📥 Received message:', JSON.stringify(parsed, null, 2));
        } catch (error) {
            console.log('📥 Received binary data:', data.length, 'bytes');
        }
    });
    
    ws.on('error', function error(err) {
        console.error('❌ WebSocket error:', err.message);
    });
    
    ws.on('close', function close(code, reason) {
        console.log('🔌 WebSocket closed:', code, reason.toString());
    });
}

if (require.main === module) {
    testWebSocketConnection();
}

module.exports = { testWebSocketConnection };
