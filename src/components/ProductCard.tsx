import { ArrowRight } from 'lucide-react';
import type { Product } from '../types';
import { SteamLogo, PlayStationLogo, PlayStationPlusLogo } from './BrandLogos';

type Props = {
  product: Product;
  onSelect: (product: Product) => void;
};

const logoMap = {
  steam: SteamLogo,
  playstation: PlayStationLogo,
  'playstation-plus': PlayStationPlusLogo,
} as const;

export function ProductCard({ product, onSelect }: Props) {
  const Logo = logoMap[product.logo_key];
  const accent = product.accent;

  return (
    <button
      onClick={() => onSelect(product)}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-base-800/80 p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-glow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/50"
      style={{ ['--accent' as string]: accent }}
    >
      {/* glow blob */}
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-20 blur-3xl transition-opacity duration-300 group-hover:opacity-40"
        style={{ background: accent }}
      />
      {/* top border accent */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-60"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />

      <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-base-700/80 ring-1 ring-white/10">
        <Logo className="h-10 w-10" />
      </div>

      <h3 className="font-display text-xl font-bold text-white">{product.name}</h3>
      <p className="mt-1 text-sm font-medium" style={{ color: accent }}>
        {product.tagline}
      </p>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-gray-400">
        {product.description}
      </p>

      <div className="mt-6 flex items-center justify-between">
        <span className="chip border-white/10 bg-white/5 text-gray-300">
          3 regions available
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-white transition-all group-hover:gap-2.5"
          style={{ background: `${accent}22`, color: accent }}
        >
          Buy now
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </button>
  );
}
