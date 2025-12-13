export interface VoiceOrbProps {
  isListening: boolean;
  isProcessing: boolean;
  transcript?: string;
  onOrbClick?: () => void;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface SpotifyTrack {
  name: string;
  artist: string;
  uri: string;
}
