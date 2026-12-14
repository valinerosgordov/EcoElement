import { HeroSection }            from '../components/sections/HeroSection';
import { WhatIsSection }          from '../components/sections/WhatIsSection';
import { ProductsSection }        from '../components/sections/ProductsSection';
import { CompanyTimelineSection } from '../components/sections/CompanyTimelineSection';
import { BenefitsSection }        from '../components/sections/BenefitsSection';
import { AudienceSection }        from '../components/sections/AudienceSection';
import { TechnologySection }      from '../components/sections/TechnologySection';
import { ConsultationSection }    from '../components/sections/ConsultationSection';
import { TestimonialsSection }    from '../components/sections/TestimonialsSection';
import { ContactSection }         from '../components/sections/ContactSection';
import { PromoBannerSection }     from '../components/sections/PromoBannerSection';

/** Порядок секций — как на макете «Главная страница». */
export function HomePage() {
  return (
    <>
      <HeroSection />
      <PromoBannerSection />
      <WhatIsSection />
      <ProductsSection />
      <CompanyTimelineSection />
      <BenefitsSection />
      <AudienceSection />
      <TechnologySection />
      <ConsultationSection />
      <TestimonialsSection />
      <ContactSection />
    </>
  );
}
