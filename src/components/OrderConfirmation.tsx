import { CheckCircle2, Copy, Home } from 'lucide-react';
import { useState } from 'react';
import type { Denomination, Product, Region } from '../types';
import type { PaymentMethod } from '../types';
import { formatMoney } from '../lib/api';

type Props = {
  product: Product;
  region: Region;
  denomination: Denomination;
  method: PaymentMethod;
  orderId: string;
  onHome: () => void;
};

const methodLabels: Record<PaymentMethod, string> = {
  instapay: 'InstaPay',
  vodafone: 'Vodafone Cash',
  paypal: 'PayPal',
};

export function OrderConfirmation({
  product,
  region,
  denomination,
  method,
  orderId,
  onHome,
}: Props) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(orderId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <section className="animate-fade-in">
      <div className="card-surface mx-auto max-w-xl overflow-hidden p-0">
        <div
          className="h-1.5 w-full"
          style={{ background: `linear-gradient(90deg, transparent, ${product.accent}, transparent)` }}
        />
        <div className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-neon-green/15">
            <CheckCircle2 className="h-8 w-8 text-neon-green" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">Order placed!</h2>
          <p className="mt-2 text-sm text-gray-400">
            Your order is <span className="font-medium text-neon-amber">pending payment</span>.
            Complete the transfer in your {methodLabels[method]} app and your code will be
            delivered to your account instantly.
          </p>

          <div className="mt-6 rounded-xl border border-white/10 bg-base-700/60 p-4 text-left">
            <Row label="Order ID">
              <span className="font-mono text-sm text-white">{orderId.slice(0, 8)}</span>
              <button
                onClick={copy}
                className="ml-2 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-neon-cyan hover:bg-white/10"
              >
                <Copy className="h-3 w-3" />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </Row>
            <Row label="Product">{product.name}</Row>
            <Row label="Region">
              {region.flag_emoji} {region.name}
            </Row>
            <Row label="Denomination">{denomination.face_value_label}</Row>
            <Row label="Payment">{methodLabels[method]}</Row>
            <div className="my-2 h-px bg-white/10" />
            <Row label="Total">
              <span className="font-display font-bold" style={{ color: product.accent }}>
                {formatMoney(denomination.price_cents, denomination.currency_code)}
              </span>
            </Row>
          </div>

          <button onClick={onHome} className="btn-primary mt-6">
            <Home className="h-4 w-4" />
            Back to store
          </button>
        </div>
      </div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1 text-sm">
      <span className="text-gray-400">{label}</span>
      <span className="text-right font-medium text-white">{children}</span>
    </div>
  );
}
