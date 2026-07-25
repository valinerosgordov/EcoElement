import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

/**
 * Мягкое появление страницы. Раньше здесь были две полноэкранные «шторки»
 * (fixed inset-0 bg-primary), из-за которых при незавершённой анимации
 * страница оставалась полностью синей — заменено на fade содержимого.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="overflow-x-hidden"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
