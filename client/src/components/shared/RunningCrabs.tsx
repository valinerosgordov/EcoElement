import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

interface CrabConfig {
  id: number;
  duration: number;
  y: number;
  size: number;
  opacity: number;
}

function CrabSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 68" fill="currentColor">
      {/* Top hat */}
      <rect x="24" y="6" width="16" height="12" rx="2" fill="#1a1a1a" />
      <rect x="20" y="16" width="24" height="4" rx="1" fill="#1a1a1a" />
      {/* Hat band */}
      <rect x="24" y="14" width="16" height="2" fill="#C41E3A" />

      {/* Body */}
      <ellipse cx="32" cy="38" rx="12" ry="9" />

      {/* Bow tie */}
      <polygon points="28,30 32,33 36,30 36,36 32,33 28,36" fill="#1a1a1a" />
      <circle cx="32" cy="33" r="1.5" fill="#C41E3A" />

      {/* Tuxedo front - white shirt */}
      <rect x="30" y="33" width="4" height="10" rx="1" fill="white" opacity="0.6" />
      {/* Buttons */}
      <circle cx="32" cy="36" r="0.8" fill="#1a1a1a" />
      <circle cx="32" cy="39" r="0.8" fill="#1a1a1a" />

      {/* Eyes */}
      <circle cx="27" cy="26" r="3" />
      <circle cx="37" cy="26" r="3" />
      <circle cx="27" cy="25" r="1.5" fill="white" />
      <circle cx="37" cy="25" r="1.5" fill="white" />
      {/* Eye stalks */}
      <rect x="26" y="20" width="2" height="7" rx="1" />
      <rect x="36" y="20" width="2" height="7" rx="1" />

      {/* Monocle on right eye */}
      <circle cx="37" cy="26" r="4.5" fill="none" stroke="#D4A830" strokeWidth="1" />
      <line x1="41" y1="28" x2="44" y2="34" stroke="#D4A830" strokeWidth="0.8" />

      {/* Claws */}
      <path d="M16 34 C12 30 8 32 10 36 C12 40 16 38 18 36" />
      <path d="M48 34 C52 30 56 32 54 36 C52 40 48 38 46 36" />
      {/* Legs left */}
      <line x1="22" y1="40" x2="14" y2="46" strokeWidth="2" stroke="currentColor" />
      <line x1="21" y1="42" x2="12" y2="44" strokeWidth="2" stroke="currentColor" />
      <line x1="21" y1="44" x2="13" y2="50" strokeWidth="2" stroke="currentColor" />
      {/* Legs right */}
      <line x1="42" y1="40" x2="50" y2="46" strokeWidth="2" stroke="currentColor" />
      <line x1="43" y1="42" x2="52" y2="44" strokeWidth="2" stroke="currentColor" />
      <line x1="43" y1="44" x2="51" y2="50" strokeWidth="2" stroke="currentColor" />
    </svg>
  );
}

function Crab({ config, onDone }: { config: CrabConfig; onDone: () => void }) {
  return (
    <motion.div
      className="absolute text-red-500"
      style={{ bottom: config.y, opacity: config.opacity }}
      initial={{ x: -40 }}
      animate={{ x: typeof window !== 'undefined' ? window.innerWidth + 40 : 2000 }}
      transition={{ duration: config.duration, ease: 'linear' }}
      onAnimationComplete={onDone}
    >
      <motion.div
        animate={{ y: [0, -3, 0, -2, 0], rotate: [0, -3, 0, 3, 0] }}
        transition={{ duration: 0.6, repeat: Infinity }}
      >
        <CrabSvg size={config.size} />
      </motion.div>
    </motion.div>
  );
}

const crabTemplates = [
  { duration: 14, y: 4, size: 28, opacity: 0.5 },
  { duration: 18, y: 8, size: 22, opacity: 0.4 },
  { duration: 12, y: 2, size: 26, opacity: 0.45 },
  { duration: 16, y: 10, size: 20, opacity: 0.35 },
  { duration: 15, y: 6, size: 24, opacity: 0.42 },
];

export function RunningCrabs() {
  const [activeCrabs, setActiveCrabs] = useState<CrabConfig[]>([]);
  const [nextId, setNextId] = useState(0);

  useEffect(() => {
    function spawnCrab() {
      const template = crabTemplates[Math.floor(Math.random() * crabTemplates.length)];
      const crab: CrabConfig = {
        ...template,
        id: Date.now() + Math.random(),
        y: template.y + Math.random() * 6,
      };
      setActiveCrabs(prev => [...prev, crab]);
      setNextId(prev => prev + 1);
    }

    // Spawn first one quickly
    const firstTimer = setTimeout(spawnCrab, 2000);

    // Then spawn every 6-12 seconds
    const interval = setInterval(() => {
      spawnCrab();
    }, 6000 + Math.random() * 6000);

    return () => {
      clearTimeout(firstTimer);
      clearInterval(interval);
    };
  }, [nextId]);

  const removeCrab = (id: number) => {
    setActiveCrabs(prev => prev.filter(c => c.id !== id));
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 h-14 pointer-events-none z-30 overflow-hidden">
      {activeCrabs.map(crab => (
        <Crab key={crab.id} config={crab} onDone={() => removeCrab(crab.id)} />
      ))}
    </div>
  );
}
