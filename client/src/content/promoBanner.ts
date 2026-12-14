export const PROMO_BANNER_TEXT_KEY = 'home.promoBanner';

export interface PromoBannerContent {
  desktopImageUrl: string;
  mobileImageUrl: string;
  title: string;
  description: string;
  buttonText: string;
  href: string;
  isActive: boolean;
  startsAt: string;
  endsAt: string;
}
