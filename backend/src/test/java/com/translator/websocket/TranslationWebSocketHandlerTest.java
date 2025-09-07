package com.translator.websocket;

import com.translator.service.OpenAIClient;
import com.translator.service.STTAdapter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.web.reactive.socket.WebSocketMessage;
import org.springframework.web.reactive.socket.WebSocketSession;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TranslationWebSocketHandlerTest {

    @Mock
    private STTAdapter sttAdapter;

    @Mock
    private OpenAIClient openAIClient;

    @Mock
    private WebSocketSession webSocketSession;

    @Mock
    private STTAdapter.STTProcessor sttProcessor;

    private TranslationWebSocketHandler handler;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        handler = new TranslationWebSocketHandler(sttAdapter, openAIClient);
    }

    @Test
    void testHandleInitMessage() {
        // Given
        when(sttAdapter.createProcessor()).thenReturn(sttProcessor);
        when(webSocketSession.getId()).thenReturn("test-session");
        when(webSocketSession.send(any())).thenReturn(Mono.empty());
        
        // Create mock data buffer for init message
        DefaultDataBufferFactory factory = new DefaultDataBufferFactory();
        String initJson = "{\"type\":\"init\",\"sourceLang\":\"ja\",\"targetLang\":\"th\",\"sampleRate\":16000,\"format\":\"pcm16le\"}";
        DataBuffer dataBuffer = factory.wrap(initJson.getBytes());
        
        WebSocketMessage initMessage = new WebSocketMessage(WebSocketMessage.Type.TEXT, dataBuffer);
        when(webSocketSession.receive()).thenReturn(Flux.just(initMessage));

        // When & Then
        StepVerifier.create(handler.handle(webSocketSession))
                .verifyComplete();
    }

    @Test
    void testHandleAudioMessage() {
        // Given
        when(sttAdapter.createProcessor()).thenReturn(sttProcessor);
        when(webSocketSession.getId()).thenReturn("test-session");
        when(webSocketSession.send(any())).thenReturn(Mono.empty());
        
        // Create mock data buffer for audio data
        DefaultDataBufferFactory factory = new DefaultDataBufferFactory();
        byte[] audioData = new byte[1024]; // Mock audio data
        DataBuffer dataBuffer = factory.wrap(audioData);
        
        WebSocketMessage audioMessage = new WebSocketMessage(WebSocketMessage.Type.BINARY, dataBuffer);
        when(webSocketSession.receive()).thenReturn(Flux.just(audioMessage));

        // When & Then
        StepVerifier.create(handler.handle(webSocketSession))
                .verifyComplete();
    }
}
