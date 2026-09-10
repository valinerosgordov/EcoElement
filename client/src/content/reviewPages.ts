import type { Review } from '../types';

const PAGE_SIZE = 8;

/** Keep every photo review on page one; paginate the remaining reviews normally. */
export function buildReviewPages(reviews: readonly Review[]): Review[][] {
  const sorted = [...reviews].sort((left, right) =>
    (right.imageUrls?.length ?? 0) - (left.imageUrls?.length ?? 0)
    || Date.parse(right.createdAt) - Date.parse(left.createdAt)
    || right.id - left.id,
  );
  const photoCount = sorted.filter((review) => (review.imageUrls?.length ?? 0) > 0).length;
  const firstPageSize = Math.max(PAGE_SIZE, photoCount);
  const pages = [sorted.slice(0, firstPageSize)];

  for (let offset = firstPageSize; offset < sorted.length; offset += PAGE_SIZE) {
    pages.push(sorted.slice(offset, offset + PAGE_SIZE));
  }

  return pages;
}
