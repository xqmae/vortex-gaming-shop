import { Check, Sparkles } from 'lucide-react';

const plans = [
  {
    name: 'Luxury (فاخر)',
    desc: 'Monthly games, online multiplayer games, and more',
    price: 'Month / 3 Months / 12 Months',
    popular: false,
    cardBg: 'bg-base-900 border-white/10 text-white',
    headerColor: 'text-neon-cyan',
    features: [
      'Monthly Games',
      'Online Multiplayer',
      'Exclusive Discounts',
      'PlayStation Plus Collection*',
      'Cloud storage',
      'Share Play',
      'Gaming Help*',
      'Game Catalog',
      'Classic Ubisoft+ Games',
      'Classic Games Catalog',
      'Game Demos'
    ]
  },
  {
    name: 'Additional (إضافي)',
    desc: 'Discover hundreds of games',
    price: 'Month / 3 Months / 12 Months',
    popular: true, // دي الخطة المميزة اللي بلون مختلف (أصفر)
    cardBg: 'bg-amber-400 border-amber-500 text-gray-900',
    headerColor: 'text-gray-900',
    features: [
      'Monthly Games',
      'Online Multiplayer',
      'Exclusive Discounts',
      'PlayStation Plus Collection*',
      'Cloud storage',
      'Share Play',
      'Gaming Help*',
      'Game Catalog',
      'Classic Ubisoft+ Games'
    ]
  },
  {
    name: 'Basic (أساسي)',
    desc: 'Monthly games, online multiplayer games and more',
    price: 'Month / 3 Months / 12 Months',
    popular: false,
    cardBg: 'bg-gray-200 border-gray-300 text-gray-900',
    headerColor: 'text-blue-900',
    features: [
      'Monthly Games',
      'Online Multiplayer',
      'Exclusive Discounts',
      'PlayStation Plus Collection*',
      'Cloud storage',
      'Share Play',
      'Gaming Help*'
    ]
  }
];

export function PlayStationPlans() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="text-center mb-12">
        <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Discover PlayStation Plus Plans
        </h2>
        <p className="mt-2 text-sm text-gray-400">
          Play hundreds of classic PS5, PS4 and PlayStation games, explore epic adventures.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan, idx) => (
          <div
            key={idx}
            className={`relative flex flex-col justify-between rounded-3xl border p-6 shadow-xl transition-transform duration-300 hover:-translate-y-1 ${plan.cardBg}`}
          >
            {plan.popular && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-black px-4 py-1 text-xs font-bold text-amber-400 shadow-md flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Most Popular
              </span>
            )}

            <div>
              <div className="text-center pb-6 border-b border-current/10">
                <h3 className={`font-display text-2xl font-extrabad underline decoration-2 underline-offset-4 ${plan.headerColor}`}>
                  {plan.name}
                </h3>
                <p className="mt-2 text-xs opacity-80">{plan.desc}</p>
                <p className="mt-3 font-mono text-xs font-bold opacity-90">{plan.price}</p>
              </div>

              <ul className="mt-6 space-y-3 text-sm">
                {plan.features.map((feature, fIdx) => (
                  <li key={fIdx} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 opacity-75" />
                    <span className="font-medium">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <button className={`w-full rounded-xl py-3 font-bold transition-all shadow-md ${
                plan.popular 
                  ? 'bg-black text-amber-400 hover:bg-gray-900' 
                  : 'bg-white/10 hover:bg-white/20 text-current border border-current/20'
              }`}>
                Choose Plan
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}