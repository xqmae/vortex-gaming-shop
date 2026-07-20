import { Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/5 bg-base-900/60 min-h-[140px] sm:min-h-[104px]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-neon-blue to-neon-cyan">
              <Zap className="h-4 w-4 text-white" fill="white" />
            </span>
            <span className="font-display text-sm font-bold tracking-wide text-white">
              VORTEX <span className="text-neon-cyan">GAMING</span>
            </span>
          </div>
          <p className="text-center text-xs text-gray-500 sm:text-right">
            Vortex Gaming Shop is an independent reseller of digital gift cards and is not
            affiliated with Valve, Sony, or their respective trademarks.
            <br />
            © {new Date().getFullYear()} Vortex Gaming. All transactions are encrypted.
          </p>
        </div>
      </div>
    </footer>
  );
}