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

type SpeechRecognitionType = {
  continuous: boolean;
  interimResults: boolean;
  language: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechEvent = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [index: number]: { transcript: string; confidence: number };
    };
  };
};

export function useVoiceRecognition(): UseVoiceRecognitionReturn {
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    return w.SpeechRecognition || w.webkitSpeechRecognition ? null : 'Speech recognition not supported';
  });

  const recognitionRef = useRef<SpeechRecognitionType | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const initRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || initRef.current) return;

    const SpeechAPI = (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionType })
      .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionType })
        .webkitSpeechRecognition;

    if (!SpeechAPI) {
      return;
    }

    const recognition = new SpeechAPI();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.language = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('🎤 Listening STARTED');
      setIsListening(true);
      setIsComplete(false);
      setError(null);
    };

    recognition.onresult = (event: SpeechEvent) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        if (result.isFinal) {
          final += text + ' ';
        } else {
          interim += text;
        }
      }

      setInterimTranscript(interim);

      if (final) {
        console.log('Final:', final.trim());
        setTranscript((prev) => prev + final);

        // Reset silence timer on each final result
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          console.log('Silence detected, stopping...');
          recognition.stop();
          setIsComplete(true);
        }, 3000);
      }
    };

    recognition.onerror = (e: { error: string }) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        console.warn('Speech recognition error:', e.error);
        setError(e.error);
      }
    };

    recognition.onend = () => {
      console.log('🔇 Listening ENDED');
      setIsListening(false);
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };

    initRef.current = true;

    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      try { recognition.abort(); } catch {}
    };
  }, []);

  const startListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) return;

    setIsComplete(false);
    setError(null);

    try {
      rec.start();
    } catch {
      setError('Could not start listening');
    }
  }, []);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {}
      setIsComplete(true);
    }
  }, []);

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
