'use client';

import { motion } from 'framer-motion';
import { Mic, MicOff } from 'lucide-react';

interface CommandBarProps {
  isListening: boolean;
  onMicClick: () => void;
}

export default function CommandBar({ 
  isListening, 
  onMicClick,
}: CommandBarProps) {

  return (
    <motion.div
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <motion.button
        type="button"
        onClick={onMicClick}
        className="w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300"
        style={{
          background: isListening ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.6)',
          border: '2px solid rgba(255, 255, 255, 0.3)',
          backdropFilter: 'blur(10px)'
        }}
        aria-label={isListening ? "Stop listening" : "Start listening"}
        aria-pressed={isListening}
      >
        {isListening ? (
          <MicOff className="w-7 h-7 text-white" />
        ) : (
          <Mic className="w-7 h-7 text-white" />
        )}
      </motion.button>
    </motion.div>
  );
}
