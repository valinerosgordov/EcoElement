import { useText } from '../../store/useTextsStore';
interface Milestone {
  year: string;
  title: string;
  text: string;
  /** true — карточка над осью (как в макете), false — под осью */
  above: boolean;
}

/** Хронология из макета: девять вех, карточки чередуются над и под осью. */
const milestones: Milestone[] = [
  { year: '2015', above: true,  title: 'Энтеросорбент нового поколения',
    text: 'Создан флагманский продукт на основе хитозана с уникальным принципом «умной» сорбции.' },
  { year: '2016', above: false, title: 'Выход в спортивную медицину',
    text: 'Продукция получила признание спортивного сообщества и стала партнером профильных мероприятий.' },
  { year: '2017', above: true,  title: 'Запуск косметической линейки',
    text: 'Началось производство инновационной косметики Day & Night для естественного омоложения кожи.' },
  { year: '2019', above: false, title: 'Разработка АНГИРИН',
    text: 'Создан защитный спрей для носа и рта, основанный на природных механизмах местного иммунитета.' },
  { year: '2022', above: true,  title: 'Функциональное питание',
    text: 'Представлена хрустящая пастила — новый формат ежедневной поддержки здоровья.' },
  { year: '2023', above: false, title: 'Новые продукты и признание',
    text: 'Выпущен комплекс «ЧАГА + ХИТОЗАН», расширено участие в крупнейших выставках и форумах страны.' },
  { year: '2024', above: true,  title: 'Научное признание',
    text: 'Начались публикации в медицинских изданиях и цикл лекций для профессионального сообщества врачей.' },
  { year: '2025', above: false, title: 'Инновации для медицины',
    text: 'Разработки компании представлены врачебному сообществу и получили высокую экспертную оценку.' },
  { year: '2026', above: true,  title: 'Новые горизонты науки',
    text: 'Развитие медицинских исследований, внедрение технологий в клиническую практику и масштабирование разработок.' },
];

function Card({ title, text }: { title: string; text: string }) {
  return (
    <div className="grad-card rounded-[12px] p-6 text-white w-[300px] lg:w-[356px]">
      <h3 className="text-white text-[20px] lg:text-[24px] leading-[1.15] m-0">{title}</h3>
      <p className="t-body text-white mt-4 m-0">{text}</p>
    </div>
  );
}

function Year({ value }: { value: string }) {
  return (
    <span className="font-display font-semibold text-[28px] lg:text-[32px] leading-none text-primary">{value}</span>
  );
}

/** «Наш путь» — горизонтальная лента вех с прокруткой (в макете 2940 px). */
export function CompanyTimelineSection() {
  const t = useText();

  return (
    <section className="mt-14 lg:mt-24">
      <div className="shell">
        <span className="chip chip-ink">{t('home.timeline.chip')}</span>
        <h2 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
          {t('home.timeline.title')}
        </h2>
      </div>

      <div className="mt-10 lg:mt-14 overflow-x-auto pb-4">
        <div className="flex items-stretch gap-8 lg:gap-12 px-3 min-w-max">
          {milestones.map((m) => (
            <div key={m.year} className="flex flex-col w-[300px] lg:w-[356px] shrink-0">
              {/* Верхняя половина */}
              <div className="h-[220px] flex items-end">
                {m.above && <Card title={m.title} text={m.text} />}
              </div>

              <div className="h-[56px] flex items-center">
                {m.above && <Year value={m.year} />}
              </div>

              {/* Ось с маркером */}
              <div className="relative h-6">
                <span className="absolute left-0 right-[-3rem] top-1/2 h-px bg-line-strong" />
                <span className="absolute left-0 top-0 w-6 h-6 rounded-full bg-surface-soft flex items-center justify-center text-accent text-[13px] leading-none">✳</span>
              </div>

              <div className="h-[56px] flex items-center">
                {!m.above && <Year value={m.year} />}
              </div>

              {/* Нижняя половина */}
              <div className="h-[220px] flex items-start">
                {!m.above && <Card title={m.title} text={m.text} />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
