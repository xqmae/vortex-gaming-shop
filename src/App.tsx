import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Footer } from './components/Footer';
import { ProductCard } from './components/ProductCard';
import { RegionSelector } from './components/RegionSelector';
import { DenominationPicker } from './components/DenominationPicker';
import { PaymentSelector } from './components/PaymentSelector';
import { OrderConfirmation } from './components/OrderConfirmation';
import { AuthModal } from './components/AuthModal';
import { createOrder, fetchCatalog } from './lib/api';
import type { Denomination, PaymentMethod, Product, Region } from './types';

type Stage = 'home' | 'regions' | 'denominations' | 'payment' | 'confirmation';

function Store() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [denominations, setDenominations] = useState<Denomination[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);
  const [selectedDenomination, setSelectedDenomination] = useState<Denomination | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  const updateStage = (newStage: Stage) => {
    window.history.pushState({ stage: newStage }, '', window.location.pathname);
    setStage(newStage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.stage) setStage(event.state.stage);
      else resetToHome();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    fetchCatalog()
      .then(({ products, regions, denominations }) => {
        setProducts(products);
        setRegions(regions);
        setDenominations(denominations);
      })
      .catch((e) => setCatalogError((e as Error).message))
      .finally(() => setCatalogLoading(false));
  }, []);

  const regionDenominations = useMemo(() => {
    if (!selectedProduct || !selectedRegion) return [];
    return denominations
      .filter((d) => d.product_id === selectedProduct.id && d.region_id === selectedRegion.id)
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [denominations, selectedProduct, selectedRegion]);

  const resetToHome = () => {
    setStage('home');
    setSelectedProduct(null);
    setSelectedRegion(null);
    setSelectedDenomination(null);
    setPaymentMethod(null);
    setOrderError(null);
    setOrderId(null);
  };

  const handleSelectProduct = (p: Product) => {
    setSelectedProduct(p);
    updateStage('regions');
  };

  const handleSelectRegion = (r: Region) => {
    setSelectedRegion(r);
    updateStage('denominations');
  };

  const handleAuthed = () => {
    setAuthOpen(false);
    updateStage('payment');
  };

  const handleWhatsAppClick = () => window.open('https://wa.me/201021492361', '_blank');

  const handlePay = async () => {
    if (!selectedDenomination || !paymentMethod) return;
    setOrderError(null);
    setOrderLoading(true);
    try {
      const order = await createOrder({
        denomination_id: selectedDenomination.id,
        payment_method: paymentMethod,
        contact_phone: (user?.user_metadata as any)?.phone ?? null,
      });
      setOrderId(order.id);
      updateStage('confirmation');
    } catch (e) {
      setOrderError((e as Error).message);
    } finally {
      setOrderLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <Header onSignIn={() => setAuthOpen(true)} onLogoClick={resetToHome} />
      <main className="flex-1">
        {catalogLoading ? (
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-neon-cyan" />
          </div>
        ) : catalogError ? (
          <div className="mx-auto max-w-2xl px-4 py-20 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-neon-amber" />
            <p className="mt-4 font-display text-lg font-bold text-white">Couldn't load the catalog</p>
            <button onClick={resetToHome} className="btn-ghost mt-5">Try again</button>
          </div>
        ) : (
          <>
            {stage === 'home' && (
              <>
                <Hero />
                <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
                  <div className="grid gap-5 md:grid-cols-3">
                    {products.map((p) => <ProductCard key={p.id} product={p} onSelect={handleSelectProduct} />)}
                  </div>
                </section>
              </>
            )}
            {stage === 'regions' && selectedProduct && (
              <RegionSelector product={selectedProduct} regions={regions} selected={selectedRegion} onSelect={handleSelectRegion} onBack={() => setStage('home')} />
            )}
            {stage === 'denominations' && selectedProduct && selectedRegion && (
              <DenominationPicker 
                product={selectedProduct} 
                region={selectedRegion} 
                denominations={regionDenominations} 
                selectedId={selectedDenomination?.id ?? null} 
                onSelect={setSelectedDenomination} 
                onBack={() => setStage('regions')} 
                onContinue={() => {
                  if (!user) {
                    setAuthOpen(true); // افتح نافذة تسجيل الدخول فقط من غير ما تغير الـ stage لـ auth فاضية
                  } else {
                    updateStage('payment');
                  }
                }} 
              />
            )}
            {stage === 'payment' && selectedProduct && selectedRegion && selectedDenomination && (
              <PaymentSelector 
                product={selectedProduct}
                region={selectedRegion}
                denomination={selectedDenomination}
                method={paymentMethod}
                onSelect={setPaymentMethod} 
                onBack={() => setStage('denominations')}
                onPay={handlePay}
                loading={orderLoading} 
                error={orderError} 
              />
            )}
            {stage === 'confirmation' && orderId && selectedProduct && selectedRegion && selectedDenomination && paymentMethod && (
              <OrderConfirmation orderId={orderId} product={selectedProduct} region={selectedRegion} denomination={selectedDenomination} method={paymentMethod} onHome={resetToHome} />
            )}
          </>
        )}
      </main>
      <Footer />
      <button onClick={handleWhatsAppClick} className="fixed bottom-6 left-6 z-[9999] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-2xl transition-all duration-300 hover:scale-110">
        <svg className="h-8 w-8" fill="currentColor" viewBox="0 0 24 24"><path d="M12.031 6.173c-3.213 0-5.827 2.614-5.827 5.827 0 1.026.269 2.029.782 2.912l-.827 3.023 3.097-.812a5.821 5.821 0 0 0 2.775.707c3.213 0 5.827-2.614 5.827-5.827 0-3.213-2.614-5.827-5.827-5.827zM12.031 16.44c-.958 0-1.895-.258-2.716-.745l-1.944.51.519-1.897a5.814 5.814 0 0 1-.77-2.912c0-3.213 2.614-5.827 5.827-5.827 3.213 0 5.827 2.614 5.827 5.827s-2.614 5.827-5.827 5.827z" /></svg>
      </button>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthed={handleAuthed} />
    </div>
  );
}

export default function App() {
  return (
    <PayPalScriptProvider options={{ 
      clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID,
      currency: "USD" 
    }}>
      <AuthProvider>
        <Store />
      </AuthProvider>
    </PayPalScriptProvider>
  );
}