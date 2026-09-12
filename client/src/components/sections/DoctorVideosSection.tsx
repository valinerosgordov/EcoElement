import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import type { BlogArticle } from '../../types';

function DoctorVideo({ title, url }: { title: string; url: string }) {
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
      <div className="aspect-video bg-ink">
        {failed ? (
          <div role="status" className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-sm text-white">
            <p>Не удалось загрузить видео.</p>
            <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              Открыть видео в отдельной вкладке
            </a>
          </div>
        ) : started ? (
          <video
            src={url}
            aria-label={title}
            controls
            autoPlay
            playsInline
            preload="none"
            onError={() => setFailed(true)}
            className="h-full w-full object-contain"
          >
            Ваш браузер не поддерживает воспроизведение видео.
          </video>
        ) : (
          <button
            type="button"
            onClick={() => setStarted(true)}
            aria-label={`Смотреть: ${title}`}
            className="group flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#3F4F6A] to-ink text-white transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
          >
            <PlayCircle size={48} strokeWidth={1.25} aria-hidden="true" className="transition-transform group-hover:scale-110" />
            <span className="text-sm">Смотреть видео</span>
          </button>
        )}
      </div>
      <figcaption className="px-4 py-3 font-display text-lg font-semibold text-ink">
        {title}
      </figcaption>
    </figure>
  );
}

export function DoctorVideosSection({ videos }: { videos: BlogArticle[] }) {
  if (videos.length === 0) return null;
  return (
    <section aria-labelledby="doctor-videos-title" className="pb-14 md:pb-20">
      <div className="shell">
        <h2 id="doctor-videos-title" className="font-display text-[26px] font-semibold text-ink md:text-[32px]">
          Видео для врачей
        </h2>
        <div className="mt-8 grid max-w-[1200px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => <DoctorVideo key={video.id} title={video.title} url={video.videoUrl!} />)}
        </div>
      </div>
    </section>
  );
}
