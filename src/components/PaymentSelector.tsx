import { ArrowLeft, ArrowRight, Loader2, ShieldCheck, Phone, MessageSquare, Copy } from 'lucide-react';
import { PayPalButtons } from "@paypal/react-paypal-js";
import type { Denomination, Product, Region, PaymentMethod } from '../types';
import { formatMoney } from '../lib/api';
import { InstaPayLogo, VodafoneLogo, PayPalLogo } from './BrandLogos';

type Props = {
  product: Product;
  region: Region;
  denomination: Denomination;
  method: PaymentMethod | null;
  onSelect: (m: PaymentMethod) => void;
  onBack: () => void;
  onPay: () => void;
  loading: boolean;
  error: string | null;
};

const methods: Array<{
  id: PaymentMethod;
  label: string;
  sub: string;
  Logo: (p: { className?: string }) => JSX.Element;
}> = [
  { id: 'instapay', label: 'InstaPay', sub: 'Bank transfer', Logo: InstaPayLogo },
  { id: 'vodafone', label: 'Vodafone Cash', sub: 'Mobile wallet', Logo: VodafoneLogo },
  { id: 'paypal', label: 'PayPal', sub: 'Card / PayPal balance', Logo: PayPalLogo },
];

export function PaymentSelector({
  product,
  region,
  denomination,
  method,
  onSelect,
  onBack,
  onPay,
  loading,
  error,
}: Props) {
  
  const handleInstaPayClick = () => {
    window.location.href = "instapay://";
    setTimeout(() => {
      window.open("https://instapay.eg/download/", "_blank", "noopener,noreferrer");
    }, 500);
  };

  const handleVodafoneCashClick = () => {
    window.location.href = "vodafonecash://";
    setTimeout(() => {
      window.open("https://web.vodafone.com.eg/ar/vodafone-cash", "_blank", "noopener,noreferrer");
    }, 500);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText("01021492361");
    alert("تم نسخ الرقم بنجاح!");
  };

  return (
    <section className="animate-fade-in">
      <button
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
          Select payment method
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          You'll be charged in {region.currency_code}. Your card stays in your wallet app.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {methods.map(({ id, label, sub, Logo }) => {
          const active = method === id;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              className={`group relative flex flex-col items-center gap-3 overflow-hidden rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 ${
                active
                  ? 'border-neon-cyan/70 bg-neon-cyan/5 shadow-glow-cyan'
                  : 'border-white/10 bg-base-800/80 hover:border-white/20'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5 ring-1 ring-white/10">
                <Logo className="h-full w-full" />
              </div>
              <div className="text-center">
                <p className="font-display text-sm font-bold text-white">{label}</p>
                <p className="mt-0.5 text-xs text-gray-400">{sub}</p>
              </div>
              <span
                className={`absolute right-3 top-3 h-2.5 w-2.5 rounded-full transition ${
                  active ? 'bg-neon-cyan shadow-glow-cyan' : 'bg-white/10 group-hover:bg-white/30'
                }`}
              />
            </button>
          );
        })}
      </div>

      {method === 'instapay' && (
        <div className="mt-6 rounded-2xl border border-[#4B0082]/30 bg-base-800/50 p-6 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                <p className="text-lg font-bold text-white">Hossam Elessawi</p>
                <div className="flex items-center gap-2">
                    <p className="text-neon-cyan text-xl font-mono">01021492361</p>
                    <button onClick={copyToClipboard} className="text-gray-500 hover:text-white">
                    <Copy className="h-4 w-4" />
                    </button>
                </div>
                </div>
                <Phone className="h-8 w-8 text-[#4B0082]" />
            </div>
            <p className="mt-4 text-sm text-yellow-500/90 font-medium">الرجاء إرسال إيصال الدفع عبر واتساب بعد التحويل.</p>
            <button onClick={handleInstaPayClick} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4B0082] py-3 font-bold text-white transition-transform hover:scale-[1.02]">
                <MessageSquare className="h-5 w-5" /> ادفع الآن عبر InstaPay
            </button>
        </div>
      )}

      {method === 'vodafone' && (
        <div className="mt-6 rounded-2xl border border-red-500/30 bg-base-800/50 p-6 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                <p className="text-lg font-bold text-white">Hossam Elessawi</p>
                <div className="flex items-center gap-2">
                    <p className="text-neon-cyan text-xl font-mono">01021492361</p>
                    <button onClick={copyToClipboard} className="text-gray-500 hover:text-white">
                    <Copy className="h-4 w-4" />
                    </button>
                </div>
                </div>
                <Phone className="h-8 w-8 text-red-500" />
            </div>
            <p className="mt-4 text-sm text-yellow-500/90 font-medium">الرجاء إرسال إيصال الدفع عبر واتساب بعد التحويل.</p>
            <button onClick={handleVodafoneCashClick} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-bold text-white transition-transform hover:scale-[1.02]">
                <MessageSquare className="h-5 w-5" /> ادفع الآن عبر Vodafone Cash
            </button>
        </div>
      )}

      {method === 'paypal' && (
        <div className="mt-6 rounded-2xl border border-blue-500/30 bg-base-800/50 p-6 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-lg font-bold text-white">PayPal</p>
              <p className="text-sm text-gray-400">Secure global payment</p>
            </div>
            <PayPalLogo className="h-8 w-16" />
          </div>
          <p className="mt-4 mb-6 text-sm text-blue-400/90 font-medium">سيتم إتمام عملية الدفع عبر PayPal بشكل آمن.</p>
          <div className="overflow-hidden rounded-xl bg-white p-1">
            <PayPalButtons
              style={{ layout: "vertical", color: "blue", shape: "rect" }}
              createOrder={(_data, actions) => {
                // فرض استخدام USD لتجنب أخطاء Sandbox مع العملات غير المدعومة مثل SAR
                return actions.order.create({
                  intent: "CAPTURE",
                  purchase_units: [{ 
                    amount: { 
                      currency_code: "USD",
                      value: (denomination.price_cents / 100).toFixed(2) 
                    } 
                  }],
                });
              }}
              onApprove={async (_data, actions) => {
                await actions.order?.capture();
                onPay();
              }}
            />
          </div>
        </div>
      )}

      <OrderSummary product={product} region={region} denomination={denomination} method={method} />

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {method !== 'paypal' && (
        <div className="mt-6 flex justify-end">
          <button onClick={onPay} disabled={!method || loading} className="btn-primary">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {loading ? 'Placing order…' : `Pay ${formatMoney(denomination.price_cents, denomination.currency_code)}`}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      )}
    </section>
  );
}

function OrderSummary({ product, region, denomination, method }: { product: Product; region: Region; denomination: Denomination; method: PaymentMethod | null; }) {
  const accent = product.accent;
  const methodLabel = method ? methods.find((m) => m.id === method)?.label : null;
  return (
    <div className="mt-8 card-surface p-5">
      <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400">Order summary</h3>
      <dl className="mt-4 space-y-2.5 text-sm">
        <Row label="Product" value={product.name} />
        <Row label="Region" value={`${region.flag_emoji} ${region.name}`} />
        <Row label="Denomination" value={denomination.face_value_label} />
        <Row label="Payment" value={methodLabel ?? '—'} />
        <div className="my-3 h-px bg-white/10" />
        <div className="flex items-center justify-between">
          <dt className="text-gray-400">Total</dt>
          <dd className="font-display text-lg font-bold" style={{ color: accent }}>{formatMoney(denomination.price_cents, denomination.currency_code)}</dd>
        </div>
      </dl>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-gray-400">{label}</dt>
      <dd className="text-right font-medium text-white">{value}</dd>
    </div>
  );
}