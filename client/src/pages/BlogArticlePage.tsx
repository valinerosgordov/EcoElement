import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ExternalLink, PlayCircle } from 'lucide-react';
import { BlogArticleCategory } from '../types';
import type { BlogArticleDetail } from '../types';
import { api } from '../services/api';

const categoryLabels = {
  [BlogArticleCategory.Experts]: 'Эксперты',
  [BlogArticleCategory.UsefulMaterials]: 'Полезные материалы',
  [BlogArticleCategory.Doctors]: 'Для врачей',
};

function formatDate(value: string | null) {
  if (!value) return 'Без даты';
  return new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function DetailCover({ src, title }: { src: string; title: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,#EBF5F9,#FFFFFF_48%,#DCF0F8)]">
        <span className="text-[10px] font-black uppercase tracking-[0.32em] text-accent-dark">EcoElement</span>
      </div>
    );
  }

  return <img src={src} alt={title} onError={() => setFailed(true)} className="h-full w-full object-cover" />;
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

export function BlogArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [articleState, setArticleState] = useState<{
    slug: string | null;
    article: BlogArticleDetail | null;
    error: boolean;
  }>({ slug: null, article: null, error: false });

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    api.blog.getBySlug(slug)
      .then((article) => {
        if (!cancelled) setArticleState({ slug, article, error: false });
      })
      .catch(() => {
        if (!cancelled) setArticleState({ slug, article: null, error: true });
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const loading = Boolean(slug) && articleState.slug !== slug;
  const article = articleState.article;

  if (loading) {
    return (
      <main className="min-h-screen bg-bg pt-36">
        <div className="mx-auto max-w-4xl px-6 text-center text-muted">Загрузка...</div>
      </main>
    );
  }

  if (articleState.error || !article) {
    return (
      <main className="min-h-screen bg-bg pt-36">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h1 className="mb-6 font-display text-3xl font-semibold text-ink">Статья не найдена</h1>
          <Link to="/blog" className="inline-flex items-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-sm text-ink">
            <ArrowLeft size={16} />
            Вернуться в блог
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-bg">
      <article>
        <header className="border-b border-line bg-white pt-28 md:pt-36">
          <div className="mx-auto max-w-5xl px-6 pb-12 sm:px-8 lg:px-12">
            <nav className="mb-8 text-[12px]">
              <Link to="/" className="text-muted hover:text-ink">Главная</Link>
              <span className="mx-3 text-line-strongest">/</span>
              <Link to="/blog" className="text-muted hover:text-ink">Блог</Link>
              <span className="mx-3 text-line-strongest">/</span>
              <span className="text-ink">{article.title}</span>
            </nav>

            <div className="mb-6 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-ink px-4 py-2 text-[11px] font-black uppercase tracking-[0.16em] text-white">
                {article.subcategory || categoryLabels[article.category]}
              </span>
              <span className="inline-flex items-center gap-2 text-[13px] text-muted">
                <CalendarDays size={16} />
                {formatDate(article.publishedAt ?? article.createdAt)}
              </span>
            </div>

            <h1 className="font-display text-4xl font-semibold leading-[1.05] text-ink md:text-6xl">
              {article.title}
            </h1>
            <p className="mt-6 max-w-3xl text-[17px] leading-relaxed text-muted">
              {article.excerpt}
            </p>
          </div>
        </header>

        {article.coverImageUrl && (
          <div className="mx-auto max-w-6xl px-6 pt-10 sm:px-8 lg:px-12">
            <div className="aspect-[16/8] overflow-hidden rounded-2xl border border-line bg-white">
              <DetailCover src={article.coverImageUrl} title={article.title} />
            </div>
          </div>
        )}

        {article.videoUrl && (
          <div className="mx-auto max-w-6xl px-6 pt-10 sm:px-8 lg:px-12">
            {getVideoEmbedUrl(article.videoUrl) ? (
              <div className="aspect-video overflow-hidden rounded-2xl border border-line bg-ink">
                <iframe
                  src={getVideoEmbedUrl(article.videoUrl) ?? undefined}
                  title={article.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <a
                href={article.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 text-ink no-underline hover:text-coral"
              >
                <span className="inline-flex items-center gap-3 font-semibold">
                  <PlayCircle size={22} />
                  Смотреть видео в источнике
                </span>
                <ExternalLink size={16} />
              </a>
            )}
          </div>
        )}

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:px-12">
          <div
            className="article-content rounded-2xl border border-line bg-white p-6 md:p-10"
            dangerouslySetInnerHTML={{ __html: article.contentHtml || '<p>Материал скоро будет дополнен.</p>' }}
          />

          <aside className="lg:pt-2">
            <div className="sticky top-28 space-y-6">
              <Link to="/blog" className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink hover:text-coral">
                <ArrowLeft size={16} />
                Все материалы
              </Link>

              <div className="rounded-2xl border border-line bg-white p-5">
                <div className="mb-3 text-[10px] font-black uppercase tracking-[0.24em] text-subtle">Темы</div>
                <div className="flex flex-wrap gap-2">
                  {article.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-bg px-3 py-1 text-[12px] font-medium text-muted">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {article.sourceUrl && (
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white p-5 text-[13px] font-semibold text-ink hover:text-coral"
                >
                  <span>{article.sourceName || 'Источник'}</span>
                  <ExternalLink size={16} />
                </a>
              )}
            </div>
          </aside>
        </div>
      </article>
    </main>
  );
}
