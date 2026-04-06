import { HeroSection } from '../components/sections/HeroSection';
import { TrustMarquee } from '../components/sections/TrustMarquee';
import { AboutSection } from '../components/sections/AboutSection';
import { ProductsSection } from '../components/sections/ProductsSection';
import { TechnologySection } from '../components/sections/TechnologySection';
import { TestimonialsSection } from '../components/sections/TestimonialsSection';
import { ContactSection } from '../components/sections/ContactSection';

export function HomePage() {
  return (
    <>
      <HeroSection />
      <TrustMarquee />
      <ProductsSection />
      <AboutSection />
      <TechnologySection />
      <TestimonialsSection />
      <ContactSection />
    </>
  );
}
