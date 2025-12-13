'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface UseVoiceSynthesisReturn {
  speak: (text: string) => void;
  stop: () => void;
  isSpeaking: boolean;
  isSupported: boolean;
}

export function useVoiceSynthesis(): UseVoiceSynthesisReturn {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported] = useState(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      return true;
    }
    return false;
  });
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  const speak = useCallback((text: string) => {
    if (!synthRef.current) return;

    // Cancel any ongoing speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 0.3; // Very deep, masculine voice (lower than before)
    utterance.volume = 1.0;

    // Try to use a male voice for deep masculine sound
    const voices = synthRef.current.getVoices();
    if (voices.length > 0) {
      // Look for a male voice - check multiple patterns
      let maleVoice = voices.find(voice => {
        const name = voice.name.toLowerCase();
        return name.includes('male') || 
               name.includes('man') ||
               name.includes('google us english male') ||
               name.includes('daniel') ||
               name.includes('microsoft mark') ||
               name.includes('alex') ||
               name.includes('david') ||
               name.includes('george') ||
               name.includes('carlos');
      });
      
      // If no explicit male voice found, try to find non-female voices
      if (!maleVoice && voices.length > 1) {
        // Try voices and skip obvious female voices
        for (let i = 0; i < voices.length; i++) {
          const name = voices[i].name.toLowerCase();
          if (!name.includes('female') && !name.includes('woman') && !name.includes('samantha') && !name.includes('victoria')) {
            maleVoice = voices[i];
            break;
          }
        }
      }
      
      if (maleVoice) {
        utterance.voice = maleVoice;
        console.log('🎤 Using deep masculine voice:', maleVoice.name);
      } else {
        console.log('🎤 Using default voice');
      }
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  }, []);

  const stop = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return {
    speak,
    stop,
    isSpeaking,
    isSupported,
  };
}
