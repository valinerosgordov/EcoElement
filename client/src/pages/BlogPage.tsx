import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, PlayCircle } from 'lucide-react';
import { BlogArticleCategory } from '../types';
import type { BlogArticle, BlogArticleCategory as BlogCategoryValue } from '../types';
import { api } from '../services/api';

const categoryTabs: { label: string; value: BlogCategoryValue }[] = [
  { label: 'Эксперты', value: BlogArticleCategory.Experts },
  { label: 'Полезные материалы', value: BlogArticleCategory.UsefulMaterials },
  { label: 'Для врачей', value: BlogArticleCategory.Doctors },
];

const categoryLabels: Record<BlogCategoryValue, string> = {
  [BlogArticleCategory.Experts]: 'Эксперты',
  [BlogArticleCategory.UsefulMaterials]: 'Полезные материалы',
  [BlogArticleCategory.Doctors]: 'Для врачей',
};

function formatDate(value: string | null) {
  if (!value) return 'Без даты';
  return new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function CoverPlaceholder() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#EBF5F9,#FFFFFF_48%,#DCF0F8)]">
      <span className="text-[10px] font-black uppercase tracking-[0.32em] text-accent-dark">EcoElement</span>
    </div>
  );
}

function ArticleCover({ src, title }: { src: string | null; title: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) return <CoverPlaceholder />;

  return (
    <img
      src={src}
      alt={title}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
    />
  );
}

function ArticleCard({ article, featured = false }: { article: BlogArticle; featured?: boolean }) {
  return (
    <Link
      to={`/blog/${article.slug}`}
      className={`group block overflow-hidden rounded-2xl border border-line bg-white no-underline transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-hover ${
        featured ? 'lg:col-span-2' : ''
      }`}
    >
      <div className={featured ? 'grid min-h-[360px] grid-cols-1 md:grid-cols-[1.05fr_.95fr]' : ''}>
        <div className={`relative overflow-hidden bg-surface-tint ${featured ? 'min-h-[260px] md:min-h-full' : 'aspect-[1.25/1]'}`}>
          <ArticleCover src={article.coverImageUrl} title={article.title} />
          <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-ink backdrop-blur">
            {article.subcategory || categoryLabels[article.category]}
          </div>
          {article.videoUrl && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/10 text-white opacity-95">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink/80 shadow-lg backdrop-blur">
                <PlayCircle size={28} />
              </span>
            </div>
          )}
        </div>

        <div className={featured ? 'flex min-h-[300px] flex-col justify-between p-7 md:p-8' : 'p-5'}>
          <div>
            <div className="mb-4 flex items-center gap-2 text-[12px] text-muted">
              <CalendarDays size={15} />
              <span>{formatDate(article.publishedAt ?? article.createdAt)}</span>
            </div>
            <h2 className={`${featured ? 'text-2xl md:text-3xl' : 'text-xl'} font-display font-semibold leading-tight text-ink`}>
              {article.title}
            </h2>
            <p className={`${featured ? 'mt-5 text-[15px]' : 'mt-4 text-[14px]'} line-clamp-3 text-muted`}>
              {article.excerpt}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-wrap gap-2">
              {article.tags.slice(0, featured ? 4 : 2).map((tag) => (
                <span key={tag} className="rounded-full bg-bg px-3 py-1 text-[11px] font-medium text-muted">
                  {tag}
                </span>
              ))}
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-colors group-hover:bg-coral">
              <ArrowUpRight size={18} />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function BlogPage() {
  const [activeCategory, setActiveCategory] = useState<BlogCategoryValue>(BlogArticleCategory.UsefulMaterials);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [blogState, setBlogState] = useState<{
    key: string;
    articles: BlogArticle[];
    totalCount: number;
    error: boolean;
  }>({ key: '', articles: [], totalCount: 0, error: false });

  const requestKey = `${activeCategory}:${activeTag ?? ''}`;

  useEffect(() => {
    api.blog.getTags().then(setTags).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.blog.getArticles({ category: activeCategory, tag: activeTag ?? undefined, pageSize: 12 })
      .then((response) => {
        if (!cancelled) {
          setBlogState({
            key: requestKey,
            articles: response.articles,
            totalCount: response.totalCount,
            error: false,
          });
        }
      })
      .catch(() => {
        if (!cancelled) setBlogState({ key: requestKey, articles: [], totalCount: 0, error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeTag, requestKey]);

  const loading = blogState.key !== requestKey;
  const articles = loading ? [] : blogState.articles;
  const featured = articles[0];
  const rest = articles.slice(1);

  return (
    <main className="min-h-screen bg-bg">
      <section className="border-b border-line bg-white pt-28 md:pt-36">
        <div className="mx-auto max-w-7xl px-6 pb-12 sm:px-8 lg:px-12">
          <nav className="mb-8 text-[12px]">
            <Link to="/" className="text-muted hover:text-ink">Главная</Link>
            <span className="mx-3 text-line-strongest">/</span>
            <span className="text-ink">Блог</span>
          </nav>

          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-4 text-[11px] font-black uppercase tracking-[0.32em] text-accent-dark">
                Материалы EcoElement
              </p>
              <h1 className="font-display text-5xl font-semibold leading-none text-ink md:text-7xl">
                Блог
              </h1>
            </div>
            <p className="max-w-xl text-[16px] leading-relaxed text-muted">
              Экспертные заметки и полезные материалы о хитозане, восстановлении, коже и ежедневной поддержке организма.
            </p>
          </div>
        </div>
      </section>

      <section className="py-8 md:py-10">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <div className="mb-6 flex flex-wrap gap-2">
            {categoryTabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => {
                  setActiveCategory(tab.value);
                  setActiveTag(null);
                }}
                className={`rounded-full border px-5 py-2.5 text-[12px] font-black uppercase tracking-[0.14em] transition-colors ${
                  activeCategory === tab.value
                    ? 'border-ink bg-ink text-white'
                    : 'border-line-strong bg-white text-muted hover:border-ink hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mb-10 flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTag(null)}
              className={`rounded-full border px-4 py-2 text-[12px] font-semibold transition-colors ${
                activeTag === null
                  ? 'border-coral bg-coral text-white'
                  : 'border-line-strong bg-white text-muted hover:border-ink hover:text-ink'
              }`}
            >
              Все темы
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveTag(tag)}
                className={`rounded-full border px-4 py-2 text-[12px] font-semibold transition-colors ${
                  activeTag === tag
                    ? 'border-coral bg-coral text-white'
                    : 'border-line-strong bg-white text-muted hover:border-ink hover:text-ink'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {loading && <div className="py-24 text-center text-[14px] text-muted">Загрузка...</div>}

          {!loading && blogState.error && (
            <div className="rounded-2xl border border-line bg-white p-12 text-center text-muted">
              Не удалось загрузить материалы
            </div>
          )}

          {!loading && !blogState.error && articles.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-12 text-center text-muted">
              Материалы пока не найдены
            </div>
          )}

          {!loading && !blogState.error && articles.length > 0 && (
            <>
              <div className="mb-5 text-[12px] font-semibold uppercase tracking-[0.2em] text-subtle">
                Найдено: {blogState.totalCount}
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <ArticleCard article={featured} featured />
                {rest.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
