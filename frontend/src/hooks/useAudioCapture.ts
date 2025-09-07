import { useState, useRef, useCallback, useEffect } from 'react';

interface UseAudioCaptureProps {
  onAudioData?: (audioData: ArrayBuffer) => void;
  sampleRate?: number;
  chunkDurationMs?: number;
}

export const useAudioCapture = ({ 
  onAudioData, 
  sampleRate = 16000, 
  chunkDurationMs = 250 
}: UseAudioCaptureProps = {}) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const chunkBufferRef = useRef<Float32Array[]>([]);
  const chunkSizeRef = useRef<number>(0);

  const requestPermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: sampleRate,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      // Test and immediately stop to check permission
      stream.getTracks().forEach(track => track.stop());
      setHasPermission(true);
      setError(null);
      return true;
    } catch (err) {
      setHasPermission(false);
      setError(err instanceof Error ? err.message : 'Failed to access microphone');
      return false;
    }
  }, [sampleRate]);

  const convertFloat32ToPCM16 = useCallback((float32Array: Float32Array): ArrayBuffer => {
    const pcm16Array = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      // Clamp to [-1, 1] and convert to 16-bit PCM
      const sample = Math.max(-1, Math.min(1, float32Array[i]));
      pcm16Array[i] = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
    }
    return pcm16Array.buffer;
  }, []);

  const processAudioChunk = useCallback((inputBuffer: AudioBuffer) => {
    const inputData = inputBuffer.getChannelData(0);
    chunkBufferRef.current.push(new Float32Array(inputData));
    
    const chunkSamples = Math.floor((sampleRate * chunkDurationMs) / 1000);
    chunkSizeRef.current += inputData.length;
    
    if (chunkSizeRef.current >= chunkSamples) {
      // Combine buffered chunks
      const totalSamples = chunkBufferRef.current.reduce((sum, chunk) => sum + chunk.length, 0);
      const combinedBuffer = new Float32Array(totalSamples);
      
      let offset = 0;
      for (const chunk of chunkBufferRef.current) {
        combinedBuffer.set(chunk, offset);
        offset += chunk.length;
      }
      
      // Take only the required chunk size
      const chunkData = combinedBuffer.slice(0, chunkSamples);
      const pcmData = convertFloat32ToPCM16(chunkData);
      
      onAudioData?.(pcmData);
      
      // Keep remaining data for next chunk
      const remaining = combinedBuffer.slice(chunkSamples);
      chunkBufferRef.current = remaining.length > 0 ? [remaining] : [];
      chunkSizeRef.current = remaining.length;
    }
  }, [sampleRate, chunkDurationMs, onAudioData, convertFloat32ToPCM16]);

  const startCapture = useCallback(async () => {
    if (isCapturing) return;

    try {
      setError(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          sampleRate: sampleRate,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });

      mediaStreamRef.current = stream;
      
      // Create audio context with target sample rate
      audioContextRef.current = new AudioContext({ sampleRate });
      const source = audioContextRef.current.createMediaStreamSource(stream);
      sourceRef.current = source;

      // Use ScriptProcessorNode for audio processing (deprecated but widely supported)
      // In production, consider using AudioWorklet for better performance
      const bufferSize = 4096;
      const processor = audioContextRef.current.createScriptProcessor(bufferSize, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (event) => {
        if (isCapturing) {
          processAudioChunk(event.inputBuffer);
        }
      };

      source.connect(processor);
      processor.connect(audioContextRef.current.destination);

      setIsCapturing(true);
      setHasPermission(true);
      
      // Clear any existing buffer
      chunkBufferRef.current = [];
      chunkSizeRef.current = 0;

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start audio capture');
      setHasPermission(false);
    }
  }, [isCapturing, sampleRate, processAudioChunk]);

  const stopCapture = useCallback(() => {
    setIsCapturing(false);
    
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    
    // Clear buffers
    chunkBufferRef.current = [];
    chunkSizeRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      stopCapture();
    };
  }, [stopCapture]);

  return {
    isCapturing,
    hasPermission,
    error,
    requestPermission,
    startCapture,
    stopCapture
  };
};
