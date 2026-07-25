'use client';

import { useEffect, useRef, useCallback, useState } from 'react';

/**
 * Advanced Clap Detection Hook
 * 
 * Based on Python ClapDetector algorithm with:
 * - Bandpass filtering (100Hz-4000Hz for clap frequencies)
 * - Dynamic threshold with running average
 * - Peak detection using filtered audio
 * - Pattern recognition for clap sequences
 * - Debounce and reset timing
 */

interface UseClapDetectionReturn {
  isActive: boolean;
}

// Bandpass filter coefficients calculator (Butterworth)
function calculateButterworthCoeffs(
  lowcut: number,
  highcut: number,
  sampleRate: number,
  order: number = 2
): { b: number[]; a: number[] } {
  const nyquist = sampleRate / 2;
  const low = lowcut / nyquist;
  const high = highcut / nyquist;
  
  // Simplified 2nd order bandpass coefficients
  const w0 = 2 * Math.PI * ((low + high) / 2);
  const bw = high - low;
  const Q = ((low + high) / 2) / bw;
  
  const alpha = Math.sin(w0) / (2 * Q);
  const cosw0 = Math.cos(w0);
  
  const b0 = alpha;
  const b1 = 0;
  const b2 = -alpha;
  const a0 = 1 + alpha;
  const a1 = -2 * cosw0;
  const a2 = 1 - alpha;
  
  return {
    b: [b0 / a0, b1 / a0, b2 / a0],
    a: [1, a1 / a0, a2 / a0]
  };
}

// Apply IIR filter to data
function applyFilter(data: Float32Array, b: number[], a: number[]): Float32Array {
  const output = new Float32Array(data.length);
  const x = [0, 0, 0]; // Input history
  const y = [0, 0, 0]; // Output history
  
  for (let i = 0; i < data.length; i++) {
    x[0] = data[i];
    
    // IIR difference equation: y[n] = b0*x[n] + b1*x[n-1] + b2*x[n-2] - a1*y[n-1] - a2*y[n-2]
    y[0] = b[0] * x[0] + b[1] * x[1] + b[2] * x[2] - a[1] * y[1] - a[2] * y[2];
    
    output[i] = y[0];
    
    // Shift history
    x[2] = x[1];
    x[1] = x[0];
    y[2] = y[1];
    y[1] = y[0];
  }
  
  return output;
}

// Find peaks in data above threshold
function findPeaks(data: Float32Array, threshold: number): number[] {
  const peaks: number[] = [];
  
  for (let i = 1; i < data.length - 1; i++) {
    const val = Math.abs(data[i]);
    if (val > threshold && val > Math.abs(data[i - 1]) && val > Math.abs(data[i + 1])) {
      peaks.push(i);
    }
  }
  
  return peaks;
}

export function useClapDetection(
  onDoubleClapDetected: () => void,
  isListening: boolean
): UseClapDetectionReturn {
  const [isActive, setIsActive] = useState(false);
  
  // Audio refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const isInitializedRef = useRef(false);
  
  // Clap detection state (matching Python algorithm)
  const clapTimesRef = useRef<number[]>([0]); // Initialize with 0 like Python
  const currentSampleTimeRef = useRef<number>(0);
  const volumeThresholdRef = useRef<number>(0.15); // Increased significantly to reduce false positives
  const cooldownRef = useRef<boolean>(false);
  
  // Configuration (matching Python defaults)
  const CONFIG = {
    BUFFER_LENGTH: 2048,
    LOWCUT: 400,           // Hz - increased further to filter out more ambient noise
    HIGHCUT: 2500,         // Hz - focused range for clap frequencies
    THRESHOLD_BIAS: 0.20,  // Much higher threshold - requires loud, clear claps
    DEBOUNCE_TIME_FACTOR: 0.25, // Longer debounce for better separation
    RESET_TIME: 0.6,       // Faster pattern reset
    CLAP_INTERVAL: 0.15,   // Allow reasonable gap between claps
    VOLUME_AVERAGE_FACTOR: 0.97, // Very stable threshold
    COOLDOWN_MS: 2500,     // Longer cooldown to prevent rapid re-triggering
    MIN_PEAKS_FOR_CLAP: 3, // Require more peaks for a valid clap
  };
  
  // Refs for callback and listening state
  const onDoubleClapRef = useRef(onDoubleClapDetected);
  useEffect(() => {
    onDoubleClapRef.current = onDoubleClapDetected;
  }, [onDoubleClapDetected]);

  const isListeningRef = useRef(isListening);
  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Reset clap times (matching Python _resetClapTimes)
  const resetClapTimes = useCallback(() => {
    clapTimesRef.current = [0];
  }, []);

  // Update dynamic threshold with running average (matching Python updateDynamicThreshold)
  const updateDynamicThreshold = useCallback((newValue: number) => {
    volumeThresholdRef.current = 
      (CONFIG.VOLUME_AVERAGE_FACTOR * volumeThresholdRef.current) +
      ((1 - CONFIG.VOLUME_AVERAGE_FACTOR) * newValue) * 0.5;
  }, []);

  // Calculate time difference (simplified - no circular time needed in browser)
  const calculateTimeDifference = useCallback((timeA: number, timeB: number): number => {
    return timeA - timeB;
  }, []);

  // Detect clap pattern (matching Python detectClapPattern)
  const detectClapPattern = useCallback((sampleRate: number): number[] => {
    const pattern: number[] = [];
    const resetTimeSamples = CONFIG.RESET_TIME * sampleRate;
    const clapIntervalSamples = CONFIG.CLAP_INTERVAL * sampleRate;
    
    const lastClapTime = clapTimesRef.current[clapTimesRef.current.length - 1];
    const timeSinceLastClap = calculateTimeDifference(
      currentSampleTimeRef.current,
      lastClapTime
    );
    
    // Check if enough time has passed to extract pattern
    if (timeSinceLastClap >= resetTimeSamples && clapTimesRef.current.length > 1) {
      // Extract pattern from clap times
      let consecutiveClaps = 1;
      
      for (let i = 1; i < clapTimesRef.current.length; i++) {
        const interval = calculateTimeDifference(
          clapTimesRef.current[i],
          clapTimesRef.current[i - 1]
        );
        
        if (interval < clapIntervalSamples) {
          consecutiveClaps++;
        } else {
          if (consecutiveClaps > 0) {
            pattern.push(consecutiveClaps);
          }
          consecutiveClaps = 1;
        }
      }
      
      if (consecutiveClaps > 0) {
        pattern.push(consecutiveClaps);
      }
    }
    
    return pattern;
  }, [calculateTimeDifference]);

  // Main audio processing function (matching Python isClap + run)
  const processAudio = useCallback((audioData: Float32Array, sampleRate: number) => {
    if (isListeningRef.current || cooldownRef.current) {
      return;
    }

    const debounceTimeSamples = CONFIG.DEBOUNCE_TIME_FACTOR * sampleRate;
    
    // Apply bandpass filter to focus on clap frequencies
    const coeffs = calculateButterworthCoeffs(CONFIG.LOWCUT, CONFIG.HIGHCUT, sampleRate);
    const filteredAudio = applyFilter(audioData, coeffs.b, coeffs.a);
    
    // Calculate dynamic threshold from max amplitude in buffer
    let maxAmplitude = 0;
    for (let i = 0; i < audioData.length; i++) {
      const abs = Math.abs(audioData[i]);
      if (abs > maxAmplitude) maxAmplitude = abs;
    }
    
    // Update running average threshold
    updateDynamicThreshold(maxAmplitude);
    
    // Find peaks in filtered audio above threshold
    const effectiveThreshold = volumeThresholdRef.current + CONFIG.THRESHOLD_BIAS;
    const peaks = findPeaks(filteredAudio, effectiveThreshold);
    
    // Update current sample time
    currentSampleTimeRef.current += CONFIG.BUFFER_LENGTH;
    
    // Check if clap detected
    const lastClapTime = clapTimesRef.current[clapTimesRef.current.length - 1];
    const timeSinceLastClap = calculateTimeDifference(
      currentSampleTimeRef.current,
      lastClapTime
    );
    
    if (peaks.length >= 2 && timeSinceLastClap >= debounceTimeSamples) {
      // Clap detected - require at least 2 peaks to reduce false positives
      clapTimesRef.current.push(currentSampleTimeRef.current);
      console.log(`👏 Clap detected! ${peaks.length} peaks (threshold: ${effectiveThreshold.toFixed(4)})`);
    }
    
    // Check for completed pattern
    const pattern = detectClapPattern(sampleRate);
    
    if (pattern.length > 0) {
      console.log(`🎵 Pattern detected: [${pattern.join(', ')}]`);
      
      // Check for double clap (pattern with 2 or more claps)
      const totalClaps = pattern.reduce((sum, count) => sum + count, 0);
      
      if (totalClaps >= 2) {
        console.log('👏👏 DOUBLE CLAP DETECTED!');
        cooldownRef.current = true;
        
        onDoubleClapRef.current();
        
        setTimeout(() => {
          cooldownRef.current = false;
          console.log('🔄 Clap detection ready again');
        }, CONFIG.COOLDOWN_MS);
      }
      
      // Reset clap times after pattern extraction
      resetClapTimes();
    }
  }, [calculateTimeDifference, detectClapPattern, resetClapTimes, updateDynamicThreshold]);

  // Initialize audio (using ScriptProcessor for raw audio access like Python)
  const initializeAudio = useCallback(async () => {
    if (isInitializedRef.current) return;

    try {
      console.log('🎤 Initializing advanced clap detection...');
      console.log(`   Bandpass filter: ${CONFIG.LOWCUT}Hz - ${CONFIG.HIGHCUT}Hz`);
      console.log(`   Reset time: ${CONFIG.RESET_TIME}s`);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      });

      mediaStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || 
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioContext = new AudioContextClass();
      audioContextRef.current = audioContext;

      const sampleRate = audioContext.sampleRate;
      console.log(`   Sample rate: ${sampleRate}Hz`);
      
      // Initialize sample time with debounce offset (like Python)
      currentSampleTimeRef.current = CONFIG.DEBOUNCE_TIME_FACTOR * sampleRate;

      // Create source from microphone
      const source = audioContext.createMediaStreamSource(stream);

      // Use ScriptProcessor to get raw audio data (like Python's stream.read)
      // Note: ScriptProcessor is deprecated but still works and gives us raw samples
      const scriptProcessor = audioContext.createScriptProcessor(CONFIG.BUFFER_LENGTH, 1, 1);
      scriptProcessorRef.current = scriptProcessor;

      scriptProcessor.onaudioprocess = (event) => {
        const inputData = event.inputBuffer.getChannelData(0);
        const audioData = new Float32Array(inputData);
        processAudio(audioData, sampleRate);
      };

      // Connect: source -> scriptProcessor -> destination (required for processing)
      source.connect(scriptProcessor);
      scriptProcessor.connect(audioContext.destination);

      // Also create analyser for visualization if needed
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = CONFIG.BUFFER_LENGTH;
      source.connect(analyser);
      analyserRef.current = analyser;

      isInitializedRef.current = true;
      setIsActive(true);
      console.log('✅ Advanced clap detection active - clap twice to activate!');

    } catch (error) {
      console.error('❌ Microphone access denied:', error);
      setIsActive(false);
    }
  }, [processAudio]);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    isInitializedRef.current = false;
    setIsActive(false);
  }, []);

  // Auto-start on mount
  useEffect(() => {
    const timeout = setTimeout(() => {
      initializeAudio();
    }, 1000);

    return () => {
      clearTimeout(timeout);
      cleanup();
    };
  }, [initializeAudio, cleanup]);

  return { isActive };
}
