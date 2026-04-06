export function TrustMarquee() {
  return (
    <div className="bg-cream py-8">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {[
            { icon: '🔬', label: '10+ лет', sub: 'исследований' },
            { icon: '🌿', label: '100%', sub: 'натуральный' },
            { icon: '✓', label: 'GMP', sub: 'сертификат' },
            { icon: '🧪', label: 'СО РАН', sub: 'научная база' },
            { icon: '🛡️', label: '0', sub: 'побочных эффектов' },
            { icon: '👨‍👩‍👧', label: 'Для всей', sub: 'семьи' },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <span className="text-2xl mb-2 block">{item.icon}</span>
              <p className="text-[15px] font-bold text-charcoal">{item.label}</p>
              <p className="text-[12px] text-warm-gray">{item.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
