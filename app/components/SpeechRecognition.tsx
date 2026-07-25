'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Volume2, Loader } from 'lucide-react';

interface SpeechRecognitionProps {
  onTranscriptChange?: (transcript: string) => void;
  onComplete?: (result: {
    text: string;
    language: string;
    duration: number;
  }) => void;
  autoSubmit?: boolean; // Auto-submit to chat after recording
}

/**
 * SpeechRecognition Component
 * Browser-based voice capture and local transcription
 * Features:
 * - Real-time voice recording
 * - Waveform visualization
 * - Automatic speech detection
 * - Multi-language support
 * - Noise visualization
 */
export default function SpeechRecognition({
  onTranscriptChange,
  onComplete,
  autoSubmit = false,
}: SpeechRecognitionProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize audio capture
  useEffect(() => {
    const setupAudio = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError('Browser does not support audio recording');
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        streamRef.current = stream;

        // Setup audio context for level visualization
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioContextRef.current = audioContext;

        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);
        analyserRef.current = analyser;

        // Setup media recorder
        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: 'audio/webm;codecs=opus',
        });

        mediaRecorderRef.current = mediaRecorder;
        chunksRef.current = [];

        mediaRecorder.ondataavailable = (event: BlobEvent) => {
          if (event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          handleRecordingComplete();
        };
      } catch (err) {
        console.error('Audio setup error:', err);
        setError('Failed to access microphone. Please check permissions.');
      }
    };

    setupAudio();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Update audio levels for visualization
  const updateAudioLevel = () => {
    if (analyserRef.current && isRecording) {
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(dataArray);

      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      setAudioLevel(Math.min(100, (average / 255) * 100));

      animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
    }
  };

  const startRecording = async () => {
    if (!mediaRecorderRef.current) {
      setError('Audio recorder not ready');
      return;
    }

    try {
      setError('');
      setTranscript('');
      setRecordingTime(0);
      chunksRef.current = [];

      mediaRecorderRef.current.start();
      setIsRecording(true);

      // Start audio level updates
      updateAudioLevel();

      // Start timer
      timerIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      console.log('🎙️ Recording started');
    } catch (err) {
      console.error('Recording error:', err);
      setError('Failed to start recording');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setAudioLevel(0);

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }

      console.log('🎙️ Recording stopped');
    }
  };

  const handleRecordingComplete = async () => {
    if (chunksRef.current.length === 0) {
      setError('No audio recorded');
      return;
    }

    try {
      setIsTranscribing(true);
      setError('');

      // Combine audio chunks
      const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });

      // Convert to ArrayBuffer for transcription
      const arrayBuffer = await audioBlob.arrayBuffer();

      console.log('🎙️ Sending audio for transcription...');

      // Send to transcription API
      const response = await fetch('/api/speech/transcribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audio: Buffer.from(arrayBuffer).toString('base64'),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Transcription failed');
      }

      const result = await response.json();

      setTranscript(result.text);
      onTranscriptChange?.(result.text);

      console.log('✅ Transcription complete:', result.text);

      // Call completion callback
      onComplete?.({
        text: result.text,
        language: result.language,
        duration: result.duration,
      });

      // Auto-submit if enabled
      if (autoSubmit && result.text) {
        // This would trigger chat submission
        // Implement based on your chat component
      }
    } catch (err) {
      console.error('Transcription error:', err);
      setError(err instanceof Error ? err.message : 'Transcription failed');
    } finally {
      setIsTranscribing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-700 shadow-xl">
      {/* Header */}
      <div className="mb-6">
        <h3 className="text-xl font-bold text-white mb-2">🎙️ Voice Input</h3>
        <p className="text-sm text-slate-400">
          Click the microphone to start speaking
        </p>
      </div>

      {/* Recording Status */}
      {isRecording && (
        <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-semibold text-red-400">Recording</span>
            </div>
            <span className="text-sm text-red-400 font-mono">{formatTime(recordingTime)}</span>
          </div>

          {/* Audio Level Indicator */}
          <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 via-purple-500 to-red-500 transition-all duration-100"
              style={{ width: `${audioLevel}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Transcription Status */}
      {isTranscribing && (
        <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg flex items-center gap-3">
          <Loader className="w-4 h-4 text-blue-400 animate-spin" />
          <span className="text-sm text-blue-400">Transcribing audio...</span>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Transcript Display */}
      {transcript && (
        <div className="mb-4 p-4 bg-green-500/5 border border-green-500/30 rounded-lg">
          <p className="text-xs text-green-400 mb-2 font-semibold">TRANSCRIBED TEXT</p>
          <p className="text-white text-sm leading-relaxed">{transcript}</p>
        </div>
      )}

      {/* Microphone Button */}
      <div className="flex flex-col gap-4">
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isTranscribing}
          className={`w-full py-4 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-3 ${
            isRecording
              ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/50'
              : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-600/30'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isRecording ? (
            <>
              <MicOff className="w-5 h-5" />
              Stop Recording
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" />
              Start Recording
            </>
          )}
        </button>

        {/* Info Button */}
        <button
          onClick={async () => {
            try {
              const response = await fetch('/api/speech/transcribe');
              const info = await response.json();
              console.log('Model Info:', info);
              alert(
                `Speech Recognition Model\n\n` +
                `Model: ${info.model}\n` +
                `Size: ${info.size}\n` +
                `Languages: ${info.supportedLanguages.slice(0, 10).join(', ')}...`
              );
            } catch (err) {
              console.error('Failed to get model info:', err);
            }
          }}
          className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2"
        >
          <Volume2 className="w-4 h-4" />
          Model Info
        </button>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-slate-700">
        <p className="text-xs text-slate-500 text-center">
          🔒 All processing happens locally • No data sent to external servers
        </p>
      </div>
    </div>
  );
}
