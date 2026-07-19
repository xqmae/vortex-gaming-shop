import { useEffect, useMemo, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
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

type Stage =
  | 'home'
  | 'regions'
  | 'denominations'
  | 'auth'
  | 'payment'
  | 'confirmation';

function Store() {
  const { user } = useAuth();

  // catalog
  const [products, setProducts] = useState<Product[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [denominations, setDenominations] = useState<Denomination[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // flow state
  const [stage, setStage] = useState<Stage>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);
  const [selectedDenomination, setSelectedDenomination] = useState<Denomination | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);

  // auth modal
  const [authOpen, setAuthOpen] = useState(false);

  // order
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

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
      .filter(
        (d) => d.product_id === selectedProduct.id && d.region_id === selectedRegion.id,
      )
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
    setSelectedRegion(null);
    setSelectedDenomination(null);
    setStage('regions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectRegion = (r: Region) => {
    setSelectedRegion(r);
    setStage('denominations');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueToCheckout = () => {
    if (!user) {
      setStage('auth');
      setAuthOpen(true);
    } else {
      setStage('payment');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthed = () => {
    setAuthOpen(false);
    setStage('payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePay = async () => {
    if (!selectedDenomination || !paymentMethod) return;
    setOrderError(null);
    setOrderLoading(true);
    try {
      const phoneMeta = user?.user_metadata as { phone?: string } | undefined;
      const order = await createOrder({
        denomination_id: selectedDenomination.id,
        payment_method: paymentMethod,
        contact_phone: phoneMeta?.phone ?? null,
      });
      setOrderId(order.id);
      setStage('confirmation');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setOrderError((e as Error).message);
    } finally {
      setOrderLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header onSignIn={() => setAuthOpen(true)} onLogoClick={resetToHome} />

      <main className="flex-1">
        {catalogLoading && (
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-neon-cyan" />
          </div>
        )}

        {catalogError && !catalogLoading && (
          <div className="mx-auto max-w-2xl px-4 py-20 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-neon-amber" />
            <p className="mt-4 font-display text-lg font-bold text-white">
              Couldn't load the catalog
            </p>
            <p className="mt-1 text-sm text-gray-400">{catalogError}</p>
            <button onClick={resetToHome} className="btn-ghost mt-5">
              Try again
            </button>
          </div>
        )}

        {!catalogLoading && !catalogError && (
          <>
            {stage === 'home' && (
              <>
                <Hero />
                <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
                  <div className="mb-6 flex items-end justify-between">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                        Gift cards
                      </h2>
                      <p className="mt-1 text-sm text-gray-400">
                        Choose a product to see regional pricing.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-5 md:grid-cols-3">
                    {products.map((p) => (
                      <ProductCard key={p.id} product={p} onSelect={handleSelectProduct} />
                    ))}
                  </div>
                </section>
              </>
            )}

            {stage === 'regions' && selectedProduct && (
              <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <RegionSelector
                  product={selectedProduct}
                  regions={regions}
                  selected={selectedRegion}
                  onSelect={handleSelectRegion}
                  onBack={resetToHome}
                />
              </section>
            )}

            {stage === 'denominations' && selectedProduct && selectedRegion && (
              <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <DenominationPicker
                  product={selectedProduct}
                  region={selectedRegion}
                  denominations={regionDenominations}
                  selectedId={selectedDenomination?.id ?? null}
                  onSelect={setSelectedDenomination}
                  onBack={() => setStage('regions')}
                  onContinue={handleContinueToCheckout}
                />
              </section>
            )}

            {stage === 'auth' && (
              <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                <div className="card-surface max-w-md mx-auto p-8 text-center">
                  <h2 className="font-display text-xl font-bold text-white">
                    Sign in to continue
                  </h2>
                  <p className="mt-2 text-sm text-gray-400">
                    We need to verify your identity before checkout so we can deliver your
                    digital code securely.
                  </p>
                  <button onClick={() => setAuthOpen(true)} className="btn-primary mt-5">
                    Sign in
                  </button>
                </div>
              </section>
            )}

            {stage === 'payment' &&
              selectedProduct &&
              selectedRegion &&
              selectedDenomination && (
                <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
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
                </section>
              )}

            {stage === 'confirmation' &&
              selectedProduct &&
              selectedRegion &&
              selectedDenomination &&
              paymentMethod &&
              orderId && (
                <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                  <OrderConfirmation
                    product={selectedProduct}
                    region={selectedRegion}
                    denomination={selectedDenomination}
                    method={paymentMethod}
                    orderId={orderId}
                    onHome={resetToHome}
                  />
                </section>
              )}
          </>
        )}
      </main>

      <Footer />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthed={handleAuthed} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Store />
    </AuthProvider>
  );
}
