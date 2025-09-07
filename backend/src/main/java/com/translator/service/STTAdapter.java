package com.translator.service;

import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.nio.ByteBuffer;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class STTAdapter {

    private final OpenAIClient openAIClient;
    private final AtomicLong chunkCounter = new AtomicLong(0);

    public STTAdapter(OpenAIClient openAIClient) {
        this.openAIClient = openAIClient;
    }

    public STTProcessor createProcessor() {
        return new STTProcessor();
    }

    public class STTProcessor {
        private final Sinks.Many<String> transcriptSink;
        private final Flux<String> transcriptFlux;
        private ByteBuffer audioBuffer;
        private static final int BUFFER_SIZE = 16000 * 2; // 1 second of 16kHz 16-bit audio

        public STTProcessor() {
            this.transcriptSink = Sinks.many().multicast().onBackpressureBuffer();
            this.transcriptFlux = transcriptSink.asFlux();
            this.audioBuffer = ByteBuffer.allocate(BUFFER_SIZE * 10); // 10 seconds buffer
        }

        public void processAudioChunk(byte[] audioData) {
            if (audioBuffer.remaining() < audioData.length) {
                // Buffer full, process accumulated audio
                processAccumulatedAudio();
                audioBuffer.clear();
            }
            
            audioBuffer.put(audioData);
            
            // For demo purposes, emit mock transcriptions periodically
            long chunkNum = chunkCounter.incrementAndGet();
            if (chunkNum % 10 == 0) { // Every 10th chunk (~2.5 seconds at 250ms chunks)
                String mockTranscript = generateMockTranscript(chunkNum);
                transcriptSink.tryEmitNext(mockTranscript);
            }
        }

        private void processAccumulatedAudio() {
            byte[] audioData = new byte[audioBuffer.position()];
            audioBuffer.rewind();
            audioBuffer.get(audioData);
            
            // In a real implementation, this would call OpenAI Whisper
            // For now, we'll emit a mock transcription
            openAIClient.transcribeAudio(audioData)
                    .subscribe(transcript -> transcriptSink.tryEmitNext(transcript));
        }

        private String generateMockTranscript(long chunkNum) {
            // Generate realistic mock transcripts for testing
            String[] mockPhrases = {
                "こんにちは、元気ですか？",
                "今日はいい天気ですね。",
                "สวัสดีครับ ยินดีที่ได้รู้จัก",
                "วันนี้อากาศดีมากเลย",
                "ありがとうございます。",
                "ขอบคุณมากครับ",
                "また明日お会いしましょう。",
                "พบกันใหม่พรุ่งนี้นะครับ"
            };
            return mockPhrases[(int) (chunkNum % mockPhrases.length)];
        }

        public Flux<String> getTranscriptFlux() {
            return transcriptFlux;
        }

        public Flux<Flux<String>> getWindowedTranscripts(Duration windowDuration) {
            return transcriptFlux.window(windowDuration);
        }

        public void close() {
            transcriptSink.tryEmitComplete();
        }
    }
}
