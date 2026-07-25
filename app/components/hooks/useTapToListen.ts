'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface UseTapToListenReturn {
    transcript: string;
    isListening: boolean;
    error: string | null;
    startListening: () => void;
    stopListening: () => void;
}

interface UseTapToListenProps {
    onCommandComplete: (command: string) => void;
    silenceTimeout?: number; // ms to wait after speech ends
}

export function useTapToListen({
    onCommandComplete,
    silenceTimeout = 2000,
}: UseTapToListenProps): UseTapToListenReturn {
    const [transcript, setTranscript] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Refs
    interface SpeechRecognitionType {
        continuous: boolean;
        interimResults: boolean;
        language: string;
        maxAlternatives: number;
        onstart: (() => void) | null;
        onresult: ((event: unknown) => void) | null;
        onerror: ((event: unknown) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
    }

    const recognitionRef = useRef<SpeechRecognitionType | null>(null);
    const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const restartTimerRef = useRef<NodeJS.Timeout | null>(null);
    const onCommandCompleteRef = useRef(onCommandComplete);
    const isActiveRef = useRef(false);
    const finalTranscriptRef = useRef('');
    const lastSpeechTimeRef = useRef<number>(0);

    // Keep callback ref updated
    useEffect(() => {
        onCommandCompleteRef.current = onCommandComplete;
    }, [onCommandComplete]);

    // Initialize speech recognition
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const SpeechRecognitionAPI =
            (window as unknown as Record<string, unknown>).SpeechRecognition ||
            (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

        if (!SpeechRecognitionAPI) {
            console.warn('⚠️ Speech Recognition API not available');
            setError('Speech recognition not supported in this browser');
            return;
        }

        const recognition = new (SpeechRecognitionAPI as new () => SpeechRecognitionType)();
        recognitionRef.current = recognition;

        // Configure for best accuracy and reliability
        recognition.continuous = false; // Important: Stop on pause/silence
        recognition.interimResults = true;
        recognition.language = 'en-US';
        recognition.maxAlternatives = 1; // Get best match only for better accuracy

        recognition.onstart = () => {
            console.log('🎤 [TAP] Microphone STARTED');
            setIsListening(true);
            setError(null);
            finalTranscriptRef.current = '';
        };

        recognition.onresult = ((event: unknown) => {
            const speechEvent = event as {
                resultIndex: number;
                results: Array<{
                    [key: number]: { transcript: string; confidence: number };
                    isFinal: boolean;
                    length: number;
                }>;
            };

            let interimText = '';
            let finalText = '';

            // Process all results - prioritize final results
            for (let i = speechEvent.resultIndex; i < speechEvent.results.length; i++) {
                const result = speechEvent.results[i];
                const transcriptPart = result[0].transcript.trim();
                const confidence = result[0].confidence;

                // Only use results with reasonable confidence
                if (confidence > 0.5 || result.isFinal) {
                    if (result.isFinal) {
                        finalText += transcriptPart + ' ';
                        console.log(`📝 [TAP] FINAL: "${transcriptPart}" (confidence: ${(confidence * 100).toFixed(0)}%)`);
                    } else {
                        interimText += transcriptPart;
                    }
                }
            }

            // Combine for display
            const displayText = (finalText + interimText).trim();
            if (displayText) {
                setTranscript(displayText);
                console.log(`🎤 [TAP] Transcript: "${displayText}"`);
            }

            // Update last speech time
            if (finalText.trim() || interimText.trim()) {
                lastSpeechTimeRef.current = Date.now();
            }

            // If we got final text, update ref and start silence timer
            if (finalText.trim()) {
                finalTranscriptRef.current = (finalTranscriptRef.current + ' ' + finalText).trim();

                // Clear existing timer
                if (silenceTimerRef.current) {
                    clearTimeout(silenceTimerRef.current);
                }

                // Start silence detection timer - wait for complete silence
                console.log(`⏱️ [TAP] Waiting for ${silenceTimeout}ms of silence after speech...`);
                silenceTimerRef.current = setTimeout(() => {
                    if (isActiveRef.current && finalTranscriptRef.current.trim()) {
                        const timeSinceLastSpeech = Date.now() - lastSpeechTimeRef.current;
                        if (timeSinceLastSpeech >= silenceTimeout) {
                            const command = finalTranscriptRef.current.trim();
                            console.log(`✅ [TAP] Command complete after silence: "${command}"`);

                            // Stop listening and send command
                            isActiveRef.current = false;
                            recognitionRef.current?.stop();
                            onCommandCompleteRef.current(command);
                        }
                    }
                }, silenceTimeout);
            }
        }) as ((event: unknown) => void);

        recognition.onerror = ((event: unknown) => {
            const err = event as { error: string };

            if (err.error !== 'no-speech' && err.error !== 'aborted') {
                console.warn(`⚠️ [TAP] Speech error: ${err.error}`);
                setError(`Error: ${err.error}`);
            }
        }) as ((event: unknown) => void);

        recognition.onend = () => {
            console.log('🛑 [TAP] Speech recognition ENDED');

            // Clear any existing restart timer
            if (restartTimerRef.current) {
                clearTimeout(restartTimerRef.current);
                restartTimerRef.current = null;
            }

            // Check if we have a complete command
            if (isActiveRef.current && finalTranscriptRef.current.trim()) {
                const command = finalTranscriptRef.current.trim();
                console.log(`✅ [TAP] Command complete (from recognition end): "${command}"`);

                // Stop and send command
                isActiveRef.current = false;
                if (silenceTimerRef.current) {
                    clearTimeout(silenceTimerRef.current);
                    silenceTimerRef.current = null;
                }
                onCommandCompleteRef.current(command);
            } else if (isActiveRef.current) {
                // Still active but no speech detected - auto-restart
                console.log('🔄 [TAP] Recognition ended with no speech, restarting...');
                restartTimerRef.current = setTimeout(() => {
                    if (isActiveRef.current && recognitionRef.current) {
                        try {
                            recognitionRef.current.start();
                            console.log('✅ [TAP] Recognition restarted');
                        } catch (e) {
                            console.warn('⚠️ [TAP] Failed to restart:', e);
                            setIsListening(false);
                            isActiveRef.current = false;
                        }
                    }
                }, 300);
            } else {
                setIsListening(false);
                // Clear silence timer
                if (silenceTimerRef.current) {
                    clearTimeout(silenceTimerRef.current);
                    silenceTimerRef.current = null;
                }
            }
        };

        return () => {
            if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
            }
            if (restartTimerRef.current) {
                clearTimeout(restartTimerRef.current);
            }
            isActiveRef.current = false;
            recognition.abort();
        };
    }, [silenceTimeout]);

    const startListening = useCallback(() => {
        if (!recognitionRef.current) {
            console.warn('⚠️ [TAP] Recognition not available');
            setError('Speech recognition not available');
            return;
        }

        // If already listening, don't start again
        if (isActiveRef.current) {
            console.log('⚠️ [TAP] Already listening, ignoring start request');
            return;
        }

        console.log('👆 [TAP] Starting tap-to-listen...');
        isActiveRef.current = true;
        setTranscript('');
        setError(null);
        finalTranscriptRef.current = '';
        lastSpeechTimeRef.current = Date.now();

        // Clear any existing timers
        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
        if (restartTimerRef.current) {
            clearTimeout(restartTimerRef.current);
            restartTimerRef.current = null;
        }

        try {
            recognitionRef.current.start();
            console.log('✅ [TAP] Recognition started');
        } catch (e) {
            console.warn('⚠️ [TAP] Failed to start recognition:', e);
            setError('Failed to start listening');
            isActiveRef.current = false;
        }
    }, []);

    const stopListening = useCallback(() => {
        console.log('⏹️ [TAP] Stopping tap-to-listen');
        isActiveRef.current = false;

        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }

        if (restartTimerRef.current) {
            clearTimeout(restartTimerRef.current);
            restartTimerRef.current = null;
        }

        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }

        setTranscript('');
        setIsListening(false);
    }, []);

    return {
        transcript,
        isListening,
        error,
        startListening,
        stopListening,
    };
}
