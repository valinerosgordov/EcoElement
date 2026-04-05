const items = [
  'Произведено в Новосибирске',
  'Совместно с СО РАН',
  'Сертификат GMP',
  '100% натуральный состав',
  'Без побочных эффектов',
  'Трансдермальная доставка',
  'Подходит для всей семьи',
];

export function TrustMarquee() {
  const doubled = [...items, ...items];

  return (
    <div className="bg-primary py-3.5 overflow-hidden">
      <div className="flex animate-[marquee_25s_linear_infinite] whitespace-nowrap">
        {doubled.map((msg, i) => (
          <span key={i} className="flex items-center gap-5 mx-5">
            <span className="text-white/50 text-[12px] font-medium tracking-wide">{msg}</span>
            <span className="text-accent-light/30 text-[6px]">●</span>
          </span>
        ))}
      </div>
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
