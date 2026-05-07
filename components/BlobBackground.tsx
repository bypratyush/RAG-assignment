'use client';

import { motion } from 'framer-motion';

// Each sphere: dark-filled circle + transparent stroke-only circle with glow filter
// Animation: simple two-point mirror oscillation — no waypoints, no wave effect
const spheres = [
  {
    cx: 1260, cy: 130, r: 500,
    stroke: 'rgba(139,92,246,0.22)',
    strokeWidth: 1,
    fill: 'url(#fillA)',
    toX: 22, toY: 16,
    duration: 36,
  },
  {
    cx: 760, cy: 1010, r: 560,
    stroke: 'rgba(109,40,217,0.18)',
    strokeWidth: 1,
    fill: 'url(#fillB)',
    toX: -18, toY: -14,
    duration: 44,
  },
  {
    cx: -120, cy: 500, r: 400,
    stroke: 'rgba(124,58,237,0.16)',
    strokeWidth: 1,
    fill: 'url(#fillA)',
    toX: 20, toY: -18,
    duration: 39,
  },
  {
    cx: 180, cy: -60, r: 270,
    stroke: 'rgba(139,92,246,0.14)',
    strokeWidth: 1,
    fill: 'url(#fillB)',
    toX: -14, toY: 20,
    duration: 31,
  },
];

export default function BlobBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Thin glow around the stroke rim */}
          <filter id="rimGlow" x="-12%" y="-12%" width="124%" height="124%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Volumetric bloom for the light source */}
          <filter id="bloomFilter" x="-90%" y="-90%" width="280%" height="280%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="30" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <radialGradient id="fillA" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#110e24" stopOpacity="1" />
            <stop offset="100%" stopColor="#09080f" stopOpacity="1" />
          </radialGradient>

          <radialGradient id="fillB" cx="42%" cy="36%" r="60%">
            <stop offset="0%" stopColor="#0f0c20" stopOpacity="1" />
            <stop offset="100%" stopColor="#08070e" stopOpacity="1" />
          </radialGradient>

          <radialGradient id="bloomGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#d8b4fe" stopOpacity="0.18" />
            <stop offset="35%"  stopColor="#a855f7" stopOpacity="0.07" />
            <stop offset="70%"  stopColor="#7c3aed" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
          </radialGradient>
        </defs>

        {spheres.map((s, i) => (
          <motion.g
            key={i}
            // Single target → mirror → back to origin: clean linear oscillation, no waves
            animate={{ x: s.toX, y: s.toY }}
            transition={{
              duration: s.duration,
              repeat: Infinity,
              repeatType: 'mirror',
              ease: 'easeInOut',
            }}
          >
            <circle cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} />
            <circle
              cx={s.cx} cy={s.cy} r={s.r}
              fill="none"
              stroke={s.stroke}
              strokeWidth={s.strokeWidth}
              filter="url(#rimGlow)"
            />
          </motion.g>
        ))}

        {/* Soft purple light bloom — bottom-left */}
        <motion.ellipse
          cx={210} cy={820}
          rx={320} ry={270}
          fill="url(#bloomGrad)"
          filter="url(#bloomFilter)"
          animate={{ x: 16, y: -12 }}
          transition={{ duration: 42, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        />
      </svg>
    </div>
  );
}
