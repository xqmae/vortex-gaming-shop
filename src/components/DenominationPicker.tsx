import { ArrowLeft, Check, ShoppingCart } from 'lucide-react';
import type { Denomination, Product, Region } from '../types';
import { formatMoney } from '../lib/api';
import { SteamLogo, PlayStationLogo, PlayStationPlusLogo } from './BrandLogos';

type Props = {
  product: Product;
  region: Region;
  denominations: Denomination[];
  selectedId: string | null;
  onSelect: (d: Denomination) => void;
  onBack: () => void;
  onContinue: () => void;
};

const logoMap = {
  steam: SteamLogo,
  playstation: PlayStationLogo,
  'playstation-plus': PlayStationPlusLogo,
} as const;

// القيم الأساسية للأعداد المطلوبة (الفئات)
const baseValues = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 65, 70, 75, 80, 85, 90, 95, 100, 200, 500];

export function DenominationPicker({
  product,
  region,
  selectedId,
  onSelect,
  onBack,
  onContinue,
}: Props) {
  const Logo = logoMap[product.logo_key];
  const accent = product.accent;

  // توليد الفئات تلقائياً بناءً على الدولة المتاحة (سعودي، إماراتي، أمريكي)
  const currencySymbol = region.code === 'US' ? 'USD' : region.code === 'AE' ? 'AED' : 'SAR';
  
  const activeDenominations: Denomination[] = baseValues.map((val, index) => ({
    id: `denom-${region.code.toLowerCase()}-${val}`,
    product_id: product.id,
    region_id: region.id,
    face_value_label: `${val} ${currencySymbol}`,
    face_value_cents: val * 100,
    price_cents: val * 1500, // ضرب افتراضي لسعر الجنيه المصري بناءً على الفئة، ويمكنك تعديله كما تحب
    currency_code: 'EGP',
    sku: null,
    sort_order: index + 1,
    active: true,
  }));

  const selected = activeDenominations.find((d) => d.id === selectedId) ?? null;

  return (
    <section className="animate-fade-in">
      <button
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to regions
      </button>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-base-700/80 ring-1 ring-white/10"
            style={{ boxShadow: `0 0 24px -8px ${accent}` }}
          >
            <Logo className="h-9 w-9" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              {product.name}
            </h2>
            <p className="text-sm text-gray-400">
              <span className="mr-2">{region.flag_emoji}</span>
              {region.name} · EGP
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-[60vh] overflow-y-auto pr-1">
        {activeDenominations.map((d) => {
          const active = selectedId === d.id;
          return (
            <button
              key={d.id}
              onClick={() => onSelect(d)}
              className={`group relative flex flex-col gap-1 overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                active
                  ? 'border-neon-cyan/70 bg-neon-cyan/5 shadow-glow-cyan'
                  : 'border-white/10 bg-base-800/80 hover:border-white/20'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-display text-base font-bold text-white">
                  {d.face_value_label}
                </span>
                {active && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neon-cyan text-base-900">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>
              <span
                className="mt-2 font-display text-xl font-bold"
                style={{ color: accent }}
              >
                {formatMoney(d.price_cents, 'EGP')}
              </span>
              <span className="text-xs text-gray-500">Instant digital delivery</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-gray-400">
          {selected ? (
            <>
              Selected:{' '}
              <span className="font-medium text-white">{selected.face_value_label}</span>{' '}
              ·{' '}
              <span style={{ color: accent }} className="font-semibold">
                {formatMoney(selected.price_cents, 'EGP')}
              </span>
            </>
          ) : (
            'Pick a denomination to continue.'
          )}
        </div>
        <button
          onClick={onContinue}
          disabled={!selected}
          className="btn-primary"
        >
          <ShoppingCart className="h-4 w-4" />
          Continue to checkout
        </button>
      </div>
    </section>
  );
}