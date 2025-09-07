package com.translator.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OpenAIClientTest {

    private OpenAIClient openAIClient;

    @BeforeEach
    void setUp() {
        openAIClient = new OpenAIClient("test-api-key", "gpt-4o-mini", "whisper-1");
    }

    @Test
    void translateText_WithValidInput_ReturnsTranslation() {
        String sourceText = "こんにちは";
        String sourceLang = "ja";
        String targetLang = "th";

        Mono<String> result = openAIClient.translateText(sourceText, sourceLang, targetLang);

        StepVerifier.create(result)
                .expectNextMatches(translation -> translation != null && !translation.isEmpty())
                .verifyComplete();
    }

    @Test
    void translateText_WithEmptyInput_ReturnsEmpty() {
        Mono<String> result = openAIClient.translateText("", "ja", "th");

        StepVerifier.create(result)
                .expectNext("")
                .verifyComplete();
    }

    @Test
    void translateText_WithNullInput_ReturnsEmpty() {
        Mono<String> result = openAIClient.translateText(null, "ja", "th");

        StepVerifier.create(result)
                .expectNext("")
                .verifyComplete();
    }

    @Test
    void transcribeAudio_WithValidInput_ReturnsTranscription() {
        byte[] audioData = new byte[1024];
        
        Mono<String> result = openAIClient.transcribeAudio(audioData);

        StepVerifier.create(result)
                .expectNextMatches(transcription -> transcription != null && !transcription.isEmpty())
                .verifyComplete();
    }
}
