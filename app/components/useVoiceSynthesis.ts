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
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
      
      // Load voices - they may not be available immediately
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          voicesRef.current = voices;
          console.log(`🎤 Loaded ${voices.length} voices`);
        }
      };
      
      // Try loading immediately
      loadVoices();
      
      // Also listen for voiceschanged event (needed for Chrome)
      window.speechSynthesis.onvoiceschanged = loadVoices;
      
      // Workaround for Chrome/Safari bug where speech gets stuck
      const resumeInterval = setInterval(() => {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      }, 1000);
      
      return () => {
        clearInterval(resumeInterval);
      };
    }
  }, []);

  const speak = useCallback((text: string) => {
    if (!synthRef.current) {
      console.error('❌ Speech synthesis not available');
      return;
    }

    console.log(`🔊 Speaking: "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`);

    // Cancel any ongoing speech
    synthRef.current.cancel();
    
    // Small delay after cancel to prevent speech from getting stuck (macOS fix)
    setTimeout(() => {
      if (!synthRef.current) return;
      
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Optimized Jarvis-like Voice Settings
      utterance.rate = 1.0; // Adjusted for a more natural pace
      utterance.pitch = 1.0; // More neutral pitch
      utterance.volume = 1.0;

      // Detect language from text
      let detectedLang = 'en-US';
      if (/नमस्ते|धन्यवाद|कृपया|आप|मैं|है|हैं|नहीं|हाँ/.test(text)) {
        detectedLang = 'hi-IN';
      } else if (/నమస్కారం|ధన్యవాదాలు|దయచేసి|నీవు|నేను|ఉన్నది|లేదు|అవును/.test(text)) {
        detectedLang = 'te-IN';
      } else if (/நன்றி|தமிழ்|கலை|உங்கள்|எனது|இருக்கிறது|இல்லை|ஆம்/.test(text)) {
        detectedLang = 'ta-IN';
      } else if (/આ|તમે|હું|છું|નથી|હજો/.test(text)) {
        detectedLang = 'gu-IN';
      }

      utterance.lang = detectedLang;
      console.log(`🌐 Language: ${detectedLang}`);

      // Use cached voices or get fresh ones
      const voices = voicesRef.current.length > 0 ? voicesRef.current : synthRef.current.getVoices();
      
      if (voices.length > 0) {
        let selectedVoice;

        // 1. Priority: British Male (Daniel, Google UK English Male)
        selectedVoice = voices.find(voice =>
          (voice.name.includes('Daniel') || voice.name.includes('Google UK English Male')) &&
          voice.lang.includes('en-GB')
        );

        // 2. Fallback: Any Male English Voice
        if (!selectedVoice) {
          selectedVoice = voices.find(voice =>
            voice.lang.startsWith('en') &&
            (voice.name.toLowerCase().includes('male') || voice.name.includes('David') || voice.name.includes('Alex'))
          );
        }

        // 3. Fallback: Default English voice
        if (!selectedVoice) {
          selectedVoice = voices.find(voice => voice.lang.startsWith('en'));
        }

        // 4. Fallback for detected language
        if (!selectedVoice && detectedLang !== 'en-US') {
          selectedVoice = voices.find(voice => voice.lang.startsWith(detectedLang.split('-')[0]));
        }

        if (selectedVoice) {
          utterance.voice = selectedVoice;
          console.log('🎤 Using voice:', selectedVoice.name);
        }
      }

      utterance.onstart = () => {
        console.log('🔊 Speech started');
        setIsSpeaking(true);
      };
      
      utterance.onend = () => {
        console.log('🔊 Speech ended');
        setIsSpeaking(false);
      };
      
      utterance.onerror = (event) => {
        console.error('❌ Speech error:', event.error);
        setIsSpeaking(false);
      };

      synthRef.current.speak(utterance);
    }, 100); // 100ms delay after cancel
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
