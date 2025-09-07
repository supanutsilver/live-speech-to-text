package com.translator.model;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;

@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
    @JsonSubTypes.Type(value = InitMessage.class, name = "init"),
    @JsonSubTypes.Type(value = StopMessage.class, name = "stop"),
    @JsonSubTypes.Type(value = ReadyMessage.class, name = "ready"),
    @JsonSubTypes.Type(value = WindowMessage.class, name = "window"),
    @JsonSubTypes.Type(value = ClosedMessage.class, name = "closed"),
    @JsonSubTypes.Type(value = ErrorMessage.class, name = "error")
})
public abstract class WebSocketMessage {
    public abstract String getType();
}

class InitMessage extends WebSocketMessage {
    private String sourceLang;
    private String targetLang;
    private int sampleRate;
    private String format;

    public InitMessage() {}

    public InitMessage(String sourceLang, String targetLang, int sampleRate, String format) {
        this.sourceLang = sourceLang;
        this.targetLang = targetLang;
        this.sampleRate = sampleRate;
        this.format = format;
    }

    @Override
    public String getType() {
        return "init";
    }

    // Getters and setters
    public String getSourceLang() { return sourceLang; }
    public void setSourceLang(String sourceLang) { this.sourceLang = sourceLang; }
    public String getTargetLang() { return targetLang; }
    public void setTargetLang(String targetLang) { this.targetLang = targetLang; }
    public int getSampleRate() { return sampleRate; }
    public void setSampleRate(int sampleRate) { this.sampleRate = sampleRate; }
    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }
}

class StopMessage extends WebSocketMessage {
    @Override
    public String getType() {
        return "stop";
    }
}

class ReadyMessage extends WebSocketMessage {
    @Override
    public String getType() {
        return "ready";
    }
}

class WindowMessage extends WebSocketMessage {
    private long windowStartMs;
    private long windowEndMs;
    private String transcript;
    private String translation;
    private boolean isFinal;

    public WindowMessage() {}

    public WindowMessage(long windowStartMs, long windowEndMs, String transcript, String translation, boolean isFinal) {
        this.windowStartMs = windowStartMs;
        this.windowEndMs = windowEndMs;
        this.transcript = transcript;
        this.translation = translation;
        this.isFinal = isFinal;
    }

    @Override
    public String getType() {
        return "window";
    }

    // Getters and setters
    public long getWindowStartMs() { return windowStartMs; }
    public void setWindowStartMs(long windowStartMs) { this.windowStartMs = windowStartMs; }
    public long getWindowEndMs() { return windowEndMs; }
    public void setWindowEndMs(long windowEndMs) { this.windowEndMs = windowEndMs; }
    public String getTranscript() { return transcript; }
    public void setTranscript(String transcript) { this.transcript = transcript; }
    public String getTranslation() { return translation; }
    public void setTranslation(String translation) { this.translation = translation; }
    public boolean isFinal() { return isFinal; }
    public void setFinal(boolean isFinal) { this.isFinal = isFinal; }
}

class ClosedMessage extends WebSocketMessage {
    @Override
    public String getType() {
        return "closed";
    }
}

class ErrorMessage extends WebSocketMessage {
    private String message;

    public ErrorMessage() {}

    public ErrorMessage(String message) {
        this.message = message;
    }

    @Override
    public String getType() {
        return "error";
    }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
}
