import { Zap, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type Props = {
  onSignIn: () => void;
  onLogoClick: () => void;
};

export function Header({ onSignIn, onLogoClick }: Props) {
  const { user, signOut } = useAuth();

  const phoneFromMeta = (user?.user_metadata as { phone?: string } | undefined)?.phone;
  const email = user?.email;
  const display =
    phoneFromMeta ??
    (email && !email.endsWith('@phone.vortex.local') ? email : undefined) ??
    'Account';

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-base-900/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          onClick={onLogoClick}
          className="group flex items-center gap-2.5 focus:outline-none"
          aria-label="Vortex Gaming Shop — home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-blue to-neon-cyan shadow-glow-blue">
            <Zap className="h-5 w-5 text-white" fill="white" />
            <span className="absolute inset-0 rounded-xl ring-1 ring-white/20" />
          </span>
          <span className="font-display text-lg font-bold tracking-wide text-white">
            VORTEX
            <span className="ml-1 text-neon-cyan">GAMING</span>
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 sm:flex">
                <UserIcon className="h-4 w-4 text-neon-cyan" />
                <span className="max-w-[180px] truncate text-sm text-gray-200">{display}</span>
              </div>
              <button onClick={signOut} className="btn-ghost !px-3 !py-2 text-sm" aria-label="Sign out">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <button onClick={onSignIn} className="btn-primary !px-4 !py-2 text-sm">
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
