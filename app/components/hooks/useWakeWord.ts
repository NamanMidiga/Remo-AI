'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface UseWakeWordReturn {
  isWakeWordListening: boolean;
  startWakeWordDetection: () => void;
  stopWakeWordDetection: () => void;
  wakeWordDetected: boolean;
  resetWakeWord: () => void;
}

export function useWakeWord(): UseWakeWordReturn {
  const [isWakeWordListening, setIsWakeWordListening] = useState(false);
  const [wakeWordDetected, setWakeWordDetected] = useState(false);
  const recognitionRef = useRef<unknown>(null);
  const shouldListenRef = useRef(false);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitializedRef = useRef(false);

  const wakeWordDetectedRef = useRef(wakeWordDetected);

  useEffect(() => {
    wakeWordDetectedRef.current = wakeWordDetected;
  }, [wakeWordDetected]);

  // Initialize recognition instance once per component mount
  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    if (typeof window === 'undefined') return;

    const SpeechRecognitionAPI =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      console.warn('⚠️ Speech Recognition API not available');
      return;
    }

    const recognition = new (SpeechRecognitionAPI as new () => {
      continuous: boolean;
      interimResults: boolean;
      language: string;
      onstart: ((this: unknown) => void) | null;
      onresult: ((event: unknown) => void) | null;
      onerror: ((event: unknown) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    })();

    recognitionRef.current = recognition;

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.language = 'en-US';

    recognition.onstart = () => {
      console.log('🎤 Wake word detection STARTED');
      setIsWakeWordListening(true);
    };

    recognition.onresult = ((event: unknown) => {
      if (!shouldListenRef.current) return;

      const speechEvent = event as {
        resultIndex: number;
        results: Array<{
          [key: number]: { transcript: string; confidence: number };
          isFinal: boolean;
        }>;
      };

      for (let i = speechEvent.resultIndex; i < speechEvent.results.length; i++) {
        if (speechEvent.results[i].isFinal) {
          const transcript = speechEvent.results[i][0].transcript.toLowerCase().trim();
          const confidence = speechEvent.results[i][0].confidence;

          console.log(`🔍 Wake word check: \"${transcript}\" (${(confidence * 100).toFixed(0)}%)`);

          if (
            transcript.includes('hey remo') ||
            transcript.includes('hi remo') ||
            transcript.includes('hello remo') ||
            transcript.includes('hey rimo')
          ) {
            console.log('✅ WAKE WORD DETECTED!');
            shouldListenRef.current = false;
            setWakeWordDetected(true);

            // Stop wake word detection to allow command listening
            const rec = recognitionRef.current as unknown as { stop: () => void };
            if (rec) {
              try {
                rec.stop();
              } catch (e) {
                console.warn('Error stopping wake word recognition:', e);
              }
            }
            return;
          }
        }
      }
    }) as ((event: unknown) => void);

    recognition.onerror = ((event: unknown) => {
      const errorEvent = event as { error: string };
      if (errorEvent.error !== 'no-speech' && errorEvent.error !== 'aborted') {
        console.warn(`⚠️ Wake word error: ${errorEvent.error}`);
      }
    }) as ((event: unknown) => void);

    recognition.onend = () => {
      console.log('🎤 Wake word detection ENDED');
      setIsWakeWordListening(false);

      // Auto-restart if we should still be listening
      if (shouldListenRef.current && !wakeWordDetectedRef.current) {
        if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = setTimeout(() => {
          const rec = recognitionRef.current as unknown as { start: () => void };
          if (rec && shouldListenRef.current) {
            try {
              console.log('🔄 Restarting wake word detection...');
              rec.start();
            } catch (e) {
              console.warn('Error restarting wake word recognition:', e);
            }
          }
        }, 500);
      }
    };

    return () => {
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
    };
  }, []);

  const startWakeWordDetection = useCallback(() => {
    if (!recognitionRef.current) {
      console.warn('🎤 Wake word recognition instance not available');
      return;
    }

    shouldListenRef.current = true;
    setWakeWordDetected(false);

    try {
      const rec = recognitionRef.current as unknown as { start: () => void };
      console.log('🎤 Starting wake word detection...');
      rec.start();
    } catch (error) {
      console.warn('⚠️ Could not start wake word detection:', error);
    }
  }, []);

  const stopWakeWordDetection = useCallback(() => {
    shouldListenRef.current = false;

    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
    }

    if (!recognitionRef.current) return;

    try {
      const rec = recognitionRef.current as unknown as { stop: () => void };
      console.log('🎤 Stopping wake word detection...');
      rec.stop();
    } catch (error) {
      console.warn('⚠️ Could not stop wake word detection:', error);
    }
  }, []);

  const resetWakeWord = useCallback(() => {
    console.log('🔄 Resetting wake word state');
    setWakeWordDetected(false);
  }, []);

  return {
    isWakeWordListening,
    startWakeWordDetection,
    stopWakeWordDetection,
    wakeWordDetected,
    resetWakeWord,
  };
}
