import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, ExternalLink, PlayCircle } from 'lucide-react';
import { BlogArticleCategory } from '../types';
import type { BlogArticle, BlogArticleDetail } from '../types';
import { api } from '../services/api';
import { BlogCard, BlogTagPill } from '../components/blog/BlogCard';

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
      <div className="flex h-full w-full items-center justify-center bg-white">
        <span className="text-[10px] font-black uppercase tracking-[0.32em] text-subtle">EcoElement</span>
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

function titleDisplayClass(title: string) {
  // Imported clinical titles run past 150 characters while the Figma frame was
  // drawn for a short one — step the display size down so a long title stays in
  // its column instead of swallowing the viewport.
  const length = title.trim().length;
  if (length <= 45) return 'text-[32px] leading-[1.0] md:text-[52px] xl:text-[72px]';
  if (length <= 90) return 'text-[26px] leading-[1.08] md:text-[38px] xl:text-[48px]';
  return 'text-[23px] leading-[1.15] md:text-[30px] xl:text-[36px]';
}

export function BlogArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [articleState, setArticleState] = useState<{
    slug: string | null;
    article: BlogArticleDetail | null;
    error: boolean;
  }>({ slug: null, article: null, error: false });
  const [related, setRelated] = useState<BlogArticle[]>([]);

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

  const article = articleState.article;

  useEffect(() => {
    if (!article) return;
    let cancelled = false;
    api.blog.getArticles({ category: article.category, pageSize: 5 })
      .then((response) => {
        if (!cancelled) setRelated(response.articles.filter((a) => a.slug !== article.slug).slice(0, 4));
      })
      .catch(() => {
        if (!cancelled) setRelated([]);
      });

    return () => {
      cancelled = true;
    };
  }, [article]);

  const loading = Boolean(slug) && articleState.slug !== slug;

  if (loading) {
    return (
      <main className="min-h-screen bg-surface-soft pt-10">
        <div className="mx-auto max-w-4xl px-6 text-center text-muted">Загрузка…</div>
      </main>
    );
  }

  if (articleState.error || !article) {
    return (
      <main className="min-h-screen bg-surface-soft pt-10">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h1 className="mb-6 font-display text-3xl font-semibold text-ink">Статья не найдена</h1>
          <Link to="/blog" className="btn-m btn-m-primary">
            <ArrowLeft size={16} />
            Вернуться в блог
          </Link>
        </div>
      </main>
    );
  }

  const embedUrl = getVideoEmbedUrl(article.videoUrl);

  return (
    <main className="min-h-screen bg-surface-soft">
      <article className="pt-8 lg:pt-12">
        <div className="shell">
          <nav className="t-body text-muted">
            <Link to="/" className="no-underline text-muted hover:text-primary">Главная</Link>
            <span className="mx-2 text-muted">/</span>
            <Link to="/blog" className="text-[#3F4F6A] no-underline hover:text-accent">Блог</Link>
            <span className="mx-2 text-[#3F4F6A]">/</span>
            <span className="inline-block max-w-full truncate align-bottom text-subtle md:max-w-[52ch]">
              {article.title}
            </span>
          </nav>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-4">
                <BlogTagPill tag={article.subcategory || categoryLabels[article.category]} />
                <span className="flex items-center gap-3 text-[15px] text-[#3F4F6A] md:text-[17px]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white">
                    <CalendarDays size={15} />
                  </span>
                  {formatDate(article.publishedAt ?? article.createdAt)}
                </span>
              </div>

              <h1 className={`mt-6 font-display font-semibold text-balance break-words text-ink md:mt-8 ${titleDisplayClass(article.title)}`}>
                {article.title}
              </h1>

              {article.coverImageUrl && (
                <div className="mt-8 aspect-square overflow-hidden rounded-[12px] bg-white lg:hidden">
                  <DetailCover src={article.coverImageUrl} title={article.title} />
                </div>
              )}

              <div
                className="article-content article-content-v2 mt-8 md:mt-10"
                dangerouslySetInnerHTML={{ __html: article.contentHtml || '<p>Материал скоро будет дополнен.</p>' }}
              />

              {embedUrl && (
                <div className="mt-10 aspect-video overflow-hidden rounded-[24px] bg-ink">
                  <iframe
                    src={embedUrl}
                    title={article.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              )}

              {!embedUrl && article.videoUrl && (
                <a
                  href={article.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-10 flex items-center justify-between gap-4 rounded-[24px] bg-white p-5 text-ink no-underline hover:text-primary"
                >
                  <span className="inline-flex items-center gap-3 font-semibold">
                    <PlayCircle size={22} />
                    Смотреть видео в источнике
                  </span>
                  <ExternalLink size={16} />
                </a>
              )}

              {article.tags.length > 0 && (
                <div className="mt-10">
                  <h2 className="font-display text-[24px] font-semibold text-[#3F4F6A] md:text-[32px]">Темы:</h2>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {article.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-primary/80 px-4 py-2 text-[14px] leading-none text-white md:text-[16px]">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {article.sourceUrl && (
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-8 inline-flex items-center gap-2 text-[14px] font-medium text-[#3F4F6A] no-underline hover:text-primary"
                >
                  Источник: {article.sourceName || article.sourceUrl}
                  <ExternalLink size={14} />
                </a>
              )}
            </div>

            {article.coverImageUrl && (
              <div className="hidden lg:block">
                <div className="sticky top-28 aspect-square overflow-hidden rounded-[24px] bg-white">
                  <DetailCover src={article.coverImageUrl} title={article.title} />
                </div>
              </div>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-16 pb-16 md:mt-24 md:pb-24">
            <div className="shell">
              <span className="chip chip-ink">
                {categoryLabels[article.category]}
              </span>
              <h2 className="mt-3 font-display text-[28px] font-semibold leading-none text-ink md:text-[48px] xl:text-[72px]">
                Читайте так же
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-6 md:mt-10 lg:grid-cols-2">
                {related.map((item) => (
                  <BlogCard key={item.id} article={item} />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </main>
  );
}
