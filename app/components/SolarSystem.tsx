'use client';

import React from 'react';

interface OrbitalBody {
  id: string;
  radius: number; // in pixels
  speed: number; // duration in seconds
  size: number; // size in pixels
  color: string; // tailwind color
  glowColor: string; // shadow glow color
  direction?: 'clockwise' | 'counterclockwise';
  delay?: number; // animation delay
}

interface SolarSystemProps {
  bodies?: OrbitalBody[];
  showRings?: boolean;
  children?: React.ReactNode;
}

const defaultBodies: OrbitalBody[] = [
  {
    id: 'planet-1',
    radius: 192,
    speed: 30,
    size: 12,
    color: '#06b6d4',
    glowColor: 'rgba(6, 182, 212, 0.8)',
    direction: 'clockwise',
  },
  {
    id: 'planet-2',
    radius: 160,
    speed: 25,
    size: 10,
    color: '#f97316',
    glowColor: 'rgba(249, 115, 22, 0.8)',
    direction: 'counterclockwise',
  },
  {
    id: 'planet-3',
    radius: 144,
    speed: 35,
    size: 8,
    color: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.8)',
    direction: 'clockwise',
  },
  {
    id: 'asteroid-1',
    radius: 128,
    speed: 45,
    size: 6,
    color: '#d1d5db',
    glowColor: 'rgba(209, 213, 219, 0.6)',
    direction: 'counterclockwise',
    delay: 0.5,
  },
  {
    id: 'asteroid-2',
    radius: 110,
    speed: 40,
    size: 5,
    color: '#9ca3af',
    glowColor: 'rgba(156, 163, 175, 0.5)',
    direction: 'clockwise',
    delay: 1,
  },
];

const OrbitRing: React.FC<{ radius: number; index: number }> = ({ radius, index }) => {
  const opacity = [0.1, 0.08, 0.06][index % 3] || 0.05;
  return (
    <div
      className="absolute rounded-full border pointer-events-none"
      style={{
        width: `${radius * 2}px`,
        height: `${radius * 2}px`,
        borderColor: `rgba(255, 255, 255, ${opacity})`,
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
      }}
    />
  );
};

const OrbitalBody: React.FC<{ body: OrbitalBody }> = ({ body }) => {
  const animationName = `orbit-${body.id}`;
  const directionMultiplier = body.direction === 'counterclockwise' ? -1 : 1;
  const delay = body.delay || 0;
  const rotationDegrees = directionMultiplier * 360;

  return (
    <div
      style={{
        position: 'absolute',
        width: `${body.radius * 2}px`,
        height: `${body.radius * 2}px`,
        left: '50%',
        top: '50%',
        marginLeft: `${-body.radius}px`,
        marginTop: `${-body.radius}px`,
        animation: `${animationName} ${body.speed}s linear infinite`,
        animationDelay: `${-delay}s`,
      }}
      className="pointer-events-none"
    >
      {/* Orbital Body - positioned at top of orbit circle */}
      <div
        style={{
          position: 'absolute',
          width: `${body.size}px`,
          height: `${body.size}px`,
          backgroundColor: body.color,
          borderRadius: '50%',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          boxShadow: `0 0 16px ${body.glowColor}, 0 0 8px ${body.glowColor}`,
        }}
      />
      <style>{`
        @keyframes ${animationName} {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(${rotationDegrees}deg);
          }
        }
      `}</style>
    </div>
  );
};

export const SolarSystem: React.FC<SolarSystemProps> = ({
  bodies = defaultBodies,
  showRings = true,
  children,
}) => {
  // Calculate max radius for ring display
  const maxRadius = Math.max(...bodies.map((b) => b.radius));
  const ringRadii = Array.from(
    { length: 5 },
    (_, i) => maxRadius - (maxRadius / 5) * i
  );

  return (
    <div 
      className="flex-1 flex items-center justify-center relative w-full h-full"
      style={{ 
        overflow: 'visible',
        position: 'relative',
      }}
    >
      {/* Orbital Rings - Static background */}
      {showRings && ringRadii.map((radius, index) => (
        <OrbitRing key={`ring-${index}`} radius={radius} index={index} />
      ))}

      {/* Orbiting Bodies - rotating around center */}
      {bodies.map((body) => (
        <OrbitalBody key={body.id} body={body} />
      ))}

      {/* Central Content - Orb at center */}
      <div 
        style={{ 
          position: 'relative',
          zIndex: 10,
          pointerEvents: 'auto',
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default SolarSystem;
