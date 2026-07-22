import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import type { BlogArticle } from '../../types';

function formatDate(value: string | null) {
  if (!value) return 'Без даты';
  return new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function CoverImage({ article }: { article: BlogArticle }) {
  if (!article.coverImageUrl) {
    return (
      <span className="text-[10px] font-black uppercase tracking-[0.32em] text-subtle">
        EcoElement
      </span>
    );
  }
  return (
    <img
      src={article.coverImageUrl}
      alt={article.title}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
    />
  );
}

export function BlogTagPill({ tag, dark = false }: { tag: string; dark?: boolean }) {
  return (
    <span
      className={`rounded-full px-3.5 py-1.5 text-[13px] leading-none md:text-[14px] ${
        dark ? 'bg-white/25 text-white backdrop-blur-sm' : 'bg-surface-tint/60 text-[#3F4F6A]'
      }`}
    >
      {tag}
    </span>
  );
}

export function BlogCard({ article }: { article: BlogArticle }) {
  const date = formatDate(article.publishedAt ?? article.createdAt);

  return (
    <Link
      to={`/blog/${article.slug}`}
      className="group block rounded-3xl bg-[linear-gradient(135deg,#78A6E0_0%,#7DB9E8_45%,#9C92E8_100%)] p-6 no-underline shadow-[0_18px_35px_-18px_rgba(46,60,86,0.45)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-20px_rgba(46,60,86,0.55)]"
    >
      <div className="flex flex-col gap-5 md:flex-row md:gap-6">
        {/* Cover · big square panel on desktop */}
        <div className="hidden aspect-square w-[220px] shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-white md:flex xl:w-[276px]">
          <CoverImage article={article} />
        </div>

        {/* Mobile top row: small cover + tags */}
        <div className="flex items-start justify-between gap-3 md:hidden">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
            <CoverImage article={article} />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {article.tags.slice(0, 2).map((tag) => (
              <BlogTagPill key={tag} tag={tag} dark />
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 text-[15px] text-white md:text-[17px]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/25">
                <CalendarDays size={16} />
              </span>
              {date}
            </div>
            <div className="hidden flex-wrap justify-end gap-2 md:flex">
              {article.tags.slice(0, 2).map((tag) => (
                <BlogTagPill key={tag} tag={tag} dark />
              ))}
            </div>
          </div>

          <h3 className="mt-5 font-display text-[20px] font-semibold leading-tight text-white md:mt-6 md:text-[28px] md:leading-[1.05] xl:text-[32px]">
            {article.title}
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed text-white/95 line-clamp-3 md:text-[17px]">
            {article.excerpt}
          </p>

          <span className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-coral px-6 text-[17px] text-white transition-colors group-hover:bg-coral-deep md:mt-auto md:w-auto md:self-start">
            Подробнее
          </span>
        </div>
      </div>
    </Link>
  );
}
