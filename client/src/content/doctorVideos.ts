// All seven videos from https://eco-element10.ru/dlya-vrachej/, in source order.
// The source provides no captions. Keep neutral labels instead of inventing titles.
// Originals are stored in persistent media storage, outside the application release.
// The player requests them only after the visitor presses Play.
const MEDIA_BASE = '/media/doctors/';

export const doctorVideos = [
  'ginekolog.mp4',
  'vid-05.03.2025.mp4',
  'sahar-diabet2025.mp4',
  'true-false-onko.mp4',
  'gastro-hizotan.mp4',
  'anti-age.mp4',
  'orvi2024.mp4',
].map((file, index) => ({
  id: file,
  title: `Видеолекция ${index + 1}`,
  url: `${MEDIA_BASE}${file}`,
}));
