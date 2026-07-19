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

export function DenominationPicker({
  product,
  region,
  denominations,
  selectedId,
  onSelect,
  onBack,
  onContinue,
}: Props) {
  const Logo = logoMap[product.logo_key];
  const accent = product.accent;
  const selected = denominations.find((d) => d.id === selectedId) ?? null;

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
              {region.name} · {region.currency_code}
            </p>
          </div>
        </div>
      </div>

      {denominations.length === 0 ? (
        <div className="card-surface p-8 text-center text-gray-400">
          No denominations available for this region yet.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {denominations.map((d) => {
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
                  {formatMoney(d.price_cents, d.currency_code)}
                </span>
                <span className="text-xs text-gray-500">Instant digital delivery</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-gray-400">
          {selected ? (
            <>
              Selected:{' '}
              <span className="font-medium text-white">{selected.face_value_label}</span>{' '}
              ·{' '}
              <span style={{ color: accent }} className="font-semibold">
                {formatMoney(selected.price_cents, selected.currency_code)}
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
