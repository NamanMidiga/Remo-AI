'use client';

import { useMemo, CSSProperties } from 'react';

interface VoiceOrbProps {
  isListening: boolean;
  isProcessing: boolean;
  transcript?: string;
  voiceLevel?: number;
  onOrbClick?: () => void;
}

// Grey/White Elegant Theme Colors
const colors = {
  mainBgStart: "rgb(80, 80, 90)",
  mainBgEnd: "rgb(30, 30, 35)",
  shadowColor1: "rgba(100, 100, 110, 0.8)",
  shadowColor2: "rgba(40, 40, 45, 0.6)",
  shadowColor3: "rgba(255, 255, 255, 0.9)",
  shadowColor4: "rgb(150, 150, 160)",
  shapeAStart: "rgb(200, 200, 210)",
  shapeAEnd: "rgb(120, 120, 130)",
  shapeBStart: "rgb(160, 160, 170)",
  shapeBEnd: "rgb(255, 255, 255)",
  shapeCStart: "rgb(140, 140, 150)",
  shapeCEnd: "rgb(80, 80, 90)",
  shapeDStart: "rgb(50, 50, 55)",
  shapeDEnd: "rgb(180, 180, 190)",
  glassStart: "rgba(255, 255, 255, 0.3)",
  glassEnd: "rgba(255, 255, 255, 0.1)",
  blobAColor: "rgba(100, 100, 110, 0.4)",
  blobBColor: "rgba(180, 180, 190, 0.3)",
  blobShineColor: "rgba(255, 255, 255, 0.6)",
};

export default function VoiceOrb({
  isListening,
  isProcessing,
  voiceLevel = 0,
  onOrbClick
}: VoiceOrbProps) {
  
  const size = 160;
  const animationSpeed = isListening ? 0.5 + voiceLevel * 0.5 : isProcessing ? 0.7 : 1;

  const cssVars = useMemo(() => ({
    '--orb-size': `${size}px`,
    '--main-bg-start': colors.mainBgStart,
    '--main-bg-end': colors.mainBgEnd,
    '--shadow-color-1': colors.shadowColor1,
    '--shadow-color-2': colors.shadowColor2,
    '--shadow-color-3': colors.shadowColor3,
    '--shadow-color-4': colors.shadowColor4,
    '--shape-a-start': colors.shapeAStart,
    '--shape-a-end': colors.shapeAEnd,
    '--shape-b-start': colors.shapeBStart,
    '--shape-b-end': colors.shapeBEnd,
    '--shape-c-start': colors.shapeCStart,
    '--shape-c-end': colors.shapeCEnd,
    '--shape-d-start': colors.shapeDStart,
    '--shape-d-end': colors.shapeDEnd,
    '--glass-start': colors.glassStart,
    '--glass-end': colors.glassEnd,
    '--blob-a-color': colors.blobAColor,
    '--blob-b-color': colors.blobBColor,
    '--blob-shine-color': colors.blobShineColor,
    '--animation-speed': `${animationSpeed}`,
  }) as CSSProperties, [size, animationSpeed]);

  return (
    <div className="flex flex-col items-center justify-center gap-8">
      <style jsx global>{`
        @keyframes rotateDiagonal {
          0% { transform: rotate(0deg) translateX(5%) rotate(0deg); }
          100% { transform: rotate(360deg) translateX(5%) rotate(-360deg); }
        }
        
        @keyframes hueShift {
          0% { filter: hue-rotate(0deg) brightness(1); }
          50% { filter: hue-rotate(15deg) brightness(1.1); }
          100% { filter: hue-rotate(0deg) brightness(1); }
        }
        
        @keyframes expand {
          0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.8; }
          50% { transform: scale(1.15) rotate(180deg); opacity: 1; }
        }
        
        @keyframes expand-b {
          0%, 100% { transform: scale(1.1) rotate(0deg); opacity: 0.7; }
          50% { transform: scale(1) rotate(-180deg); opacity: 0.9; }
        }
        
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.05); opacity: 1; }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-8px) scale(1.02); }
        }
        
        .orb-main {
          position: relative;
          width: var(--orb-size);
          height: var(--orb-size);
          border-radius: 50%;
          background: linear-gradient(135deg, var(--main-bg-start) 0%, var(--main-bg-end) 100%);
          box-shadow: 
            0 0 60px var(--shadow-color-1),
            0 0 100px var(--shadow-color-2),
            inset 0 0 40px var(--shadow-color-3),
            inset 0 -20px 40px var(--shadow-color-4);
          cursor: pointer;
          overflow: hidden;
          transition: transform 0.2s ease-out, box-shadow 0.3s ease;
        }
        
        .orb-main:hover {
          transform: scale(1.03);
          box-shadow: 
            0 0 80px var(--shadow-color-1),
            0 0 120px var(--shadow-color-2),
            inset 0 0 50px var(--shadow-color-3),
            inset 0 -20px 50px var(--shadow-color-4);
        }
        
        .orb-main:active {
          transform: scale(0.97);
        }
        
        .orb-main.listening {
          animation: float calc(2s * var(--animation-speed)) ease-in-out infinite;
          box-shadow: 
            0 0 100px var(--shadow-color-1),
            0 0 150px var(--shadow-color-2),
            inset 0 0 60px var(--shadow-color-3),
            inset 0 -20px 60px var(--shadow-color-4);
        }
        
        .orb-main.processing {
          animation: pulse calc(1.5s * var(--animation-speed)) ease-in-out infinite;
        }
        
        .shape-a, .shape-b, .shape-c, .shape-d {
          position: absolute;
          border-radius: 50%;
          filter: blur(12px);
        }
        
        .shape-a {
          width: 70%;
          height: 70%;
          top: 5%;
          left: 15%;
          background: linear-gradient(45deg, var(--shape-a-start), var(--shape-a-end));
          animation: rotateDiagonal calc(8s * var(--animation-speed)) linear infinite;
          opacity: 0.7;
        }
        
        .shape-b {
          width: 50%;
          height: 50%;
          bottom: 10%;
          right: 10%;
          background: linear-gradient(-45deg, var(--shape-b-start), var(--shape-b-end));
          animation: rotateDiagonal calc(6s * var(--animation-speed)) linear infinite reverse;
          opacity: 0.6;
        }
        
        .shape-c {
          width: 40%;
          height: 40%;
          top: 30%;
          left: 5%;
          background: linear-gradient(90deg, var(--shape-c-start), var(--shape-c-end));
          animation: hueShift calc(4s * var(--animation-speed)) ease-in-out infinite;
          opacity: 0.5;
        }
        
        .shape-d {
          width: 35%;
          height: 35%;
          bottom: 20%;
          left: 30%;
          background: linear-gradient(180deg, var(--shape-d-start), var(--shape-d-end));
          animation: rotateDiagonal calc(10s * var(--animation-speed)) linear infinite;
          opacity: 0.4;
        }
        
        .glass {
          position: absolute;
          top: 5%;
          left: 10%;
          width: 80%;
          height: 45%;
          background: linear-gradient(180deg, var(--glass-start) 0%, var(--glass-end) 100%);
          border-radius: 50% 50% 45% 45%;
          filter: blur(2px);
          opacity: 0.6;
        }
        
        .blob-container {
          position: absolute;
          inset: -10%;
          pointer-events: none;
        }
        
        .blob-a {
          position: absolute;
          top: -5%;
          left: -5%;
          width: 60%;
          height: 60%;
          animation: expand calc(6s * var(--animation-speed)) ease-in-out infinite;
        }
        
        .blob-b {
          position: absolute;
          bottom: -5%;
          right: -5%;
          width: 55%;
          height: 55%;
          animation: expand-b calc(5s * var(--animation-speed)) ease-in-out infinite;
        }
        
        .blob-shine {
          position: absolute;
          top: 10%;
          left: 25%;
          width: 40%;
          height: 40%;
          animation: expand calc(4s * var(--animation-speed)) ease-in-out infinite 0.5s;
        }
      `}</style>

      {/* Main Orb */}
      <div 
        className={`orb-main ${isListening ? 'listening' : ''} ${isProcessing ? 'processing' : ''}`}
        style={cssVars}
        onClick={onOrbClick}
      >
        {/* Inner Shapes */}
        <div className="shape-a" />
        <div className="shape-b" />
        <div className="shape-c" />
        <div className="shape-d" />
        
        {/* Glass Reflection */}
        <div className="glass" />
        
        {/* Blob Container */}
        <div className="blob-container">
          <svg className="blob-a" viewBox="0 0 200 200">
            <path
              fill="var(--blob-a-color)"
              d="M45.3,-51.2C58.3,-40.9,68.2,-25.4,70.6,-8.6C73,8.2,67.9,26.3,57.1,39.8C46.3,53.3,29.8,62.2,11.5,67.4C-6.8,72.6,-26.9,74.1,-42.7,66.1C-58.5,58.1,-70,40.6,-74.3,21.5C-78.6,2.4,-75.7,-18.3,-66,-34.8C-56.3,-51.3,-39.8,-63.6,-22.6,-72.1C-5.4,-80.6,12.5,-85.3,28.9,-79.2C45.3,-73.1,60.2,-56.2,45.3,-51.2Z"
              transform="translate(100 100)"
            />
          </svg>
          
          <svg className="blob-b" viewBox="0 0 200 200">
            <path
              fill="var(--blob-b-color)"
              d="M39.5,-47.5C52.9,-36.8,66.8,-26.1,71.4,-11.9C76,2.3,71.3,20,62.1,34.3C52.9,48.6,39.2,59.5,23.5,65.6C7.8,71.7,-9.9,73,-25.8,68.1C-41.7,63.2,-55.8,52.1,-64.9,37.4C-74,22.7,-78.1,4.4,-74.4,-12.1C-70.7,-28.6,-59.2,-43.3,-45.1,-54C-31,-64.7,-14.3,-71.4,-0.6,-70.7C13.1,-70,26.1,-61.9,39.5,-47.5Z"
              transform="translate(100 100)"
            />
          </svg>
          
          <svg className="blob-shine" viewBox="0 0 200 200">
            <ellipse
              cx="100"
              cy="100"
              rx="60"
              ry="40"
              fill="var(--blob-shine-color)"
              opacity="0.3"
            />
          </svg>
        </div>
      </div>

      {/* Status Text */}
      <p 
        className="text-xs text-white/40 uppercase tracking-widest font-medium mt-28"
        style={{
          animation: 'pulse 2s ease-in-out infinite',
        }}
      >
        {isListening ? 'Listening...' : isProcessing ? 'Thinking...' : 'Tap to speak'}
      </p>
    </div>
  );
}
