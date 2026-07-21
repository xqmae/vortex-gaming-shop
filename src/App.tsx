import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertTriangle, Check, Sparkles } from 'lucide-react';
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

// خطط PlayStation Plus بتصميم مطابق لنفس ستايل كروت الستور الداكنة الفخمة
const plans = [
  {
    name: 'Luxury (فاخر)',
    desc: 'Monthly games, online multiplayer games, and more',
    price: 'Month / 3 Months / 12 Months',
    popular: false,
    cardBg: 'bg-[#0f172a]/80 border-white/10 text-white',
    headerColor: 'text-cyan-400',
    btnStyle: 'bg-white/10 hover:bg-white/20 text-white border border-white/20',
    features: [
      'Monthly Games',
      'Online Multiplayer',
      'Exclusive Discounts',
      'PlayStation Plus Collection*',
      'Cloud storage',
      'Share Play',
      'Gaming Help*',
      'Game Catalog',
      'Classic Ubisoft+ Games',
      'Classic Games Catalog',
      'Game Demos'
    ]
  },
  {
    name: 'Additional (إضافي)',
    desc: 'Discover hundreds of games',
    price: 'Month / 3 Months / 12 Months',
    popular: true,
    cardBg: 'bg-[#0f172a]/90 border-amber-500/50 text-white shadow-glow-cyan',
    headerColor: 'text-amber-400',
    btnStyle: 'bg-amber-400 hover:bg-amber-500 text-gray-900 font-bold',
    features: [
      'Monthly Games',
      'Online Multiplayer',
      'Exclusive Discounts',
      'PlayStation Plus Collection*',
      'Cloud storage',
      'Share Play',
      'Gaming Help*',
      'Game Catalog',
      'Classic Ubisoft+ Games'
    ]
  },
  {
    name: 'Basic (أساسي)',
    desc: 'Monthly games, online multiplayer games and more',
    price: 'Month / 3 Months / 12 Months',
    popular: false,
    cardBg: 'bg-[#0f172a]/80 border-white/10 text-white',
    headerColor: 'text-blue-400',
    btnStyle: 'bg-white/10 hover:bg-white/20 text-white border border-white/20',
    features: [
      'Monthly Games',
      'Online Multiplayer',
      'Exclusive Discounts',
      'PlayStation Plus Collection*',
      'Cloud storage',
      'Share Play',
      'Gaming Help*'
    ]
  }
];

function PlayStationPlans() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="text-center mb-12">
        <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Discover PlayStation Plus Plans
        </h2>
        <p className="mt-2 text-sm text-gray-400">
          Play hundreds of classic PS5, PS4 and PlayStation games, explore epic adventures.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan, idx) => (
          <div
            key={idx}
            className={`relative flex flex-col justify-between rounded-3xl border p-6 shadow-2xl transition-transform duration-300 hover:-translate-y-1 ${plan.cardBg}`}
          >
            {plan.popular && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-400 px-4 py-1 text-xs font-bold text-gray-900 shadow-md flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Most Popular
              </span>
            )}

            <div>
              <div className="text-center pb-6 border-b border-white/10">
                <h3 className={`font-display text-2xl font-extrabold underline decoration-2 underline-offset-4 ${plan.headerColor}`}>
                  {plan.name}
                </h3>
                <p className="mt-2 text-xs text-gray-400">{plan.desc}</p>
                <p className="mt-3 font-mono text-xs font-bold text-gray-300">{plan.price}</p>
              </div>

              <ul className="mt-6 space-y-3 text-sm text-gray-300">
                {plan.features.map((feature, fIdx) => (
                  <li key={fIdx} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-cyan-400" />
                    <span className="font-medium">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <button className={`w-full rounded-xl py-3 transition-all shadow-md ${plan.btnStyle}`}>
                Choose Plan
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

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
                <PlayStationPlans />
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
                    setAuthOpen(true);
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