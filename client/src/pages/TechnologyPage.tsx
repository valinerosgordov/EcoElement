import { AnimatedReveal } from '../components/shared/AnimatedReveal';

const techSteps = [
  {
    step: '01',
    title: 'Хитозановая основа',
    description: 'Хитозан — биосовместимый полимер, получаемый из панцирей ракообразных. Обладает уникальными сорбционными, антибактериальными и регенерирующими свойствами. Наши формулы используют высокоочищенный хитозан фармацевтического класса.',
  },
  {
    step: '02',
    title: 'Трансдермальная доставка',
    description: 'Запатентованная система доставки активных веществ через кожный барьер. В отличие от традиционных средств, наши формулы проникают в глубокие слои тканей, обеспечивая точное воздействие на клеточном уровне.',
  },
  {
    step: '03',
    title: 'Научная валидация',
    description: 'Все формулы разработаны совместно с учёными Сибирского отделения РАН. Эффективность и безопасность подтверждены клиническими исследованиями. Продукция сертифицирована и соответствует стандартам качества.',
  },
];

const advantages = [
  { title: 'В несколько раз эффективнее', description: 'Трансдермальная доставка обеспечивает биодоступность, недостижимую для стандартных продуктов.' },
  { title: 'Без побочных эффектов', description: 'Только натуральные ингредиенты, безопасные для длительного применения.' },
  { title: 'Подходит всем возрастам', description: 'От детей до пожилых людей — формулы адаптированы для всей семьи.' },
  { title: 'Быстрый результат', description: 'Видимый эффект уже после первого курса применения.' },
];

const INK   = '#2C3E50';
const MUTED = '#5C7080';
const BG    = '#EBF5F9';
const ACC   = '#ADC9D6';
const RED   = '#C8171C';

export function TechnologyPage() {
  return (
    <main className="min-h-screen" style={{ background: BG, color: INK }}>

      {/* ── Hero ── */}
      <section style={{ background: INK, paddingTop: 'clamp(80px,14vw,144px)', paddingBottom: 'clamp(48px,8vw,80px)' }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-12 text-center">
          <AnimatedReveal>
            <span style={{ display: 'inline-block', color: ACC, fontSize: 11, fontWeight: 700, letterSpacing: '0.4em', textTransform: 'uppercase', marginBottom: 16 }}>
              Наука и технологии
            </span>
          </AnimatedReveal>
          <AnimatedReveal delay={0.08}>
            <h1 className="font-display" style={{ fontSize: 'clamp(32px,6vw,60px)', fontWeight: 500, color: '#fff', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
              Технология EcoElement
            </h1>
          </AnimatedReveal>
          <AnimatedReveal delay={0.15}>
            <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 'clamp(14px,2vw,17px)', marginTop: 16, maxWidth: 520, margin: '16px auto 0' }}>
              Хитозан + трансдермальная доставка = максимальная эффективность
            </p>
          </AnimatedReveal>
        </div>
      </section>

      {/* ── Steps ── */}
      <section style={{ padding: 'clamp(48px,8vw,96px) 0' }}>
        <div className="max-w-5xl mx-auto px-6 lg:px-12">
          <div className="grid md:grid-cols-3 gap-6">
            {techSteps.map((item, i) => (
              <AnimatedReveal key={item.step} delay={i * 0.1}>
                <div style={{
                  padding: 'clamp(20px,4vw,36px) clamp(16px,3.5vw,32px)',
                  border: `1px solid rgba(44,62,80,0.12)`,
                  borderRadius: 'clamp(20px,4vw,48px)',
                  background: 'rgba(255,255,255,0.7)',
                  backdropFilter: 'blur(12px)',
                  position: 'relative',
                  overflow: 'hidden',
                  height: '100%',
                }}>
                  {/* Ghost — desktop only */}
                  <div aria-hidden="true" className="hidden lg:block" style={{
                    position: 'absolute', top: -16, right: -8,
                    fontSize: 120, fontWeight: 900, lineHeight: 1,
                    opacity: 0.04, userSelect: 'none',
                    fontFamily: "'Space Grotesk', sans-serif", color: INK,
                  }}>
                    {item.step}
                  </div>
                  {/* Pill */}
                  <div style={{
                    width: 48, height: 48, background: RED, borderRadius: 14,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 900, fontSize: 18, color: '#fff', marginBottom: 20,
                    fontFamily: "'Space Grotesk', sans-serif",
                  }}>
                    {item.step}
                  </div>
                  <h3 className="font-display" style={{ fontSize: 'clamp(17px,2.5vw,22px)', fontWeight: 600, marginBottom: 12, color: INK, letterSpacing: '-0.02em' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: 'clamp(13px,1.8vw,14px)', color: MUTED, lineHeight: 1.72, fontWeight: 400 }}>
                    {item.description}
                  </p>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Advantages ── */}
      <section style={{ padding: 'clamp(48px,8vw,96px) 0', background: 'rgba(255,255,255,0.5)' }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <AnimatedReveal>
            <div style={{ textAlign: 'center', marginBottom: 'clamp(32px,5vw,56px)' }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.4em', textTransform: 'uppercase', color: ACC }}>Преимущества</span>
              <h2 className="font-display" style={{ fontSize: 'clamp(26px,4vw,44px)', fontWeight: 400, marginTop: 12, color: INK, letterSpacing: '-0.02em' }}>
                Почему наши формулы работают
              </h2>
            </div>
          </AnimatedReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {advantages.map((adv, i) => (
              <AnimatedReveal key={adv.title} delay={i * 0.08}>
                <div style={{
                  padding: 'clamp(24px,4vw,40px)',
                  borderRadius: 'clamp(20px,3vw,36px)',
                  border: `1px solid rgba(44,62,80,0.10)`,
                  background: '#fff',
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: `${RED}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke={RED} strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h4 className="font-display" style={{ fontSize: 'clamp(15px,2vw,19px)', fontWeight: 600, color: INK, marginBottom: 8 }}>
                    {adv.title}
                  </h4>
                  <p style={{ fontSize: 'clamp(13px,1.6vw,15px)', color: MUTED, lineHeight: 1.7 }}>
                    {adv.description}
                  </p>
                </div>
              </AnimatedReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── For doctors ── */}
      <section style={{ padding: 'clamp(48px,8vw,96px) 0' }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <AnimatedReveal>
            <div style={{ textAlign: 'center', marginBottom: 'clamp(32px,5vw,56px)' }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.4em', textTransform: 'uppercase', color: ACC }}>Для специалистов</span>
              <h2 className="font-display" style={{ fontSize: 'clamp(26px,4vw,44px)', fontWeight: 400, marginTop: 12, color: INK }}>
                Информация для врачей
              </h2>
              <p style={{ color: MUTED, fontSize: 'clamp(13px,1.8vw,16px)', marginTop: 12, maxWidth: 480, margin: '12px auto 0' }}>
                Научная база и клинические данные для медицинских специалистов
              </p>
            </div>
          </AnimatedReveal>

          <AnimatedReveal delay={0.1}>
            <div style={{ borderRadius: 'clamp(20px,4vw,48px)', overflow: 'hidden', background: INK }}>
              <div style={{ padding: 'clamp(32px,6vw,64px)' }}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
                  {[
                    {
                      title: 'Клинические исследования',
                      text: 'Все продукты прошли клинические испытания на базе научных институтов СО РАН. Результаты опубликованы в рецензируемых научных журналах. Мы предоставляем полную документацию по запросу.',
                    },
                    {
                      title: 'Сертификация',
                      text: 'Продукция сертифицирована в соответствии с требованиями Технического регламента Таможенного союза. Все сертификаты доступны для ознакомления. Для получения документации свяжитесь с нами.',
                    },
                  ].map((block) => (
                    <div key={block.title}>
                      <div style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke={ACC} strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <h3 className="font-display" style={{ fontSize: 'clamp(16px,2.2vw,20px)', fontWeight: 600, color: '#fff', marginBottom: 12 }}>
                        {block.title}
                      </h3>
                      <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 'clamp(13px,1.6vw,15px)', lineHeight: 1.75 }}>
                        {block.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </AnimatedReveal>
        </div>
      </section>

    </main>
  );
}
