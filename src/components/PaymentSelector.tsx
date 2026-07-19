import { ArrowLeft, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import type { Denomination, Product, Region } from '../types';
import type { PaymentMethod } from '../types';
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

      <OrderSummary
        product={product}
        region={region}
        denomination={denomination}
        method={method}
      />

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button onClick={onPay} disabled={!method || loading} className="btn-primary">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ShieldCheck className="h-4 w-4" />
          )}
          {loading ? 'Placing order…' : `Pay ${formatMoney(denomination.price_cents, denomination.currency_code)}`}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
    </section>
  );
}

function OrderSummary({
  product,
  region,
  denomination,
  method,
}: {
  product: Product;
  region: Region;
  denomination: Denomination;
  method: PaymentMethod | null;
}) {
  const accent = product.accent;
  const methodLabel = method
    ? methods.find((m) => m.id === method)?.label
    : null;
  return (
    <div className="mt-8 card-surface p-5">
      <h3 className="font-display text-sm font-bold uppercase tracking-wider text-gray-400">
        Order summary
      </h3>
      <dl className="mt-4 space-y-2.5 text-sm">
        <Row label="Product" value={product.name} />
        <Row label="Region" value={`${region.flag_emoji} ${region.name}`} />
        <Row label="Denomination" value={denomination.face_value_label} />
        <Row label="Payment" value={methodLabel ?? '—'} />
        <div className="my-3 h-px bg-white/10" />
        <div className="flex items-center justify-between">
          <dt className="text-gray-400">Total</dt>
          <dd className="font-display text-lg font-bold" style={{ color: accent }}>
            {formatMoney(denomination.price_cents, denomination.currency_code)}
          </dd>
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
