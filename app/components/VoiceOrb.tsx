'use client';

import { motion } from 'framer-motion';

interface VoiceOrbProps {
  isListening: boolean;
  isProcessing: boolean;
  transcript?: string;
  voiceLevel?: number;
  onOrbClick?: () => void;
}

export default function VoiceOrb({ 
  isListening, 
  isProcessing, 
  transcript,
  voiceLevel = 0,
  onOrbClick 
}: VoiceOrbProps) {
  
  return (
    <div className="flex flex-col items-center justify-center gap-8">
      {/* Main Orb Container */}
      <motion.div
        className="relative cursor-pointer"
        onClick={onOrbClick}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        {/* Outer Glow Layer - Largest - Voice Reactive */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            width: '180px',
            height: '180px',
            left: '-30px',
            top: '-30px',
            background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)',
            filter: 'blur(20px)',
          }}
          animate={{
            scale: isListening 
              ? [1 + voiceLevel * 0.3, 1.2 + voiceLevel * 0.2, 1 + voiceLevel * 0.3]
              : isProcessing 
              ? [1, 1.15, 1] 
              : 1,
            opacity: isListening 
              ? [0.3 + voiceLevel * 0.4, 0.6 + voiceLevel * 0.3, 0.3 + voiceLevel * 0.4]
              : isProcessing 
              ? [0.4, 0.7, 0.4] 
              : 0.2,
          }}
          transition={{
            duration: isListening ? 0.3 + (0.5 * (1 - voiceLevel)) : isProcessing ? 1.2 : 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* Middle Ring - Responsive to voice */}
        <motion.div
          className="absolute rounded-full border-[2px]"
          style={{
            width: '140px',
            height: '140px',
            left: '-10px',
            top: '-10px',
            borderColor: isListening 
              ? `rgba(100, 200, 255, ${0.3 + voiceLevel * 0.5})`
              : 'rgba(255, 255, 255, 0.15)',
          }}
          animate={{
            scale: isListening 
              ? [1 + voiceLevel * 0.2, 1.15 + voiceLevel * 0.15, 1 + voiceLevel * 0.2]
              : isProcessing 
              ? [1, 1.1, 1] 
              : 1,
            opacity: isListening 
              ? [0.4 + voiceLevel * 0.3, 0.8 + voiceLevel * 0.2, 0.4 + voiceLevel * 0.3]
              : isProcessing 
              ? [0.5, 0.9, 0.5] 
              : 0.3,
            rotate: isProcessing ? 360 : 0,
          }}
          transition={{
            scale: {
              duration: isListening ? 0.3 + (0.3 * (1 - voiceLevel)) : isProcessing ? 1.5 : 2,
              repeat: Infinity,
              ease: 'easeInOut',
            },
            rotate: {
              duration: 3,
              repeat: Infinity,
              ease: 'linear',
            },
            borderColor: { duration: 0.1 },
            opacity: {
              duration: isListening ? 0.3 + (0.3 * (1 - voiceLevel)) : 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            },
          }}
        />

        {/* Inner Core - Main Orb */}
        <motion.div
          className="relative rounded-full backdrop-blur-sm"
          style={{
            width: '120px',
            height: '120px',
            borderWidth: '3px',
            borderColor: 'white',
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
            boxShadow: isListening 
              ? '0 0 60px rgba(255, 255, 255, 0.4), inset 0 0 20px rgba(255, 255, 255, 0.1)'
              : isProcessing
              ? '0 0 50px rgba(255, 255, 255, 0.3), inset 0 0 15px rgba(255, 255, 255, 0.08)'
              : '0 0 40px rgba(255, 255, 255, 0.2), inset 0 0 10px rgba(255, 255, 255, 0.05)',
          }}
          animate={{
            scale: isListening ? [1, 1.08, 1] : isProcessing ? [1, 1.05, 1] : [1, 1.03, 1],
            borderWidth: isListening ? ['3px', '4px', '3px'] : '3px',
          }}
          transition={{
            duration: isListening ? 0.5 : isProcessing ? 1.2 : 2.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {/* Inner Shimmer Effect */}
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{
              background: 'radial-gradient(circle at 40% 40%, rgba(255,255,255,0.15) 0%, transparent 50%)',
            }}
            animate={{
              opacity: isListening ? [0.3, 0.7, 0.3] : [0.2, 0.4, 0.2],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />

          {/* Pulsing Particles (when listening) */}
          {isListening && (
            <>
              <motion.div
                className="absolute w-2 h-2 bg-white rounded-full"
                style={{ left: '50%', top: '20%', x: '-50%' }}
                animate={{
                  y: [0, -10, 0],
                  opacity: [0.6, 1, 0.6],
                }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.div
                className="absolute w-2 h-2 bg-white rounded-full"
                style={{ left: '70%', top: '50%' }}
                animate={{
                  x: [0, 10, 0],
                  opacity: [0.6, 1, 0.6],
                }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
              />
              <motion.div
                className="absolute w-2 h-2 bg-white rounded-full"
                style={{ left: '30%', top: '50%' }}
                animate={{
                  x: [0, -10, 0],
                  opacity: [0.6, 1, 0.6],
                }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              />
            </>
          )}
        </motion.div>

        {/* Processing Spinner (when processing) */}
        {isProcessing && (
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{
              width: '120px',
              height: '120px',
              border: '2px solid transparent',
              borderTopColor: 'rgba(255, 255, 255, 0.6)',
              borderRightColor: 'rgba(255, 255, 255, 0.3)',
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />
        )}
      </motion.div>

      {/* Status Text */}
      <motion.p
        className="text-xs text-white/30 uppercase tracking-widest font-medium mt-32"
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {isListening ? 'Listening...' : isProcessing ? 'Thinking...' : 'Tap to speak'}
      </motion.p>
    </div>
  );
}
