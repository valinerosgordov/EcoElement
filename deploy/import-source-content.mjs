// Regenerate the migration manifests from saved public source pages.
// Run from the repository root; no credentials or production writes.
import { readFileSync, writeFileSync } from 'node:fs';
const root = 'src/EcoElement.Infrastructure/Persistence/Data/';
const decode = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#8211;/g, '–').replace(/&#8212;/g, '—').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const reviews = readFileSync('.media/audit-20260912/reviews.html', 'utf8');
const groupsByUrl = new Map();
const sections = [...reviews.matchAll(/<div class="ionTabs__item" data-name="([^"]+)"/g)];
for (let i = 0; i < sections.length; i++) {
  const section = reviews.slice(sections[i].index, sections[i + 1]?.index ?? reviews.indexOf('ionTabs__preloader'));
  for (const match of section.matchAll(/href="([^"]*\/otzivi\/[^"#]+)"/g)) {
    const path = new URL(match[1], 'https://eco-element10.ru').pathname;
    groupsByUrl.set(path, [...new Set([...(groupsByUrl.get(path) ?? []), sections[i][1]])]);
  }
}
const imported = JSON.parse(readFileSync(root + 'imported-reviews.json', 'utf8'));
const associations = imported.filter(r => r.sourceUrl && groupsByUrl.has(new URL(r.sourceUrl).pathname)).map(r => ({
  authorName: r.authorName, createdAt: r.createdAt, sourceUrl: r.sourceUrl,
  productGroupKeys: groupsByUrl.get(new URL(r.sourceUrl).pathname),
}));
// Photo case studies name the product explicitly in the original questionnaire.
const photos = JSON.parse(readFileSync(root + 'imported-review-photos.json', 'utf8'));
for (const row of photos) {
  const key = row.productSlug === 'gel-balzam' ? 'Gel' : /энтеросорбент/i.test(row.text) ? 'Enter' : null;
  if (key) associations.push({ authorName: row.authorName, createdAt: row.createdAt, productGroupKeys: [key] });
}
writeFileSync(root + 'imported-review-groups.json', JSON.stringify(associations, null, 2) + '\n');
const doctors = readFileSync('.media/audit-20260912/doctors.html', 'utf8');
const researchHtml = doctors.slice(doctors.indexOf('Наши исследования'), doctors.indexOf('Наши патенты:'));
const files = [...researchHtml.matchAll(/<li>(.*?)<a href="([^"]+\.pdf)"[^>]*>.*?<\/a><\/li>/gs)].map(m => ({
  title: decode(m[1]), originalUrl: m[2], subcategory: 'Исследования',
}));
const patentHtml = doctors.slice(doctors.indexOf('Наши патенты:'));
files.push(...[...patentHtml.matchAll(/<a href="([^"]+\.pdf)"[^>]*>(.*?)<\/a>/gs)].map(m => ({title: decode(m[2]), originalUrl: m[1], subcategory: 'Патенты'})));
for (const file of files) {
  file.fileName = new URL(file.originalUrl).pathname.split('/').pop();
  file.slug = 'doctors-' + file.fileName.replace(/\.pdf$/, '').replaceAll('_', '-');
  file.sourceUrl = '/media/research/' + file.fileName;
}
const links = [...doctors.slice(doctors.indexOf('<div class="mn">'), doctors.indexOf('<video class="video"')).matchAll(/<a href="(https:\/\/www.lvrach.ru\/[^" ]+)"[^>]*>(.*?)<\/a>/gs)].map(m => ({url: m[1], title: decode(m[2]).replace(/^«|»$/g, '')}));
const names = ['ginekolog.mp4', 'vid-05.03.2025.mp4', 'sahar-diabet2025.mp4', 'true-false-onko.mp4', 'gastro-hizotan.mp4', 'anti-age.mp4', 'orvi2024.mp4'];
const linkOrder = [0, 1, 6, 5, 4, 3, 2];
// Titles checked against each video's opening slide on 2026-09-12.
const slideTitles = [
  'Низкомолекулярный хитозан в гинекологии. Новый подход в системной коррекции хронических воспалительных процессов.',
  'Низкомолекулярный хитозан — перспективы применения в пластической хирургии и травматологии. Патофизиологическое обоснование и экспериментальные данные.',
  'Сахарный диабет II типа и низкомолекулярный хитозан. Последние научные данные.',
  'Низкомолекулярный хитозан в профилактике и лечении онкозаболеваний. Миф или реальность?',
  'Низкомолекулярный хитозан в лечении и профилактике гастропатий',
  'Энтеросорбент на основе хитозана в комплексной «anti-age» терапии',
  'Энтеросорбент на основе хитозана и профилактика ОРВИ',
];
const videos = names.map((file, i) => ({title: slideTitles[i], slug: 'doctors-video-' + file.replace(/\.mp4$/, '').replaceAll('.', '-'), subcategory: 'Видео', videoUrl: '/media/doctors/' + file, sourceUrl: links[linkOrder[i]].url}));
if (files.length !== 10 || videos.length !== 7 || associations.length < 80) throw new Error('Unexpected source structure');
writeFileSync(root + 'imported-doctor-materials.json', JSON.stringify([...videos, ...files], null, 2) + '\n');
console.log(JSON.stringify({reviews: associations.length, groups: Object.fromEntries(sections.map(s => [s[1], associations.filter(r => r.productGroupKeys.includes(s[1])).length])), videos: videos.length, documents: files.length}));
