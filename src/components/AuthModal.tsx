import { useEffect, useState } from 'react';
import { X, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { signInWithGoogle } from '../lib/api';
import { GoogleLogo } from './BrandLogos';

type Props = {
  open: boolean;
  onClose: () => void;
  onAuthed: () => void;
};

type Stage = 'method' | 'done';

export function AuthModal({ open, onClose, onAuthed }: Props) {
  const { user } = useAuth();
  const [stage, setStage] = useState<Stage>('method');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset on open.
  useEffect(() => {
    if (open) {
      setStage('method');
      setError(null);
      setGoogleLoading(false);
    }
  }, [open]);

  // If already signed in (e.g. Google redirect returned), close.
  useEffect(() => {
    if (open && user) {
      setStage('done');
      const t = setTimeout(() => {
        onClose();
        onAuthed();
      }, 600);
      return () => clearTimeout(t);
    }
  }, [open, user, onClose, onAuthed]);

  if (!open) return null;

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      // لا نقوم بتغيير الحالة هنا لأن المتصفح سيقوم بإعادة التوجيه (Redirect)
      // وإذا فشل الانتقال لأي سبب، سيتم إعادة تعيين الحالة عبر useEffect.
    } catch (e) {
      setError((e as Error).message);
      setGoogleLoading(false); // إعادة التفعيل في حال حدوث خطأ
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md animate-scale-in rounded-t-3xl border border-white/10 bg-base-850 p-6 shadow-glow-soft sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 text-center">
          <h2 className="font-display text-xl font-bold text-white">Sign in to Vortex</h2>
          <p className="mt-1 text-sm text-gray-400">
            {stage === 'method' && 'Continue with your Google account.'}
            {stage === 'done' && 'Verified! Welcome back.'}
          </p>
        </div>

        {stage === 'method' && (
          <div className="space-y-4 animate-fade-in">
            <button
              onClick={handleGoogle}
              disabled={googleLoading}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white px-4 py-3 font-semibold text-gray-800 transition hover:bg-gray-100 active:scale-[0.99] disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <GoogleLogo className="h-5 w-5" />
              )}
              Continue with Google
            </button>

            {error && <ErrorBox text={error} />}
          </div>
        )}

        {stage === 'done' && (
          <div className="flex flex-col items-center gap-3 py-6 animate-fade-in">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neon-green/15">
              <ShieldCheck className="h-7 w-7 text-neon-green" />
            </div>
            <p className="font-display text-lg font-bold text-white">You're signed in</p>
            <p className="text-sm text-gray-400">Redirecting you to checkout…</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ErrorBox({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
      {text}
    </div>
  );
}