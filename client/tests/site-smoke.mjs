// Browser audit using an externally supplied Playwright installation.
// Writes are permitted only against localhost with --local-write.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ECO_PLAYWRIGHT_MODULE || 'playwright');
const base = process.argv[2] || 'http://127.0.0.1:5050';
const localWrite = process.argv.includes('--local-write');
if (localWrite && !['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Local writes only');
const output = path.resolve('.media/audit-20260912');
mkdirSync(output, { recursive: true });
const json = async url => { const r = await fetch(base + url); assert.equal(r.status, 200, url); return r.json(); };
const products = await json('/api/products');
const groups = await json('/api/reviews/groups');
const reviews = await json('/api/reviews');
const blog = await json('/api/blog/articles?pageSize=50');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const failures = [];
const results = [];
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  // Keep the broad read-only audit below the production API quota.
  // Queue at most 80 API reads per minute; navigation/static files are unrestricted.
  let nextApiRead = Date.now();
  await page.route('**/api/**', async route => {
    if (route.request().method() === 'GET') {
      const scheduled = Math.max(Date.now(), nextApiRead);
      nextApiRead = scheduled + 750;
      const delay = scheduled - Date.now();
      if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
    }
    await route.continue();
  });
  page.on('pageerror', e => failures.push({ type: 'javascript', route: page.url(), message: e.message }));
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) failures.push({ type: 'http', status: r.status(), url: r.url() }); });
  const routes = ['/', '/products', '/reviews', '/doctors', '/blog', '/technology', '/delivery', '/login', '/register', '/cart', '/legal/privacy', '/legal/consent', '/legal/offer',
    ...products.map(p => '/products/' + p.slug), ...blog.articles.map(a => '/blog/' + a.slug)];
  const selectedRoutes = process.argv.includes('--focused') ? routes.filter(r => ['/', '/products', '/reviews', '/doctors', '/products/sorbent-600', '/products/angirin'].includes(r)) : routes;
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of selectedRoutes) {
      console.log(`PAGE ${width} ${route}`);
      await page.goto(base + route, { waitUntil: 'networkidle' });
      await page.locator('h1').first().waitFor();
      const data = await page.evaluate(() => ({ title: document.querySelector('h1')?.textContent, overflow: document.documentElement.scrollWidth > innerWidth + 2,
        brokenImages: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.getAttribute('src')) }));
      if (data.overflow || data.brokenImages.length) failures.push({ type: 'layout', width, route, ...data });
      results.push({ width, route, title: data.title });
    }
    await page.goto(base + '/reviews');
    await page.getByRole('button', { name: /^Все отзывы/ }).waitFor();
    for (const group of groups) {
      await page.getByRole('button', { name: new RegExp('^' + group.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
      await page.waitForURL(url => url.searchParams.get('group') === group.key);
      const expected = reviews.filter(r => r.productGroupKeys?.includes(group.key));
      const names = await page.locator('main article h3').allTextContents();
      assert(names.every(name => expected.some(r => r.authorName === name)), `Wrong group: ${group.key}`);
      if (expected.length) assert(names.length > 0);
    }
    await page.goto(base + '/reviews?group=Enter', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(output, `reviews-${width}.png`), fullPage: false, animations: 'disabled' });
    await page.goto(base + '/doctors', { waitUntil: 'networkidle' });
    assert.equal(await page.getByRole('button', { name: /^Смотреть:/ }).count(), 7);
    await page.getByRole('button', { name: 'Исследования', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Исследования', exact: true }).getAttribute('aria-current'), 'true');
    assert.equal(await page.getByRole('link', { name: 'Скачать PDF', exact: true }).count(), 10);
    await page.screenshot({ path: path.join(output, `doctors-${width}.png`), fullPage: false, animations: 'disabled' });
  }
  if (localWrite) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(base + '/admin');
    await page.getByRole('textbox', { name: 'Email', exact: true }).fill('admin@ecoelement.ru');
    await page.getByLabel('Пароль', { exact: true }).fill('admin123');
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await page.getByRole('heading', { name: 'Админ-панель' }).waitFor();
    for (const tab of ['Дашборд', 'Заказы', 'Товары', 'Блог', 'Отзывы', 'Пользователи', 'Контент']) {
      await page.getByRole('button', { name: tab, exact: true }).click();
      await page.waitForLoadState('networkidle');
      assert.equal(await page.getByRole('alert').count(), 0, `Admin tab ${tab}`);
    }
    await page.getByRole('button', { name: 'Для врачей', exact: true }).click();
    await page.getByRole('button', { name: 'Редактировать', exact: true }).first().click();
    const originalTitle = await page.getByRole('textbox', { name: 'Название', exact: true }).inputValue();
    await page.getByRole('textbox', { name: 'Название', exact: true }).fill(originalTitle + ' — проверка');
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await page.getByText('Материал сохранён.', { exact: false }).waitFor();
    assert((await json('/api/blog/articles?category=2&pageSize=50')).articles.some(a => a.title === originalTitle + ' — проверка'));
    await page.getByRole('button', { name: 'Редактировать', exact: true }).first().click();
    await page.getByRole('textbox', { name: 'Название', exact: true }).fill(originalTitle);
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await page.getByText('Материал сохранён.', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Исследования', exact: true }).click();
    await page.getByRole('button', { name: 'Добавить исследование', exact: true }).click();
    await page.getByRole('textbox', { name: 'Название', exact: true }).fill('Проверка загрузки PDF');
    await page.getByLabel('Загрузить PDF или презентацию').setInputFiles(path.resolve('.media/research/prezentacziya-1807.pdf'));
    await page.waitForFunction(() => document.querySelector('a') && [...document.querySelectorAll('a')].some(a => a.textContent === 'Открыть документ'));
    await page.getByRole('checkbox', { name: 'Опубликовать на сайте' }).uncheck();
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await page.getByText('Материал сохранён.', { exact: false }).waitFor();
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Для врачей', exact: true }).click();
    await page.getByRole('button', { name: 'Исследования', exact: true }).click();
    await page.getByRole('heading', { name: 'Проверка загрузки PDF', exact: true }).waitFor();
    await page.screenshot({ path: path.join(output, 'admin-doctors.png'), fullPage: false });
    // Local order path: populate cart, open checkout, verify contact/address UI.
    await page.goto(base + '/products/sorbent-600', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'В корзину', exact: true }).first().click();
    await page.goto(base + '/checkout', { waitUntil: 'networkidle' });
    await page.getByPlaceholder('Введите город').waitFor();
  }
  writeFileSync(path.join(output, `browser-${new URL(base).hostname}.json`), JSON.stringify({ base, pages: results, failures }, null, 2));
  console.log(JSON.stringify({ pages: results.length, groups: groups.length, localAdminWrite: localWrite, failures }));
  assert.equal(failures.length, 0, 'Browser audit failures');
} finally { await browser.close(); }
