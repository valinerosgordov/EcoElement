import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';

const certs = [
  { title: 'Сертификат GMP', desc: 'Производство соответствует международным стандартам качества' },
  { title: 'Заключение СО РАН', desc: 'Эффективность и безопасность подтверждены научными исследованиями' },
  { title: 'ТР ТС Соответствие', desc: 'Продукция соответствует техническому регламенту Таможенного союза' },
  { title: 'Стандарт ISO 9001', desc: 'Система менеджмента качества сертифицирована по международному стандарту' },
];

export function CertificatesSection() {
  return (
    <section className="py-16 md:py-24 bg-cream">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Сертификаты"
          title="Качество подтверждено"
          description="Все наши продукты прошли сертификацию и клинические испытания"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {certs.map((cert, i) => (
            <AnimatedReveal key={cert.title} delay={i * 0.1}>
              <div className="bg-white rounded-[20px] p-6 h-full shadow-card hover:shadow-hover transition-shadow">
                <div className="w-12 h-12 rounded-[14px] bg-gradient-to-r from-accent to-accent-light flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h3 className="text-[15px] font-semibold text-charcoal mb-2">{cert.title}</h3>
                <p className="text-warm-gray text-[13px] leading-relaxed">{cert.desc}</p>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
