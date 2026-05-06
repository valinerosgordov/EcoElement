import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Phase1Crab } from './hero/Phase1Crab';
import { Phase2Molecule } from './hero/Phase2Molecule';
import { Phase3Cell } from './hero/Phase3Cell';
import { HeroPhaseIndicator } from './hero/HeroPhaseIndicator';

/**
 * Scroll-driven hero · 3 фазы крабом → молекулой → клеткой.
 * 300vh контейнер на desktop, sticky viewport внутри.
 * На мобиле — короткий 100vh, рендерим только Phase1 (мобильный UX без стори).
 */
export function HeroSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  });

  // Crossfade ranges:
  // 0   → 0.20 : phase 1 visible
  // 0.20 → 0.33: phase 1 fades out, phase 2 fades in
  // 0.33 → 0.55: phase 2 visible
  // 0.55 → 0.70: phase 2 fades out, phase 3 fades in
  // 0.70 → 1.0 : phase 3 visible
  const opacity1 = useTransform(scrollYProgress, [0, 0.20, 0.33], [1, 1, 0]);
  const opacity2 = useTransform(scrollYProgress, [0.20, 0.33, 0.55, 0.70], [0, 1, 1, 0]);
  const opacity3 = useTransform(scrollYProgress, [0.55, 0.70, 1], [0, 1, 1]);

  return (
    <>
      {/* Mobile · single static phase, no scroll story */}
      <div className="lg:hidden">
        <Phase1Crab />
      </div>

      {/* Desktop · scroll-driven 3-phase story */}
      <section ref={ref} className="hidden lg:block relative" style={{ height: '300vh' }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          <motion.div style={{ opacity: opacity1 }} className="absolute inset-0">
            <Phase1Crab />
          </motion.div>
          <motion.div style={{ opacity: opacity2 }} className="absolute inset-0">
            <Phase2Molecule />
          </motion.div>
          <motion.div style={{ opacity: opacity3 }} className="absolute inset-0">
            <Phase3Cell />
          </motion.div>

          <HeroPhaseIndicator progress={scrollYProgress} />
        </div>
      </section>
    </>
  );
}
