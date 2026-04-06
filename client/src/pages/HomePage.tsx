import { HeroSection } from '../components/sections/HeroSection';
import { TrustMarquee } from '../components/sections/TrustMarquee';
import { WhatIsSection } from '../components/sections/WhatIsSection';
import { ProductsSection } from '../components/sections/ProductsSection';
import { BenefitsSection } from '../components/sections/BenefitsSection';
import { TechnologySection } from '../components/sections/TechnologySection';
import { ConsultationSection } from '../components/sections/ConsultationSection';
import { TestimonialsSection } from '../components/sections/TestimonialsSection';
import { CertificatesSection } from '../components/sections/CertificatesSection';
import { ContactSection } from '../components/sections/ContactSection';

export function HomePage() {
  return (
    <>
      <HeroSection />
      <TrustMarquee />
      <WhatIsSection />
      <ProductsSection />
      <BenefitsSection />
      <TechnologySection />
      <ConsultationSection />
      <TestimonialsSection />
      <CertificatesSection />
      <ContactSection />
    </>
  );
}
