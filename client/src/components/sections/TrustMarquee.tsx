export function TrustMarquee() {
  return (
    <div className="bg-white border-y border-border py-6">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
          {[
            'Разработано с СО РАН',
            'Сертификат GMP',
            'ISO 9001',
            '100% натуральный состав',
            'Клинически протестировано',
          ].map((item) => (
            <div key={item} className="flex items-center gap-2">
              <svg className="w-4 h-4 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-[13px] text-charcoal font-medium">{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
