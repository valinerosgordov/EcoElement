import { HeroSection }          from '../components/sections/HeroSection';
import { TrustMarquee }         from '../components/sections/TrustMarquee';
import { WhatIsSection }        from '../components/sections/WhatIsSection';
import { ProductsSection }      from '../components/sections/ProductsSection';
import { StatsSection }         from '../components/sections/StatsSection';
import { BenefitsSection }      from '../components/sections/BenefitsSection';
import { AudienceSection }      from '../components/sections/AudienceSection';
import { TechnologySection }    from '../components/sections/TechnologySection';
import { DarkCtaSection }       from '../components/sections/DarkCtaSection';
import { ConsultationSection }  from '../components/sections/ConsultationSection';
import { TestimonialsSection }  from '../components/sections/TestimonialsSection';
import { CertificatesSection }  from '../components/sections/CertificatesSection';
import { CompanyTimelineSection } from '../components/sections/CompanyTimelineSection';
import { ContactSection }       from '../components/sections/ContactSection';

export function HomePage() {
  return (
    <>
      <HeroSection />
      <TrustMarquee />
      <WhatIsSection />
      <ProductsSection />
      <StatsSection />
      <CompanyTimelineSection />
      <BenefitsSection />
      <AudienceSection />
      <TechnologySection />
      <DarkCtaSection />
      <ConsultationSection />
      <TestimonialsSection />
      <CertificatesSection />
      <ContactSection />
    </>
  );
}
