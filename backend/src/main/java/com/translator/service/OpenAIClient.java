package com.translator.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import okhttp3.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;

@Service
public class OpenAIClient {

    private final OkHttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String translateModel;
    private final String sttModel;

    public OpenAIClient(
            @Value("${openai.api.key}") String apiKey,
            @Value("${openai.translate.model:gpt-4o-mini}") String translateModel,
            @Value("${openai.stt.model:whisper-1}") String sttModel) {
        this.apiKey = apiKey;
        this.translateModel = translateModel;
        this.sttModel = sttModel;
        this.objectMapper = new ObjectMapper();
        this.httpClient = new OkHttpClient.Builder()
                .connectTimeout(Duration.ofSeconds(10))
                .readTimeout(Duration.ofSeconds(30))
                .writeTimeout(Duration.ofSeconds(30))
                .build();
    }

    public Mono<String> translateText(String text, String sourceLang, String targetLang) {
        if (text == null || text.trim().isEmpty()) {
            return Mono.just("");
        }

        String systemPrompt = "You are a professional, faithful translator between Japanese and Thai. " +
                "Preserve meaning and tone. Output plain translated text only. " +
                "Keep target-language punctuation natural. " +
                "If the source includes target-language segments, keep them unchanged.";

        String userContent = String.format("Direction: %s -> %s\nText:\n%s", 
                sourceLang, targetLang, text.trim());

        String requestBody = String.format("""
            {
                "model": "%s",
                "messages": [
                    {"role": "system", "content": "%s"},
                    {"role": "user", "content": "%s"}
                ],
                "temperature": 0.2,
                "top_p": 1.0,
                "max_tokens": 1000
            }
            """, translateModel, 
            systemPrompt.replace("\"", "\\\""), 
            userContent.replace("\"", "\\\"").replace("\n", "\\n"));

        Request request = new Request.Builder()
                .url("https://api.openai.com/v1/chat/completions")
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .post(RequestBody.create(requestBody, MediaType.get("application/json")))
                .build();

        return Mono.fromFuture(CompletableFuture.supplyAsync(() -> {
            try (Response response = httpClient.newCall(request).execute()) {
                if (!response.isSuccessful()) {
                    throw new RuntimeException("Translation API call failed: " + response.code());
                }

                String responseBody = response.body().string();
                JsonNode jsonResponse = objectMapper.readTree(responseBody);
                
                return jsonResponse.path("choices")
                        .path(0)
                        .path("message")
                        .path("content")
                        .asText()
                        .trim();
            } catch (IOException e) {
                throw new RuntimeException("Translation request failed", e);
            }
        }));
    }

    public Mono<String> transcribeAudio(byte[] audioData) {
        // For now, return a mock transcription
        // In a real implementation, this would call OpenAI Whisper API
        return Mono.just("Mock transcription for audio chunk");
    }
}
