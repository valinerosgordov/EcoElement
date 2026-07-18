import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import { ReactLenis } from 'lenis/react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { MobileMenu } from './components/layout/MobileMenu';
import { CartSidebar } from './components/layout/CartSidebar';
import { ScrollProgress } from './components/shared/ScrollProgress';
import { PageTransition } from './components/shared/PageTransition';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { BlogPage } from './pages/BlogPage';
import { BlogArticlePage } from './pages/BlogArticlePage';
import { DoctorsPage } from './pages/DoctorsPage';
import { TechnologyPage } from './pages/TechnologyPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CabinetPage } from './pages/CabinetPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ControlBar } from './components/layout/ControlBar';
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
  const hideControlBar = ['/admin', '/checkout', '/cabinet', '/order-success', '/login', '/register'].some(p => location.pathname.startsWith(p));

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
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/cabinet" element={<CabinetPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-success" element={<OrderSuccessPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/legal/:doc" element={<LegalPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            {!isAdmin && <Footer />}
          </PageTransition>
        </AnimatePresence>
        {!hideControlBar && <ControlBar />}
      </ReactLenis>
    </MotionConfig>
  );
}
