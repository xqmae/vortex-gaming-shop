import { ArrowLeft } from 'lucide-react';
import type { Product, Region } from '../types';

type Props = {
  product: Product;
  regions: Region[];
  selected: Region | null;
  onSelect: (region: Region) => void;
  onBack: () => void;
};

export function RegionSelector({ product, regions, selected, onSelect, onBack }: Props) {
  const accent = product.accent;
  
  return (
    <section className="animate-fade-in">
      <button
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> All products
      </button>

      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
          Choose your region
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Prices and currency adjust to the selected region for{' '}
          <span style={{ color: accent }} className="font-medium">
            {product.name}
          </span>
          .
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {regions.map((r) => {
          const active = selected?.code === r.code;
          
          return (
            <button
              key={r.code}
              onClick={() => onSelect(r)}
              className={`group relative flex items-center gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                active
                  ? 'border-neon-cyan/70 bg-neon-cyan/5 shadow-glow-cyan'
                  : 'border-white/10 bg-base-800/80 hover:border-white/20'
              }`}
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-base-700/70 ring-1 ring-white/10 overflow-hidden">
                <img 
                  src={`https://flagcdn.com/w80/${r.code.toLowerCase() === 'ae' ? 'ae' : r.code.toLowerCase()}.png`}
                  alt={r.name}
                  className="h-full w-full object-contain p-1"
                  onError={(e) => {
                    e.currentTarget.parentElement!.style.display = 'none';
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-bold text-white">{r.name}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {r.currency_code}
                </p>
              </div>
              <span
                className={`h-3 w-3 rounded-full transition ${
                  active ? 'bg-neon-cyan shadow-glow-cyan' : 'bg-white/10 group-hover:bg-white/30'
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}