import { Star } from 'lucide-react';
import type { Review } from '../../types';

export function StarRating({
  rating,
  interactive,
  onChange,
  size = 'sm',
}: {
  rating: number;
  interactive?: boolean;
  onChange?: (r: number) => void;
  size?: 'sm' | 'lg';
}) {
  const px = size === 'lg' ? 24 : 14;
  return (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => interactive && onChange?.(star)}
          className={interactive ? 'cursor-pointer' : 'cursor-default'}
          disabled={!interactive}
          aria-label={`Оценка ${star}`}
        >
          <Star
            size={px}
            strokeWidth={1.5}
            className={`transition-colors ${star <= rating ? 'text-primary' : 'text-line-strongest'}`}
            fill={star <= rating ? 'currentColor' : 'none'}
          />
        </button>
      ))}
    </div>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  // Reviews carried over from the previous site were collected without a star
  // rating (stored as 0) — show no stars rather than an invented score.
  const hasRating = review.rating >= 1;

  return (
    <article className="rounded-xl border border-[#D7E3F2] p-6">
      {hasRating && <StarRating rating={review.rating} />}
      <h3 className={`font-display text-[24px] font-semibold leading-tight text-ink ${hasRating ? 'mt-3 md:mt-6' : ''}`}>
        {review.authorName}
      </h3>
      <p className="mt-2 text-[18px] text-[#3F4F6A]/50 tabular-nums md:mt-3">
        {new Date(review.createdAt).toLocaleDateString('ru-RU')}
      </p>
      {review.videoUrl && (
        <video
          controls
          playsInline
          preload="metadata"
          aria-label={`Видеоотзыв: ${review.authorName}`}
          className="mx-auto mt-3 h-[260px] w-full max-w-[480px] rounded-xl bg-ink object-contain md:mt-6 md:h-[300px]"
          src={review.videoUrl}
        >
          Ваш браузер не поддерживает воспроизведение видео.
        </video>
      )}
      {review.imageUrls?.map((src) => (
        <a
          key={src}
          href={src}
          target="_blank"
          rel="noreferrer"
          aria-label={`Открыть фото: ${review.authorName}`}
          className="mt-3 block rounded-xl focus-visible:outline-2 focus-visible:outline-primary md:mt-6"
        >
          <img
            src={src}
            alt={`${review.authorName} — результат применения`}
            loading="lazy"
            className="max-h-[420px] w-full cursor-zoom-in rounded-xl bg-[#F3F7FB] object-contain"
          />
        </a>
      ))}
      {review.text && (
        <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#3F4F6A] md:mt-6 md:text-[18px]">
          {review.text}
        </p>
      )}
    </article>
  );
}


