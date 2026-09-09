/** Круглая печать DOCTOR ECO из макета — накладывается на фото (см. Figma Group 5746). */
export function SealBadge({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute flex select-none items-center justify-center rounded-full bg-white/95 shadow-[0_6px_18px_-6px_rgba(46,60,86,0.35)] ${className}`}
    >
      <img src="/images/seal-doctor-eco.png" alt="" className="h-[74%] w-[74%] object-contain" />
    </span>
  );
}
