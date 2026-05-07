import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Добавляем padding-bottom на мобилке под ControlBar */}
      <div className="pb-20 lg:pb-0 overflow-x-hidden">
        {children}
      </div>
      <motion.div
        className="fixed inset-0 z-[9999] bg-primary origin-bottom pointer-events-none"
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        exit={{ scaleY: 1 }}
        transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] as const }}
      />
      <motion.div
        className="fixed inset-0 z-[9998] bg-primary-dark origin-bottom pointer-events-none"
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        exit={{ scaleY: 1 }}
        transition={{ duration: 0.5, delay: 0.08, ease: [0.76, 0, 0.24, 1] as const }}
      />
    </>
  );
}
