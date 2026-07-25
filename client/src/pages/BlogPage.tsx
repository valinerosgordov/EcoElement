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
      <section className="pt-8 lg:pt-12">
        <div className="shell">
          <nav className="t-body text-muted">
            <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
            <span className="mx-2">/</span>
            <span className="text-subtle">Блог</span>
          </nav>

          <div className="mt-10 md:mt-14">
            <span className="chip chip-ink">Материалы EcoElement</span>
            <h1 className="mt-4 lg:mt-6 m-0" style={{ fontSize: 'clamp(32px, 3.8vw, 72px)' }}>
              Блог
            </h1>
            <p className="t-body text-muted mt-5 max-w-[760px]">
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
                className={`btn-m h-12 text-[16px] lg:text-[18px] ${
                  activeCategory === tab.value
                    ? 'btn-m-primary'
                    : 'border border-line bg-white text-muted hover:text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 md:py-12">
        <div className="shell">
          {loading && <div className="py-24 text-center text-[14px] text-muted">Загрузка…</div>}

          {!loading && blogState.error && (
            <div className="card-m p-12 text-center t-body text-muted">
              Не удалось загрузить материалы
            </div>
          )}

          {!loading && !blogState.error && articles.length === 0 && (
            <div className="card-m p-12 text-center t-body text-muted">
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
                        n === page ? 'bg-primary text-white' : 'text-primary hover:bg-primary/10'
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
