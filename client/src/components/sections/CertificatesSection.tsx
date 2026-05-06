import { SectionHeading } from '../ui/SectionHeading';
import { AnimatedReveal } from '../shared/AnimatedReveal';
import { Check, TestTube, Certificate, Shield } from '../shared/Icons';

const certs = [
  { Icon: Check, title: 'Сертификат GMP', desc: 'Производство соответствует международным стандартам качества' },
  { Icon: TestTube, title: 'Заключение СО РАН', desc: 'Эффективность и безопасность подтверждены научными исследованиями' },
  { Icon: Certificate, title: 'ТР ТС соответствие', desc: 'Продукция соответствует техническому регламенту Таможенного союза' },
  { Icon: Shield, title: 'Стандарт ISO 9001', desc: 'Система менеджмента качества сертифицирована по международному стандарту' },
];

export function CertificatesSection() {
  return (
    <section className="py-16 md:py-24 bg-surface-soft">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <SectionHeading
          label="Сертификаты"
          title="Качество подтверждено"
          description="Все наши продукты прошли сертификацию и клинические испытания"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {certs.map((cert, i) => (
            <AnimatedReveal key={cert.title} delay={i * 0.08}>
              <div className="bg-surface border border-line rounded-2xl p-6 h-full transition-colors hover:border-line-strong">
                <div className="w-12 h-12 rounded-md border border-line-strong flex items-center justify-center mb-5 text-mint-deep">
                  <cert.Icon size={22} />
                </div>
                <h3 className="font-display text-[15px] font-semibold text-ink mb-2">{cert.title}</h3>
                <p className="text-muted text-[13px] leading-relaxed">{cert.desc}</p>
              </div>
            </AnimatedReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
