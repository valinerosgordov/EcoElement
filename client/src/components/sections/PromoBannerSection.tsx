import { Link } from 'react-router-dom';
import { useText } from '../../store/useTextsStore';
import { PROMO_BANNER_TEXT_KEY, type PromoBannerContent } from '../../content/promoBanner';

function readBanner(value: string): PromoBannerContent | null {
  try {
    const banner = JSON.parse(value) as PromoBannerContent;
    if (!banner.isActive || !banner.desktopImageUrl || !banner.mobileImageUrl) return null;

    const todayDate = new Date();
    const today = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
    if (banner.startsAt && today < banner.startsAt || banner.endsAt && today > banner.endsAt) return null;
    if (banner.href && !(banner.href.startsWith('/') && !banner.href.startsWith('//')) && !banner.href.startsWith('https://')) return null;
    return banner;
  } catch {
    return null;
  }
}

export function PromoBannerSection() {
  const text = useText();
  const banner = readBanner(text(PROMO_BANNER_TEXT_KEY));
  if (!banner) return null;

  const hasOverlayText = Boolean(banner.title?.trim() || banner.description?.trim());
  const imageAndContent = (
    <>
      <picture className="absolute inset-0">
        <source media="(max-width: 767px)" srcSet={banner.mobileImageUrl} />
        <img src={banner.desktopImageUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </picture>
      {hasOverlayText && <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/5 sm:bg-gradient-to-r sm:from-black/65 sm:via-black/30 sm:to-transparent" />}
      {hasOverlayText && (
        <div className="relative z-10 flex min-h-[500px] flex-col items-start justify-center p-6 text-white sm:min-h-[440px] sm:p-10 lg:min-h-[clamp(460px,31.25vw,620px)] lg:p-16">
          <span className="rounded-full border border-white/60 bg-white/10 px-4 py-1.5 text-sm backdrop-blur-sm">Акция</span>
          {banner.title?.trim() && <h2 className="mt-5 max-w-[760px] text-balance font-display text-[clamp(32px,5vw,68px)] font-semibold leading-[1.05]">{banner.title}</h2>}
          {banner.description?.trim() && <p className="mt-4 max-w-[600px] text-[16px] leading-relaxed text-white/90 sm:text-[19px]">{banner.description}</p>}
        </div>
      )}
      {!hasOverlayText && <div aria-hidden="true" className="min-h-[500px] sm:min-h-[440px] lg:min-h-[clamp(460px,31.25vw,620px)]" />}
    </>
  );

  const linkedBanner = banner.href
    ? banner.href.startsWith('/')
      ? <Link to={banner.href} aria-label="Открыть акцию" className="relative block text-inherit no-underline">{imageAndContent}</Link>
      : <a href={banner.href} target="_blank" rel="noreferrer" aria-label="Открыть акцию" className="relative block text-inherit no-underline">{imageAndContent}</a>
    : imageAndContent;

  return (
    <section className="shell mt-3 lg:mt-6" aria-label="Акция">
      <div className="block-card isolate bg-ink">
        {linkedBanner}
      </div>
    </section>
  );
}
