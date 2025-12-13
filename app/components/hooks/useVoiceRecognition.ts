'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface UseVoiceRecognitionReturn {
  transcript: string;
  interimTranscript: string;
  isListening: boolean;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
  isComplete: boolean;
}

export function useVoiceRecognition(): UseVoiceRecognitionReturn {
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognitionAPI = (window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    
    if (!SpeechRecognitionAPI) {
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

    // Use continuous mode so it doesn't stop automatically
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.language = 'en-US';

    recognition.onstart = () => {
      console.log('🎤 Voice recognition STARTED');
      setIsListening(true);
      setIsComplete(false);
      setError(null);
    };

    recognition.onresult = ((event: unknown) => {
      const speechEvent = event as {
        resultIndex: number;
        results: Array<{
          [key: number]: { transcript: string };
          isFinal: boolean;
        }>;
      };
      let interim = '';
      let final = '';

      for (let i = speechEvent.resultIndex; i < speechEvent.results.length; i++) {
        const transcriptPart = speechEvent.results[i][0].transcript;
        if (speechEvent.results[i].isFinal) {
          final += transcriptPart + ' ';
        } else {
          interim += transcriptPart;
        }
      }

      console.log(`📝 Interim: "${interim}" | Final: "${final}"`);

      setInterimTranscript(interim);
      
      if (final) {
        console.log(`✅ Final transcript received: "${final}"`);
        setTranscript((prev) => prev + final);
        
        // Clear existing silence timer
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }
        
        // Set new silence timer (auto-stop after 3 seconds of silence, NOT 1.5!)
        silenceTimerRef.current = setTimeout(() => {
          const rec = recognitionRef.current as unknown as { stop: () => void };
          if (rec) {
            console.log('⏹️ Silence detected for 3 seconds, stopping recognition');
            rec.stop();
            setIsComplete(true);
          }
        }, 3000);
      }
    }) as ((event: unknown) => void);

    recognition.onerror = ((event: unknown) => {
      const errorEvent = event as { error: string };
      if (errorEvent.error !== 'no-speech' && errorEvent.error !== 'aborted') {
        console.warn(`⚠️ Recognition error: ${errorEvent.error}`);
        setError(`Error: ${errorEvent.error}`);
      }
    }) as ((event: unknown) => void);

    recognition.onend = () => {
      console.log('🎤 Voice recognition ENDED');
      setIsListening(false);
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };

    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, []);

  const startListening = useCallback(() => {
    const recognition = recognitionRef.current as unknown as { start: () => void };
    if (recognition && !isListening) {
      try {
        setIsComplete(false);
        recognition.start();
      } catch {
        setError('Could not start listening');
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    const recognition = recognitionRef.current as unknown as { stop: () => void };
    if (recognition && isListening) {
      recognition.stop();
      setIsComplete(true);
    }
  }, [isListening]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setIsComplete(false);
  }, []);

  return {
    transcript,
    interimTranscript,
    isListening,
    error,
    startListening,
    stopListening,
    resetTranscript,
    isComplete,
  };
}
