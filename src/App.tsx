import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider } from './context/AuthContext.tsx';
import { CartProvider, useCart } from './context/CartContext.tsx';
import { cafeApi } from './services/api.ts';
import type { CafeSettings, Category, Product, Review } from './types/cafe.ts';
import { Navbar, type AppView } from './components/layout/Navbar.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { MenuPage } from './pages/MenuPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { CartDrawer } from './components/cart/CartDrawer.tsx';
import { ProductCustomizeModal } from './components/menu/ProductCustomizeModal.tsx';

const FALLBACK_SETTINGS: CafeSettings = {
  id: 1,
  cafeName: 'Alder & Ember Coffee House',
  tagline: 'Your Daily Ritual, Perfectly Brewed.',
  logoUrl: '',
  address: '284 Crosby Street',
  city: 'New York',
  state: 'NY',
  zipCode: '10012',
  latitude: '40.724200',
  longitude: '-73.996300',
  phone: '(212) 555-0194',
  email: 'hello@alderandember.com',
  instagramUrl: 'https://instagram.com/alderandember',
  facebookUrl: 'https://facebook.com/alderandember',
  businessHours: [
    { day: 'Monday', open: '7:00 AM', close: '7:00 PM' },
    { day: 'Tuesday', open: '7:00 AM', close: '7:00 PM' },
    { day: 'Wednesday', open: '7:00 AM', close: '7:00 PM' },
    { day: 'Thursday', open: '7:00 AM', close: '7:00 PM' },
    { day: 'Friday', open: '7:00 AM', close: '8:00 PM' },
    { day: 'Saturday', open: '8:00 AM', close: '8:00 PM' },
    { day: 'Sunday', open: '8:00 AM', close: '6:00 PM' },
  ],
  taxRatePercent: '8.88',
  currency: 'USD',
  orderingEnabled: true,
};

function resolveInitialView(): AppView {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/menu')) return 'menu';
  if (path.startsWith('/track')) return 'track';
  return 'home';
}

function CafeAppShell() {
  const { addToCart, openCart } = useCart();

  const [currentView, setCurrentView] = useState<AppView>(resolveInitialView);
  const [menuCategorySlug, setMenuCategorySlug] = useState<string>('all');
  const [trackedOrderNumber, setTrackedOrderNumber] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<CafeSettings>(FALLBACK_SETTINGS);
  const [paymentMode, setPaymentMode] = useState<'stripe_test' | 'demo_checkout'>('demo_checkout');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Listen for Tier 1 Google Maps Platform quota limit events
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const fetchStorefrontData = useCallback(async () => {
    setLoadError(null);
    try {
      const [catRes, prodRes, settingsRes, revRes] = await Promise.all([
        cafeApi.getCategories(),
        cafeApi.getProducts(),
        cafeApi.getSettings(),
        cafeApi.getReviews(),
      ]);
      setCategories(catRes.categories);
      setProducts(prodRes.products);
      setSettings(settingsRes.settings);
      setPaymentMode(settingsRes.paymentMode);
      setReviews(revRes.reviews);
      document.title = `${settingsRes.settings.cafeName} – Specialty Coffee & Bakery`;
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load the live menu right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStorefrontData();
  }, [fetchStorefrontData]);

  // Sync browser back/forward buttons cleanly
  useEffect(() => {
    const onPopState = () => setCurrentView(resolveInitialView());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const navigate = useCallback((view: AppView, anchor?: string, categorySlug?: string) => {
    setCurrentView(view);
    if (categorySlug) {
      setMenuCategorySlug(categorySlug);
    }
    const targetPath = view === 'home' ? '/' : `/${view}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    if (anchor) {
      window.setTimeout(() => {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleQuickAdd = useCallback(
    (product: Product) => {
      addToCart(product, 1);
      showToast(`Added ${product.name} to your bag`);
    },
    [addToCart, showToast]
  );

  const featuredProducts = useMemo(() => {
    const featured = products.filter((p) => p.isFeatured && p.isAvailable);
    return featured.length > 0 ? featured.slice(0, 6) : products.slice(0, 6);
  }, [products]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1612]">
      {/* Google Maps Auto-Provisioned Quota Banner (Section 8 Case A) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {currentView === 'admin' ? (
        <AdminDashboardPage
          settings={settings}
          categories={categories}
          onBackToStorefront={() => navigate('home')}
          onStorefrontDataChanged={fetchStorefrontData}
        />
      ) : (
        <>
          <Navbar
            cafeName={settings.cafeName}
            currentView={currentView}
            onNavigate={(view, anchor) => navigate(view, anchor)}
          />

          {loadError && (
            <div className="bg-red-50 border-b border-red-200 text-red-800 px-5 py-3 text-xs sm:text-sm text-center">
              {loadError}{' '}
              <button
                type="button"
                onClick={() => void fetchStorefrontData()}
                className="underline font-semibold ml-2 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <main className="flex-1">
            {currentView === 'home' && (
              <HomePage
                settings={settings}
                categories={categories}
                featuredProducts={featuredProducts}
                reviews={reviews}
                mapsQuotaExceeded={mapsQuotaExceeded}
                onExploreMenu={(slug) => navigate('menu', undefined, slug || 'all')}
                onQuickAdd={handleQuickAdd}
                onCustomizeProduct={setCustomizingProduct}
              />
            )}

            {currentView === 'menu' && (
              <MenuPage
                categories={categories}
                products={products}
                currency={settings.currency || 'USD'}
                initialCategorySlug={menuCategorySlug}
                loading={loading}
                onQuickAdd={handleQuickAdd}
                onCustomizeProduct={setCustomizingProduct}
              />
            )}

            {currentView === 'track' && (
              <TrackOrderPage
                initialOrderNumber={trackedOrderNumber}
                currency={settings.currency || 'USD'}
              />
            )}
          </main>

          <Footer
            settings={settings}
            categories={categories}
            onNavigate={(view, anchor, slug) => navigate(view, anchor, slug)}
          />
        </>
      )}

      {/* Customization Modal */}
      {customizingProduct && (
        <ProductCustomizeModal
          product={customizingProduct}
          currency={settings.currency || 'USD'}
          onClose={() => setCustomizingProduct(null)}
          onConfirmAdd={(qty, customs) => {
            addToCart(customizingProduct, qty, customs);
            showToast(`Added ${qty}× ${customizingProduct.name} to your bag`);
            setCustomizingProduct(null);
          }}
        />
      )}

      {/* Shopping Cart & Checkout Drawer */}
      <CartDrawer
        settings={settings}
        paymentMode={paymentMode}
        onTrackOrder={(orderNumber) => {
          setTrackedOrderNumber(orderNumber);
          navigate('track');
        }}
        onOrderCreated={() => {
          void fetchStorefrontData();
        }}
      />

      {/* Quiet Bottom Toast on Add-to-Bag */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#1C1612] text-[#FAF7F2] px-4 py-3 rounded-lg shadow-xl border border-[#3B2E24] flex items-center gap-4 text-sm"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              openCart();
            }}
            className="text-xs font-semibold text-[#DFB88A] hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            View Bag
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <CafeAppShell />
      </CartProvider>
    </AuthProvider>
  );
}
