'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useTapToListen } from './useTapToListen';

interface UseUnifiedVoiceReturn {
    transcript: string;
    isListening: boolean;
    isProcessing: boolean;
    mode: 'command';
    start: () => void;
    stop: () => void;
    reset: () => void;
    setCommandMode: () => void;
}

interface UseUnifiedVoiceProps {
    onCommandAccepted: (command: string) => void;
    onWakeWordDetected?: () => void; // Optional - for UI feedback
}

export function useUnifiedVoice({ onCommandAccepted, onWakeWordDetected }: UseUnifiedVoiceProps): UseUnifiedVoiceReturn {
    // Ref for tap-to-listen callback
    const handleTapCommandComplete = useCallback((command: string) => {
        console.log('✅ [VOICE] Command accepted:', command);
        onCommandAccepted(command);
    }, [onCommandAccepted]);

    // Use tap-to-listen for voice input
    const {
        transcript,
        isListening,
        startListening,
        stopListening,
    } = useTapToListen({
        onCommandComplete: handleTapCommandComplete,
        silenceTimeout: 2000, // 2 seconds of silence to auto-complete
    });

    // === PUBLIC API ===
    const start = useCallback(() => {
        console.log('� [VOICE] Starting voice recognition...');
        startListening();
    }, [startListening]);

    const stop = useCallback(() => {
        console.log('⏹️ [VOICE] Stopping voice recognition...');
        stopListening();
    }, [stopListening]);

    const reset = useCallback(() => {
        console.log('🔄 [VOICE] Resetting voice recognition');
        stopListening();
        // Don't auto-restart - let caller handle it
    }, [stopListening]);

    const setCommandMode = useCallback(() => {
        console.log('👆 [VOICE] Activating command mode');
        // Just start listening (no wake word, direct to listening)
        startListening();
    }, [startListening]);

    return {
        transcript,
        isListening,
        isProcessing: false,
        mode: 'command' as const,
        start,
        stop,
        reset,
        setCommandMode,
    };
}
