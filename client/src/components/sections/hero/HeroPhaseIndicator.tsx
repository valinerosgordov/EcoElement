import { motion, useTransform, type MotionValue } from 'framer-motion';

interface Props {
  progress: MotionValue<number>;
}

const phases = [
  { num: '01', label: 'Сырьё' },
  { num: '02', label: 'Структура' },
  { num: '03', label: 'Доставка' },
];

export function HeroPhaseIndicator({ progress }: Props) {
  // Active index: 0 → [0, 0.33), 1 → [0.33, 0.66), 2 → [0.66, 1]
  const activeIndex = useTransform(progress, [0, 0.33, 0.66, 1], [0, 1, 2, 2]);

  return (
    <div className="hidden lg:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col gap-6 items-end">
      {phases.map((p, i) => (
        <PhaseDot key={p.num} index={i} {...p} activeIndex={activeIndex} />
      ))}
    </div>
  );
}

function PhaseDot({
  index,
  num,
  label,
  activeIndex,
}: {
  index: number;
  num: string;
  label: string;
  activeIndex: MotionValue<number>;
}) {
  // Smooth opacity transition for the label
  const isActive = useTransform(activeIndex, (v) => Math.abs(v - index) < 0.5);
  const dotOpacity = useTransform(activeIndex, (v) => 0.25 + Math.max(0, 1 - Math.abs(v - index)) * 0.75);
  const labelOpacity = useTransform(isActive, (v) => (v ? 1 : 0));

  return (
    <div className="flex items-center gap-3">
      <motion.div className="flex flex-col items-end" style={{ opacity: labelOpacity }}>
        <span className="text-[10px] font-medium tracking-[0.18em] uppercase text-mint-deep tabular-nums">
          {num}
        </span>
        <span className="text-[12px] font-medium text-ink mt-0.5">{label}</span>
      </motion.div>
      <motion.div
        className="w-2.5 h-2.5 rounded-full bg-ink"
        style={{ opacity: dotOpacity }}
      />
    </div>
  );
}
