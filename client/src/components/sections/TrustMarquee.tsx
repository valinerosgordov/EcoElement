import { Microscope, Leaf, Check, TestTube, Shield, People } from '../shared/Icons';

const items = [
  { Icon: Microscope, label: '10+ лет', sub: 'исследований' },
  { Icon: Leaf, label: '100%', sub: 'натуральный', tabular: true },
  { Icon: Check, label: 'GMP', sub: 'сертификат' },
  { Icon: TestTube, label: 'СО РАН', sub: 'научная база' },
  { Icon: Shield, label: '0', sub: 'побочных эффектов', tabular: true },
  { Icon: People, label: 'Для всей', sub: 'семьи' },
];

export function TrustMarquee() {
  return (
    <div className="bg-surface-soft py-10 border-y border-line">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-8">
          {items.map(({ Icon, label, sub, tabular }) => (
            <div key={sub} className="flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 rounded-full border border-line-strong flex items-center justify-center text-mint-deep">
                <Icon size={18} />
              </div>
              <div>
                <p className={`font-display text-[15px] font-semibold text-ink leading-tight ${tabular ? 'tabular-nums' : ''}`}>{label}</p>
                <p className="text-[12px] text-muted leading-tight mt-0.5">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
