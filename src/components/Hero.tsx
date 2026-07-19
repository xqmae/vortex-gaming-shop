import { Gamepad2, ShieldCheck, Zap } from 'lucide-react';

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-radial-glow">
      <div className="absolute inset-0 bg-grid-faint bg-grid opacity-40" />
      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip mx-auto mb-5 border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan animate-pulse-glow">
            <Zap className="h-3.5 w-3.5" />
            Instant digital delivery
          </span>
          <h1 className="font-display text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Top up your{' '}
            <span className="bg-gradient-to-r from-neon-blue via-neon-cyan to-neon-green bg-clip-text text-transparent">
              game
            </span>
            ,<br className="hidden sm:block" /> play without limits
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-gray-400 sm:text-lg">
            Steam, PlayStation & PS Plus gift cards — delivered instantly to your account.
            Pick your region, pay your way, and game on.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm text-gray-400">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-neon-green" /> Secure checkout
            </span>
            <span className="inline-flex items-center gap-2">
              <Zap className="h-4 w-4 text-neon-amber" /> 24/7 delivery
            </span>
            <span className="inline-flex items-center gap-2">
              <Gamepad2 className="h-4 w-4 text-neon-cyan" /> 3 regions
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
