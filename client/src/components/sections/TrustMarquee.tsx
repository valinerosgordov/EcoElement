const messages = [
  'Разработано совместно с СО РАН',
  'Натуральный состав',
  'Трансдермальная доставка',
  'Без побочных эффектов',
  'Сертифицировано GMP',
  'Подходит для всей семьи',
  'Клинически протестировано',
  '10+ лет исследований',
];

export function TrustMarquee() {
  const doubled = [...messages, ...messages];

  return (
    <div className="bg-charcoal py-4 overflow-hidden">
      <div className="flex animate-[marquee_30s_linear_infinite] whitespace-nowrap">
        {doubled.map((msg, i) => (
          <span key={i} className="flex items-center gap-6 mx-6">
            <span className="text-white/60 text-[11px] font-body font-medium tracking-[0.2em] uppercase">
              {msg}
            </span>
            <span className="text-accent-light/40 text-[8px]">◆</span>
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
