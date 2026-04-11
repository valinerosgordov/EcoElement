import { motion } from 'framer-motion';

const crabs = [
  { delay: 0, duration: 18, y: 0, size: 16, opacity: 0.08 },
  { delay: 4, duration: 22, y: 6, size: 12, opacity: 0.06 },
  { delay: 9, duration: 15, y: 2, size: 14, opacity: 0.07 },
  { delay: 14, duration: 20, y: 8, size: 10, opacity: 0.05 },
];

function CrabSvg({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M19 8.5c-.5-1-1.5-2-3-2.5.5-.5 1.5-1.5 2-3l-1.5-.5c-.5 1-1 2-2 2.5C13.5 4.5 12.8 4 12 4s-1.5.5-2.5 1c-1-.5-1.5-1.5-2-2.5L6 3c.5 1.5 1.5 2.5 2 3C6.5 6.5 5.5 7.5 5 8.5l1.5.5c.5-1 1-1.5 1.5-2 0 1 .5 2 1 3-1 .5-2.5 1-4 1v1.5c1.5 0 3-.5 4-1 0 1-.5 2.5-1.5 4l1.5.5c.5-1.5 1-3 1-4 .5.5 1.5 1 2 1s1.5-.5 2-1c0 1 .5 2.5 1 4l1.5-.5c-1-1.5-1.5-3-1.5-4 1 .5 2.5 1 4 1V11c-1.5 0-3-.5-4-1 .5-1 1-2 1-3 .5.5 1 1 1.5 2l1.5-.5z"/>
    </svg>
  );
}

export function RunningCrabs() {
  return (
    <div className="fixed bottom-0 left-0 right-0 h-8 pointer-events-none z-30 overflow-hidden">
      {crabs.map((crab, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ bottom: crab.y, opacity: crab.opacity }}
          initial={{ x: '-5%' }}
          animate={{ x: '105vw' }}
          transition={{
            duration: crab.duration,
            delay: crab.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <motion.div
            animate={{ y: [0, -2, 0, -1, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
          >
            <CrabSvg size={crab.size} className="text-primary" />
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
}
