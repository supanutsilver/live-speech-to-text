package com.translator.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.translator.model.SessionConfig;
import com.translator.service.OpenAIClient;
import com.translator.service.STTAdapter;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.socket.WebSocketHandler;
import org.springframework.web.reactive.socket.WebSocketSession;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicReference;

@Component
public class TranslationWebSocketHandler implements WebSocketHandler {

    private final ObjectMapper objectMapper;
    private final STTAdapter sttAdapter;
    private final OpenAIClient openAIClient;
    private final ConcurrentHashMap<String, TranslationSession> sessions;

    public TranslationWebSocketHandler(STTAdapter sttAdapter, OpenAIClient openAIClient) {
        this.objectMapper = new ObjectMapper();
        this.sttAdapter = sttAdapter;
        this.openAIClient = openAIClient;
        this.sessions = new ConcurrentHashMap<>();
    }

    @Override
    public Mono<Void> handle(WebSocketSession session) {
        String sessionId = session.getId();
        TranslationSession translationSession = new TranslationSession(session, sttAdapter.createProcessor());
        sessions.put(sessionId, translationSession);

        Flux<org.springframework.web.reactive.socket.WebSocketMessage> outbound = translationSession.getOutboundMessages();

        return session.send(outbound)
                .and(session.receive()
                        .doOnNext(message -> handleIncomingMessage(translationSession, message))
                        .then())
                .doFinally(signalType -> {
                    sessions.remove(sessionId);
                    translationSession.close();
                });
    }

    private void handleIncomingMessage(TranslationSession session, org.springframework.web.reactive.socket.WebSocketMessage message) {
        try {
            if (message.getType() == org.springframework.web.reactive.socket.WebSocketMessage.Type.TEXT) {
                String payload = message.getPayloadAsText();
                com.translator.model.WebSocketMessage wsMessage = objectMapper.readValue(payload, com.translator.model.WebSocketMessage.class);
                
                switch (wsMessage.getType()) {
                    case "init" -> handleInit(session, wsMessage);
                    case "stop" -> handleStop(session);
                }
            } else if (message.getType() == org.springframework.web.reactive.socket.WebSocketMessage.Type.BINARY) {
                byte[] audioData = message.getPayload().asByteBuffer().array();
                session.processAudioData(audioData);
            }
        } catch (Exception e) {
            session.sendError("Failed to process message: " + e.getMessage());
        }
    }

    private void handleInit(TranslationSession session, com.translator.model.WebSocketMessage initMessage) {
        try {
            // Parse the init message from JSON again to get proper field access
            String json = objectMapper.writeValueAsString(initMessage);
            var jsonNode = objectMapper.readTree(json);
            
            SessionConfig config = new SessionConfig(
                    jsonNode.get("sourceLang").asText(),
                    jsonNode.get("targetLang").asText(),
                    jsonNode.get("sampleRate").asInt(),
                    jsonNode.get("format").asText()
            );
            
            session.initialize(config, openAIClient);
            session.sendReady();
        } catch (Exception e) {
            session.sendError("Failed to initialize session: " + e.getMessage());
        }
    }

    private void handleStop(TranslationSession session) {
        session.stop();
    }

    private static class TranslationSession {
        private final WebSocketSession webSocketSession;
        private final STTAdapter.STTProcessor sttProcessor;
        private final Sinks.Many<org.springframework.web.reactive.socket.WebSocketMessage> outboundSink;
        private final AtomicReference<SessionConfig> config;
        private volatile boolean active = false;
        private String lastTranscript = "";

        public TranslationSession(WebSocketSession webSocketSession, STTAdapter.STTProcessor sttProcessor) {
            this.webSocketSession = webSocketSession;
            this.sttProcessor = sttProcessor;
            this.outboundSink = Sinks.many().multicast().onBackpressureBuffer();
            this.config = new AtomicReference<>();
        }

        public void initialize(SessionConfig sessionConfig, OpenAIClient openAIClient) {
            this.config.set(sessionConfig);
            this.active = true;

            // Start processing windowed transcripts
            sttProcessor.getWindowedTranscripts(Duration.ofSeconds(5))
                    .flatMap(window -> window.reduce("", (acc, transcript) -> {
                        // Simple merge strategy: use the last non-empty transcript
                        return transcript.trim().isEmpty() ? acc : transcript;
                    }))
                    .filter(transcript -> !transcript.equals(lastTranscript)) // Skip unchanged windows
                    .flatMap(transcript -> {
                        lastTranscript = transcript;
                        if (transcript.trim().isEmpty()) {
                            return Mono.empty();
                        }
                        
                        // Translate the transcript
                        return openAIClient.translateText(transcript, 
                                sessionConfig.getSourceLang(), 
                                sessionConfig.getTargetLang())
                                .map(translation -> {
                                    try {
                                        var windowData = new java.util.HashMap<String, Object>();
                                        windowData.put("type", "window");
                                        windowData.put("windowStartMs", System.currentTimeMillis() - 5000);
                                        windowData.put("windowEndMs", System.currentTimeMillis());
                                        windowData.put("transcript", transcript);
                                        windowData.put("translation", translation);
                                        windowData.put("isFinal", false);
                                        return windowData;
                                    } catch (Exception e) {
                                        throw new RuntimeException(e);
                                    }
                                });
                    })
                    .subscribe(windowMessage -> {
                        try {
                            String json = new ObjectMapper().writeValueAsString(windowMessage);
                            outboundSink.tryEmitNext(webSocketSession.textMessage(json));
                        } catch (Exception e) {
                            sendError("Failed to send window message: " + e.getMessage());
                        }
                    });
        }

        public void processAudioData(byte[] audioData) {
            if (active) {
                sttProcessor.processAudioChunk(audioData);
            }
        }

        public void sendReady() {
            try {
                var readyData = new java.util.HashMap<String, Object>();
                readyData.put("type", "ready");
                String json = new ObjectMapper().writeValueAsString(readyData);
                outboundSink.tryEmitNext(webSocketSession.textMessage(json));
            } catch (Exception e) {
                sendError("Failed to send ready message");
            }
        }

        public void sendError(String errorMessage) {
            try {
                var errorData = new java.util.HashMap<String, Object>();
                errorData.put("type", "error");
                errorData.put("message", errorMessage);
                String json = new ObjectMapper().writeValueAsString(errorData);
                outboundSink.tryEmitNext(webSocketSession.textMessage(json));
            } catch (Exception e) {
                // Log error but don't create infinite loop
                System.err.println("Failed to send error message: " + e.getMessage());
            }
        }

        public void stop() {
            active = false;
            sttProcessor.close();
            
            try {
                var closedData = new java.util.HashMap<String, Object>();
                closedData.put("type", "closed");
                String json = new ObjectMapper().writeValueAsString(closedData);
                outboundSink.tryEmitNext(webSocketSession.textMessage(json));
            } catch (Exception e) {
                System.err.println("Failed to send closed message: " + e.getMessage());
            }
            
            outboundSink.tryEmitComplete();
        }

        public Flux<org.springframework.web.reactive.socket.WebSocketMessage> getOutboundMessages() {
            return outboundSink.asFlux();
        }

        public void close() {
            stop();
        }
    }
}
