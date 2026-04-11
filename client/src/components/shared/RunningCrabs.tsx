import { motion } from 'framer-motion';

const crabs = [
  { delay: 0, duration: 16, y: 4, size: 28, opacity: 0.5 },
  { delay: 5, duration: 20, y: 8, size: 22, opacity: 0.35 },
  { delay: 10, duration: 14, y: 2, size: 26, opacity: 0.45 },
  { delay: 15, duration: 22, y: 10, size: 20, opacity: 0.3 },
  { delay: 8, duration: 18, y: 6, size: 24, opacity: 0.4 },
];

function CrabSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor">
      {/* Body */}
      <ellipse cx="32" cy="34" rx="12" ry="9" />
      {/* Eyes */}
      <circle cx="27" cy="26" r="3" />
      <circle cx="37" cy="26" r="3" />
      <circle cx="27" cy="25" r="1.5" fill="white" />
      <circle cx="37" cy="25" r="1.5" fill="white" />
      {/* Eye stalks */}
      <rect x="26" y="22" width="2" height="5" rx="1" />
      <rect x="36" y="22" width="2" height="5" rx="1" />
      {/* Claws */}
      <path d="M16 30 C12 26 8 28 10 32 C12 36 16 34 18 32" />
      <path d="M48 30 C52 26 56 28 54 32 C52 36 48 34 46 32" />
      {/* Legs left */}
      <line x1="22" y1="36" x2="14" y2="42" strokeWidth="2" stroke="currentColor" />
      <line x1="21" y1="38" x2="12" y2="40" strokeWidth="2" stroke="currentColor" />
      <line x1="21" y1="40" x2="13" y2="46" strokeWidth="2" stroke="currentColor" />
      {/* Legs right */}
      <line x1="42" y1="36" x2="50" y2="42" strokeWidth="2" stroke="currentColor" />
      <line x1="43" y1="38" x2="52" y2="40" strokeWidth="2" stroke="currentColor" />
      <line x1="43" y1="40" x2="51" y2="46" strokeWidth="2" stroke="currentColor" />
    </svg>
  );
}

export function RunningCrabs() {
  return (
    <div className="fixed bottom-0 left-0 right-0 h-14 pointer-events-none z-30 overflow-hidden">
      {crabs.map((crab, i) => (
        <motion.div
          key={i}
          className="absolute text-red-500"
          style={{ bottom: crab.y, opacity: crab.opacity }}
          initial={{ x: '-10%' }}
          animate={{ x: '110vw' }}
          transition={{
            duration: crab.duration,
            delay: crab.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <motion.div
            animate={{ y: [0, -3, 0, -2, 0], rotate: [0, -3, 0, 3, 0] }}
            transition={{ duration: 0.6, repeat: Infinity }}
          >
            <CrabSvg size={crab.size} />
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
}
