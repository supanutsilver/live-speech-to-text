package com.translator.model;

public class SessionConfig {
    private final String sourceLang;
    private final String targetLang;
    private final int sampleRate;
    private final String format;
    private final long sessionStartMs;

    public SessionConfig(String sourceLang, String targetLang, int sampleRate, String format) {
        this.sourceLang = sourceLang;
        this.targetLang = targetLang;
        this.sampleRate = sampleRate;
        this.format = format;
        this.sessionStartMs = System.currentTimeMillis();
    }

    public String getSourceLang() { return sourceLang; }
    public String getTargetLang() { return targetLang; }
    public int getSampleRate() { return sampleRate; }
    public String getFormat() { return format; }
    public long getSessionStartMs() { return sessionStartMs; }
}
