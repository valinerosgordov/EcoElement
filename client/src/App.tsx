import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useEffect, lazy, Suspense } from 'react';
import { ReactLenis } from 'lenis/react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { MobileMenu } from './components/layout/MobileMenu';
import { CartSidebar } from './components/layout/CartSidebar';
import { ScrollProgress } from './components/shared/ScrollProgress';
import { PageTransition } from './components/shared/PageTransition';
import { RouteErrorBoundary } from './components/shared/RouteErrorBoundary';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { BlogPage } from './pages/BlogPage';
import { BlogArticlePage } from './pages/BlogArticlePage';
import { DoctorsPage } from './pages/DoctorsPage';
import { TechnologyPage } from './pages/TechnologyPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { ContactsPage } from './pages/ContactsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { PaymentReturnPage } from './pages/PaymentReturnPage';
import { CartPage } from './pages/CartPage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Heavy / rarely-first-hit routes are code-split so the homepage bundle stays small
// (the Admin panel + checkout + cabinet no longer ship in the initial chunk).
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then(m => ({ default: m.CheckoutPage })));
const CabinetPage = lazy(() => import('./pages/CabinetPage').then(m => ({ default: m.CabinetPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));
import { useAuthStore } from './store/useAuthStore';
import { useTextsStore } from './store/useTextsStore';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const location = useLocation();
  const loadUser = useAuthStore((s) => s.loadUser);
  const loadTexts = useTextsStore((s) => s.load);

  useEffect(() => { loadUser(); loadTexts(); }, [loadUser, loadTexts]);

  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <MotionConfig reducedMotion="never">
      <ReactLenis root options={{ lerp: 0.08, duration: 1.4 }}>
        <ScrollToTop />
        <ScrollProgress />
        <Header />
        <MobileMenu />
        <CartSidebar />
        <AnimatePresence mode="wait">
          <PageTransition key={location.pathname}>
            <RouteErrorBoundary key={location.pathname}>
            <Suspense fallback={<div className="min-h-screen" />}>
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogArticlePage />} />
              <Route path="/doctors" element={<DoctorsPage />} />
              <Route path="/technology" element={<TechnologyPage />} />
              <Route path="/reviews" element={<ReviewsPage />} />
              <Route path="/delivery" element={<DeliveryPage />} />
              <Route path="/certificates" element={<CertificatesPage />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/cabinet" element={<CabinetPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-success" element={<OrderSuccessPage />} />
              <Route path="/payment/result" element={<PaymentReturnPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/legal/:doc" element={<LegalPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </Suspense>
            </RouteErrorBoundary>
            {!isAdmin && <Footer />}
          </PageTransition>
        </AnimatePresence>
      </ReactLenis>
    </MotionConfig>
  );
}
