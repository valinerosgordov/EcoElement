import { useText } from '../../store/useTextsStore';
const benefits = [
  {
    title: 'Детоксикация',
    short: 'Выводит токсины и тяжёлые металлы',
    detail: 'Хитозан связывает и выводит из организма токсины, тяжёлые металлы и продукты метаболизма. Без побочных эффектов — сорбент работает только в кишечнике, не влияя на полезную микрофлору.',
  },
  {
    title: 'Суставы и мышцы',
    short: 'Снимает боль и воспаление',
    detail: 'Трансдермальный гель-бальзам доставляет глюкозамин и хондроитин через кожу напрямую к суставу. Восстанавливает хрящевые структуры.',
  },
  {
    title: 'Кожа и красота',
    short: 'Глубокое питание на клеточном уровне',
    detail: 'Космецевтика с трансдермальной доставкой питает кожу изнутри. Коллаген, гиалуроновая кислота и коэнзим Q10 проникают в глубокие слои эпидермиса.',
  },
  {
    title: 'Иммунитет',
    short: 'Укрепляет защитные силы организма',
    detail: 'Хитозан стимулирует выработку иммуноглобулинов и активирует макрофаги. Регулярный курс снижает частоту простудных заболеваний на 40%.',
  },
];

/** «Решения для каждой задачи» — тёмный блок с портретом Мечникова и четырьмя решениями. */
export function BenefitsSection() {
  const t = useText();
  return (
    <section className="shell mt-14 lg:mt-24">
      <div className="block-card">
        <img src="/images/cta-bg.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 grad-deep" />

        <div className="relative grid grid-cols-1 lg:grid-cols-[544px_1fr] gap-10 lg:gap-16 p-5 sm:p-8 lg:p-12">
          {/* Портрет и цитата — на мобиле после списка решений (mobile-фрейм) */}
          <div className="text-white order-2 lg:order-none">
            <img
              src="/images/mechnikov.jpg"
              alt="И.И. Мечников"
              className="w-full rounded-[12px] object-cover aspect-[544/539]"
              loading="lazy"
            />
            <p className="t-body-lg italic text-white mt-6 m-0">
              {t('home.benefits.quote')}
            </p>
            <p className="t-body-lg font-medium text-white mt-6 m-0">{t('home.benefits.quoteAuthor')}</p>
          </div>

          {/* Заголовок и решения */}
          <div className="text-white">
            <span className="chip chip-light">{t('home.benefits.chip')}</span>
            <h2 className="text-white mt-4 lg:mt-6 m-0 max-w-[691px]" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
              {t('home.benefits.title')}
            </h2>

            <div className="mt-8 lg:mt-12 grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-10">
              {benefits.map((b) => (
                <div key={b.title} className="pl-6 border-l border-white/40">
                  <h3 className="text-white m-0 text-[24px] lg:text-[32px] leading-none">{b.title}</h3>
                  <p className="text-white m-0 mt-3 text-[17px] lg:text-[22px] leading-[1.35]">{b.short}</p>
                  <p className="t-body text-white/85 mt-5 m-0">{b.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
