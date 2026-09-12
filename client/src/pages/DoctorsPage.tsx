import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ExternalLink, PlayCircle, UserRound } from 'lucide-react';
import { BlogArticleCategory } from '../types';
import type { BlogArticle } from '../types';
import { api } from '../services/api';
import { BlogTagPill } from '../components/blog/BlogCard';
import { DoctorVideosSection } from '../components/sections/DoctorVideosSection';

type DoctorsTab = 'lectures' | 'research';

const LECTURES_PAGE_SIZE = 3;

function documentLinkLabel(url: string) {
  if (/\.pdf(?:[?#]|$)/i.test(url)) return 'Скачать PDF';
  if (/\.pptx?(?:[?#]|$)/i.test(url)) return 'Скачать презентацию';
  return 'Открыть материал';
}

async function loadDoctorArticles(): Promise<BlogArticle[]> {
  const first = await api.blog.getArticles({ category: BlogArticleCategory.Doctors, pageSize: 50 });
  const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(first.totalCount / first.pageSize) - 1) }, (_, index) =>
    api.blog.getArticles({ category: BlogArticleCategory.Doctors, pageSize: 50, page: index + 2 })));
  return [...first.articles, ...rest.flatMap(page => page.articles)];
}

function formatDate(value: string | null) {
  if (!value) return 'Без даты';
  return new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function isLecture(article: BlogArticle) {
  const sub = (article.subcategory ?? '').toLowerCase();
  return Boolean(article.videoUrl) || sub.includes('лекц') || sub.includes('видео');
}

function isHostedVideo(article: BlogArticle) {
  return Boolean(article.videoUrl && /\.(mp4|webm)(?:[?#]|$)/i.test(article.videoUrl));
}

function isPatent(article: BlogArticle) {
  const sub = (article.subcategory ?? '').toLowerCase();
  return sub.includes('патент') || article.title.toLowerCase().startsWith('патент');
}

function LectureCard({ article }: { article: BlogArticle }) {
  return (
    <article className="rounded-[12px] grad-card p-6 lg:rounded-[24px]">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Video thumb — last on mobile per spec, first (left) on lg */}
        <Link
          to={`/blog/${article.slug}`}
          className="group relative order-last block aspect-[592/365] shrink-0 overflow-hidden rounded-[12px] bg-white/20 lg:order-none lg:w-[36%] lg:rounded-[24px]"
        >
          {article.coverImageUrl ? (
            <img
              src={article.coverImageUrl}
              alt={article.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[10px] font-black uppercase tracking-[0.32em] text-white/80">
              EcoElement
            </span>
          )}
          {article.videoUrl && (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur-sm transition-transform group-hover:scale-110">
                <PlayCircle size={44} strokeWidth={1.25} />
              </span>
            </span>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-white md:text-[17px]">
              <span className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/25">
                  <CalendarDays size={16} />
                </span>
                {formatDate(article.publishedAt ?? article.createdAt)}
              </span>
              {article.sourceName && (
                <span className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/25">
                    <UserRound size={16} />
                  </span>
                  {article.sourceName}
                </span>
              )}
            </div>
            <div className="hidden flex-col items-end gap-3 md:flex">
              {article.tags.slice(0, 3).map((tag) => (
                <BlogTagPill key={tag} tag={tag} dark />
              ))}
            </div>
          </div>

          {/* Tags below meta on mobile per spec */}
          {article.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 md:hidden">
              {article.tags.slice(0, 3).map((tag) => (
                <BlogTagPill key={tag} tag={tag} dark />
              ))}
            </div>
          )}

          <h3 className="mt-5 line-clamp-3 break-words font-display text-[22px] font-semibold leading-tight text-white md:mt-6 md:text-[26px] md:leading-[1.12] xl:text-[28px]">
            {article.title}
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed text-white/95 line-clamp-3 md:text-[17px]">
            {article.excerpt}
          </p>

          <div className="mt-6 flex flex-col gap-3 lg:mt-auto lg:flex-row lg:flex-wrap lg:pt-6">
            <Link
              to={`/blog/${article.slug}`}
              className="btn-m btn-m-primary w-full lg:w-auto"
            >
              Подробнее
            </Link>
            {article.videoUrl && (
              <a
                href={article.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-m btn-m-red w-full lg:w-auto"
              >
                Смотреть лекцию
                <ExternalLink size={16} />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function ResearchItem({ article }: { article: BlogArticle }) {
  return (
    <div className="flex flex-col items-start gap-6">
      <h3 className="font-display text-[19px] font-semibold leading-snug text-[#3F4F6A] md:text-[24px]">
        {article.title}
      </h3>
      {article.sourceUrl ? (
        <a
          href={article.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-m btn-m-red"
        >
          {documentLinkLabel(article.sourceUrl)}
        </a>
      ) : (
        <Link
          to={`/blog/${article.slug}`}
          className="btn-m btn-m-red"
        >
          Читать материал
        </Link>
      )}
    </div>
  );
}

function PatentItem({ article }: { article: BlogArticle }) {
  return (
    <div className="flex flex-col items-start gap-6">
      {article.coverImageUrl && (
        <div className="aspect-[456/644] w-full overflow-hidden rounded-[24px] bg-white shadow-[0_18px_35px_-18px_rgba(46,60,86,0.35)]">
          <img src={article.coverImageUrl} alt={article.title} className="h-full w-full object-cover" />
        </div>
      )}
      <h3 className="font-display text-[19px] font-semibold leading-snug text-[#3F4F6A] md:text-[24px]">
        {article.title}
      </h3>
      {article.sourceUrl ? (
        <a
          href={article.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-m btn-m-red"
        >
          {documentLinkLabel(article.sourceUrl)}
        </a>
      ) : (
        <Link
          to={`/blog/${article.slug}`}
          className="btn-m btn-m-red"
        >
          Читать материал
        </Link>
      )}
    </div>
  );
}

export function DoctorsPage() {
  const [tab, setTab] = useState<DoctorsTab>('lectures');
  const [lecturePage, setLecturePage] = useState(1);
  const lecturesTopRef = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<{ articles: BlogArticle[]; loading: boolean; error: boolean }>({
    articles: [],
    loading: true,
    error: false,
  });

  useEffect(() => {
    let cancelled = false;
    loadDoctorArticles()
      .then((response) => {
        if (!cancelled) setState({ articles: response, loading: false, error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ articles: [], loading: false, error: true });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const { lectures, research, patents } = useMemo(() => {
    const lectureItems = state.articles.filter(a => isLecture(a) && !isHostedVideo(a));
    const patentItems = state.articles.filter((a) => !isLecture(a) && isPatent(a));
    const researchItems = state.articles.filter((a) => !isLecture(a) && !isPatent(a));
    return { lectures: lectureItems, research: researchItems, patents: patentItems };
  }, [state.articles]);

  const lectureTotalPages = Math.max(1, Math.ceil(lectures.length / LECTURES_PAGE_SIZE));

  const activeTab = tab;
  const videos = state.articles.filter(isHostedVideo);
  const pagedLectures = useMemo(
    () => lectures.slice((lecturePage - 1) * LECTURES_PAGE_SIZE, lecturePage * LECTURES_PAGE_SIZE),
    [lectures, lecturePage],
  );

  const selectLecturePage = (value: number) => {
    setLecturePage(value);
    lecturesTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const tabs: { key: DoctorsTab; label: string }[] = [
    { key: 'lectures', label: 'Лекции' },
    { key: 'research', label: 'Исследования' },
  ];

  return (
    <main className="min-h-screen bg-surface-soft">
      <section className="pt-8 lg:pt-12">
        <div className="shell">
          <nav className="t-body text-muted">
            <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
            <span className="mx-2 text-muted">/</span>
            <span className="text-subtle">Для врачей</span>
          </nav>

          <div className="mt-10 md:mt-14">
            <span className="chip chip-ink">
              Материалы для специалистов
            </span>
            <h1 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
              Для врачей
            </h1>
            <p className="t-body text-muted mt-5 max-w-[760px]">
              Клинические исследования, экспертные видео и рекомендации врачей — всё, что нужно для
              профессионального применения продуктов EcoElement.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 md:mt-12">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                  className={`btn-m h-12 text-[16px] lg:text-[18px] ${
                    activeTab === item.key ? 'btn-m-primary' : 'border border-line bg-white text-muted hover:text-primary'
                  }`}
                  aria-current={activeTab === item.key ? 'true' : undefined}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 md:py-12">
        <div className="shell">
          {state.loading && <div className="py-24 text-center text-[14px] text-muted">Загрузка…</div>}

          {!state.loading && state.error && (
            <div className="card-m p-12 text-center t-body text-muted">
              Не удалось загрузить материалы
            </div>
          )}

          {!state.loading && !state.error && activeTab === 'lectures' && (
            lectures.length > 0 ? (
              <>
                <div ref={lecturesTopRef} className="scroll-mt-24 space-y-6">
                  {pagedLectures.map((article) => (
                    <LectureCard key={article.id} article={article} />
                  ))}
                </div>

                {lectureTotalPages > 1 && (
                  <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
                    {Array.from({ length: lectureTotalPages }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => selectLecturePage(n)}
                        className={`h-10 min-w-10 rounded-xl px-2 text-[16px] tabular-nums transition-colors md:text-[18px] ${
                          n === lecturePage ? 'bg-primary text-white' : 'text-primary hover:bg-primary/10'
                        }`}
                        aria-label={`Страница ${n}`}
                        aria-current={n === lecturePage ? 'page' : undefined}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              videos.length === 0 ? <div className="card-m p-12 text-center t-body text-muted">
                Лекции пока не добавлены
              </div> : null
            )
          )}

          {!state.loading && !state.error && activeTab === 'research' && (
            <>
              <h2 className="font-display text-[26px] font-semibold text-ink md:text-[32px]">
                Наши исследования
              </h2>
              {research.length > 0 ? (
                <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-12 md:grid-cols-2">
                  {research.map((article) => (
                    <ResearchItem key={article.id} article={article} />
                  ))}
                </div>
              ) : (
                <p className="mt-6 text-[15px] text-muted">Исследования пока не добавлены.</p>
              )}

              {patents.length > 0 && (
                <>
                  <h2 className="mt-16 font-display text-[26px] font-semibold text-ink md:text-[32px]">
                    Наши патенты
                  </h2>
                  <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                    {patents.map((article) => (
                      <PatentItem key={article.id} article={article} />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </section>
      {!state.loading && !state.error && <DoctorVideosSection videos={videos} />}
    </main>
  );
}
