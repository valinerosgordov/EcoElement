import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BlogArticleCategory } from '../types';
import type { BlogArticle, BlogArticleCategory as BlogCategoryValue } from '../types';
import { api } from '../services/api';
import { BlogCard } from '../components/blog/BlogCard';

const PAGE_SIZE = 6;

const categoryTabs: { label: string; value: BlogCategoryValue | null }[] = [
  { label: 'Все', value: null },
  { label: 'Эксперты', value: BlogArticleCategory.Experts },
  { label: 'Полезные материалы', value: BlogArticleCategory.UsefulMaterials },
  { label: 'Для врачей', value: BlogArticleCategory.Doctors },
];

export function BlogPage() {
  const [activeCategory, setActiveCategory] = useState<BlogCategoryValue | null>(null);
  const [page, setPage] = useState(1);
  const [blogState, setBlogState] = useState<{
    key: string;
    articles: BlogArticle[];
    totalCount: number;
    error: boolean;
  }>({ key: '', articles: [], totalCount: 0, error: false });

  const requestKey = `${activeCategory ?? 'all'}:${page}`;

  useEffect(() => {
    let cancelled = false;
    api.blog
      .getArticles({ category: activeCategory ?? undefined, page, pageSize: PAGE_SIZE })
      .then((response) => {
        if (!cancelled) {
          setBlogState({ key: requestKey, articles: response.articles, totalCount: response.totalCount, error: false });
        }
      })
      .catch(() => {
        if (!cancelled) setBlogState({ key: requestKey, articles: [], totalCount: 0, error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, page, requestKey]);

  const loading = blogState.key !== requestKey;
  const articles = loading ? [] : blogState.articles;
  const totalPages = Math.max(1, Math.ceil(blogState.totalCount / PAGE_SIZE));

  const selectCategory = (value: BlogCategoryValue | null) => {
    setActiveCategory(value);
    setPage(1);
  };

  const selectPage = (value: number) => {
    setPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen bg-surface-soft">
      <section className="pt-28 md:pt-36">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <nav className="text-[15px] md:text-[17px]">
            <Link to="/" className="text-[#3F4F6A] no-underline hover:text-accent">Главная</Link>
            <span className="mx-2 text-[#3F4F6A]">/</span>
            <span className="text-subtle">Блог</span>
          </nav>

          <div className="mt-10 md:mt-14">
            <span className="inline-flex items-center rounded-full bg-surface-tint/60 px-4 py-2 text-[14px] leading-none text-[#3F4F6A] md:text-[16px]">
              Материалы EcoElement
            </span>
            <h1 className="mt-3 font-display text-[32px] font-semibold leading-none text-ink md:text-[56px] lg:text-[72px]">
              Блог
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#3F4F6A] md:mt-6 md:text-[18px]">
              Экспертные заметки и полезные материалы о хитозане, восстановлении, коже и ежедневной
              поддержке организма.
            </p>
          </div>

          {/* Category chips */}
          <div className="mt-8 flex flex-wrap gap-3 md:mt-12">
            {categoryTabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => selectCategory(tab.value)}
                className={`h-12 rounded-xl px-6 text-[16px] transition-colors md:text-[18px] ${
                  activeCategory === tab.value
                    ? 'bg-coral text-white'
                    : 'border border-line bg-white text-[#3F4F6A] hover:border-coral hover:text-coral'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 md:py-12">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          {loading && <div className="py-24 text-center text-[14px] text-muted">Загрузка…</div>}

          {!loading && blogState.error && (
            <div className="rounded-3xl border border-line bg-white p-12 text-center text-muted">
              Не удалось загрузить материалы
            </div>
          )}

          {!loading && !blogState.error && articles.length === 0 && (
            <div className="rounded-3xl border border-line bg-white p-12 text-center text-muted">
              Материалы пока не найдены
            </div>
          )}

          {!loading && !blogState.error && articles.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {articles.map((article) => (
                  <BlogCard key={article.id} article={article} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => selectPage(n)}
                      className={`h-10 min-w-10 rounded-xl px-2 text-[16px] tabular-nums transition-colors md:text-[18px] ${
                        n === page ? 'bg-coral text-white' : 'text-coral hover:bg-coral/10'
                      }`}
                      aria-label={`Страница ${n}`}
                      aria-current={n === page ? 'page' : undefined}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
