import { HeroSection } from '../components/sections/HeroSection';
import { TrustMarquee } from '../components/sections/TrustMarquee';
import { AboutSection } from '../components/sections/AboutSection';
import { ProductsSection } from '../components/sections/ProductsSection';
import { TechnologySection } from '../components/sections/TechnologySection';
import { AudienceSection } from '../components/sections/AudienceSection';
import { TestimonialsSection } from '../components/sections/TestimonialsSection';
import { ContactSection } from '../components/sections/ContactSection';

export function HomePage() {
  return (
    <>
      <HeroSection />
      <TrustMarquee />
      <AboutSection />
      <ProductsSection />
      <TechnologySection />
      <AudienceSection />
      <TestimonialsSection />
      <ContactSection />
    </>
  );
}
