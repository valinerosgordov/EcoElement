import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildReviewPages } from '../src/content/reviewPages.ts';
import type { Review } from '../src/types/index.ts';

function review(id: number, overrides: Partial<Review> = {}): Review {
  return {
    id,
    authorName: `Автор ${id}`,
    text: 'Отзыв',
    rating: 0,
    productId: null,
    createdAt: '2026-09-10T00:00:00Z',
    ...overrides,
  };
}

test('all ten older photo reviews appear on page one without losing other reviews', () => {
  const textReviews = Array.from({ length: 17 }, (_, i) => review(i + 1));
  const photoReviews = Array.from({ length: 10 }, (_, i) => review(i + 18, {
    imageUrls: [`/reviews/photos/${i}.jpg`],
    createdAt: '2019-06-01T00:00:00Z',
  }));
  const input = [...textReviews, ...photoReviews];
  const originalIds = input.map((item) => item.id);
  const pages = buildReviewPages(input);

  assert.deepEqual(pages.map((page) => page.length), [10, 8, 8, 1]);
  assert.ok(pages[0].every((item) => item.imageUrls?.length === 1));
  assert.ok(pages.slice(1).flat().every((item) => !item.imageUrls?.length));
  assert.deepEqual(pages.flat().map((item) => item.id).sort((a, b) => a - b), originalIds);
  assert.deepEqual(input.map((item) => item.id), originalIds);
});

test('more photos take priority, then date and id break ties consistently', () => {
  const pages = buildReviewPages([
    review(1),
    review(2, { imageUrls: ['/a.jpg'], createdAt: '2020-01-01T00:00:00Z' }),
    review(3, { imageUrls: ['/b.jpg', '/c.jpg'], createdAt: '2019-01-01T00:00:00Z' }),
    review(4, { imageUrls: ['/d.jpg'], createdAt: '2021-01-01T00:00:00Z' }),
    review(5, { imageUrls: ['/e.jpg'], createdAt: '2021-01-01T00:00:00Z' }),
  ]);

  assert.deepEqual(pages[0].map((item) => item.id), [3, 5, 4, 2, 1]);
});

test('fewer than eight photo reviews leave room for newer text and video reviews', () => {
  const input = Array.from({ length: 9 }, (_, i) => review(i + 1));
  input.push(review(10, { imageUrls: ['/photo.jpg'], createdAt: '2019-01-01T00:00:00Z' }));
  input.push(review(11, { videoUrl: '/reviews/video.mp4' }));
  const pages = buildReviewPages(input);

  assert.deepEqual(pages.map((page) => page.length), [8, 3]);
  assert.deepEqual(pages[0].slice(0, 2).map((item) => item.id), [10, 11]);
  assert.equal(new Set(pages.flat().map((item) => item.id)).size, 11);
});

test('null, missing and empty photos retain ordinary pagination without an extra page', () => {
  const pages = buildReviewPages(Array.from({ length: 16 }, (_, i) => review(i + 1, {
    imageUrls: i % 3 === 0 ? null : i % 3 === 1 ? undefined : [],
  })));

  assert.deepEqual(pages.map((page) => page.length), [8, 8]);
  assert.deepEqual(pages.flat().map((item) => item.id), Array.from({ length: 16 }, (_, i) => 16 - i));
});

test('an empty review list still has one empty page', () => {
  assert.deepEqual(buildReviewPages([]), [[]]);
});
