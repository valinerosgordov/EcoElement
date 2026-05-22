import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, ExternalLink, PlayCircle } from 'lucide-react';
import { BlogArticleCategory } from '../types';
import type { BlogArticle } from '../types';
import { api } from '../services/api';

function formatDate(value: string | null) {
  if (!value) return 'Без даты';
  return new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getVideoEmbedUrl(url: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    if (parsed.hostname.includes('youtu.be')) {
      return `https://www.youtube.com/embed/${parsed.pathname.replace('/', '')}`;
    }
    if (parsed.hostname.includes('rutube.ru')) {
      const match = parsed.pathname.match(/\/video\/([^/]+)/);
      return match ? `https://rutube.ru/play/embed/${match[1]}` : url;
    }
    if (parsed.hostname.includes('vk.com') && parsed.pathname.includes('video_ext')) {
      return url;
    }
  } catch {
    return null;
  }

  return null;
}

function DoctorResourceCard({ article, featured = false }: { article: BlogArticle; featured?: boolean }) {
  const embedUrl = getVideoEmbedUrl(article.videoUrl);

  return (
    <article className={`overflow-hidden rounded-2xl border border-line bg-white ${featured ? 'lg:col-span-2' : ''}`}>
      <div className={featured ? 'grid grid-cols-1 md:grid-cols-[1.15fr_.85fr]' : ''}>
        <div className={`relative bg-surface-tint ${featured ? 'min-h-[300px]' : 'aspect-video'}`}>
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={article.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : article.coverImageUrl ? (
            <img src={article.coverImageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#EBF5F9,#FFFFFF_48%,#DCF0F8)]">
              <span className="text-[10px] font-black uppercase tracking-[0.32em] text-accent-dark">EcoElement</span>
            </div>
          )}
          {article.videoUrl && !embedUrl && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/15 text-white">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink/85 shadow-lg">
                <PlayCircle size={28} />
              </span>
            </div>
          )}
          <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-ink">
            {article.subcategory || 'Материал'}
          </div>
        </div>

        <div className="flex flex-col justify-between p-6">
          <div>
            <div className="mb-4 flex items-center gap-2 text-[12px] text-muted">
              <CalendarDays size={15} />
              <span>{formatDate(article.publishedAt ?? article.createdAt)}</span>
            </div>
            <h2 className={`${featured ? 'text-2xl md:text-3xl' : 'text-xl'} font-display font-semibold leading-tight text-ink`}>
              {article.title}
            </h2>
            <p className="mt-4 line-clamp-3 text-[14px] leading-relaxed text-muted">{article.excerpt}</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to={`/blog/${article.slug}`} className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-white no-underline hover:bg-coral">
              Открыть
              <ArrowUpRight size={15} />
            </Link>
            {article.sourceUrl && (
              <a href={article.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs font-semibold text-muted no-underline hover:text-ink">
                Источник
                <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function DoctorsPage() {
  const [state, setState] = useState<{ articles: BlogArticle[]; loading: boolean; error: boolean }>({
    articles: [],
    loading: true,
    error: false,
  });

  useEffect(() => {
    let cancelled = false;
    api.blog.getArticles({ category: BlogArticleCategory.Doctors, pageSize: 12 })
      .then((response) => {
        if (!cancelled) setState({ articles: response.articles, loading: false, error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ articles: [], loading: false, error: true });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const [featured, ...rest] = state.articles;

  return (
    <main className="min-h-screen bg-bg">
      <section className="border-b border-line bg-white pt-28 md:pt-36">
        <div className="mx-auto max-w-7xl px-6 pb-12 sm:px-8 lg:px-12">
          <nav className="mb-8 text-[12px]">
            <Link to="/" className="text-muted hover:text-ink">Главная</Link>
            <span className="mx-3 text-line-strongest">/</span>
            <span className="text-ink">Для врачей</span>
          </nav>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-4 text-[11px] font-black uppercase tracking-[0.32em] text-accent-dark">Профессиональные материалы</p>
              <h1 className="font-display text-5xl font-semibold leading-none text-ink md:text-7xl">Для врачей</h1>
            </div>
            <p className="max-w-xl text-[16px] leading-relaxed text-muted">
              Клинические материалы, экспертные видео и записи выступлений, которые можно использовать как основу для профессиональных публикаций EcoElement.
            </p>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-14">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          {state.loading && <div className="py-24 text-center text-[14px] text-muted">Загрузка...</div>}
          {!state.loading && state.error && (
            <div className="rounded-2xl border border-line bg-white p-12 text-center text-muted">
              Не удалось загрузить материалы
            </div>
          )}
          {!state.loading && !state.error && state.articles.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-12 text-center text-muted">
              Материалы для врачей пока не добавлены
            </div>
          )}
          {!state.loading && !state.error && state.articles.length > 0 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <DoctorResourceCard article={featured} featured />
              {rest.map((article) => (
                <DoctorResourceCard key={article.id} article={article} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
