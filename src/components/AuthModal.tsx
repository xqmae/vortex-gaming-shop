import { useEffect, useRef, useState } from 'react';
import { X, Phone, ShieldCheck, Loader2, ArrowRight, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { sendOtp, verifyOtp, signInWithGoogle } from '../lib/api';
import { GoogleLogo, WhatsAppLogo } from './BrandLogos';

type Props = {
  open: boolean;
  onClose: () => void;
  onAuthed: () => void;
};

type Stage = 'method' | 'phone' | 'code' | 'done';
type Step = 'phone' | 'code';

const BASE_WAIT = 30; // seconds

export function AuthModal({ open, onClose, onAuthed }: Props) {
  const { user } = useAuth();
  const [stage, setStage] = useState<Stage>('method');
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [waitSeconds, setWaitSeconds] = useState(BASE_WAIT);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verified, setVerified] = useState(false);
  const countdownRef = useRef<number | null>(null);

  // Reset on open.
  useEffect(() => {
    if (open) {
      setStage('method');
      setStep('phone');
      setPhone('');
      setCode('');
      setError(null);
      setInfo(null);
      setDevCode(null);
      setCountdown(0);
      setWaitSeconds(BASE_WAIT);
      setVerified(false);
    }
  }, [open]);

  // If already signed in (e.g. Google redirect returned), close.
  useEffect(() => {
    if (open && user) {
      setVerified(true);
      setStage('done');
      const t = setTimeout(() => {
        onClose();
        onAuthed();
      }, 600);
      return () => clearTimeout(t);
    }
  }, [open, user, onClose, onAuthed]);

  // Live countdown timer.
  useEffect(() => {
    if (countdown <= 0) {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      return;
    }
    countdownRef.current = window.setInterval(() => {
      setCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    };
  }, [countdown]);

  if (!open) return null;

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      // The browser will navigate away; modal stays open and the onAuthStateChange
      // effect will close it when the session arrives.
    } catch (e) {
      setError((e as Error).message);
      setGoogleLoading(false);
    }
  };

  const handleSendCode = async (isResend: boolean) => {
    setError(null);
    setInfo(null);
    if (!/^\+?\d{8,15}$/.test(phone.replace(/\s/g, ''))) {
      setError('Enter a valid phone number, e.g. +201234567890');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await sendOtp(phone);
      if ('error' in res) {
        if (res.retry_after && res.retry_after > 0) {
          setCountdown(res.retry_after);
          setWaitSeconds(res.retry_after);
        }
        setError(res.error);
        return;
      }
      setStep('code');
      setCountdown(res.retry_after);
      setWaitSeconds(res.retry_after);
      setDevCode(res.dev_code ?? null);
      setInfo(isResend ? 'New code sent via WhatsApp.' : 'Code sent via WhatsApp.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerify = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await verifyOtp(phone, code);
      if (!('verified' in res) || !res.verified) {
        const errMsg = 'error' in res ? res.error : 'Verification failed';
        setError(errMsg);
        setLoading(false);
        return;
      }
      setVerified(true);
      setStage('done');
      setTimeout(() => {
        onClose();
        onAuthed();
      }, 600);
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  };

  const canResend = countdown === 0;
  const resendLabel = canResend
    ? 'Resend Code'
    : `Resend in ${formatSeconds(countdown)}`;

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
            {stage === 'method' && 'Choose how you want to continue.'}
            {stage === 'phone' && 'Enter your WhatsApp number to receive a code.'}
            {stage === 'code' && 'Enter the 6-digit code we sent you.'}
            {stage === 'done' && 'Verified! Welcome back.'}
          </p>
        </div>

        {stage === 'method' && (
          <div className="space-y-3 animate-fade-in">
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

            <div className="flex items-center gap-3 py-1">
              <span className="h-px flex-1 bg-white/10" />
              <span className="text-xs uppercase tracking-wider text-gray-500">or</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <button
              onClick={() => {
                setStage('phone');
                setStep('phone');
              }}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-neon-green/30 bg-neon-green/10 px-4 py-3 font-semibold text-neon-green transition hover:bg-neon-green/20 active:scale-[0.99]"
            >
              <WhatsAppLogo className="h-5 w-5" />
              Continue with WhatsApp
            </button>
          </div>
        )}

        {stage === 'phone' && (
          <div className="space-y-4 animate-fade-in">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-gray-300">Phone number</span>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <input
                  className="input-field pl-9"
                  placeholder="+201234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  inputMode="tel"
                  autoComplete="tel"
                />
              </div>
            </label>

            {error && <ErrorBox text={error} />}

            <button
              onClick={() => handleSendCode(false)}
              disabled={sendingOtp}
              className="btn-primary w-full"
            >
              {sendingOtp ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MessageSquare className="h-4 w-4" />
              )}
              Send Code via WhatsApp
            </button>

            <button
              onClick={() => setStage('method')}
              className="w-full text-center text-sm text-gray-400 hover:text-gray-200"
            >
              Back
            </button>
          </div>
        )}

        {stage === 'code' && (
          <div className="space-y-4 animate-fade-in">
            <div className="rounded-xl border border-white/10 bg-base-700/60 p-3 text-sm text-gray-300">
              Code sent to <span className="font-medium text-white">{phone}</span>{' '}
              <button
                className="ml-1 text-neon-cyan hover:underline"
                onClick={() => setStage('phone')}
              >
                Change
              </button>
            </div>

            {devCode && (
              <div className="rounded-xl border border-neon-amber/30 bg-neon-amber/10 p-3 text-sm text-neon-amber">
                <span className="font-semibold">Demo mode:</span> WhatsApp API keys not set.
                Your code is <span className="font-mono font-bold tracking-widest">{devCode}</span>
              </div>
            )}

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-gray-300">6-digit code</span>
              <input
                className="input-field text-center font-mono text-lg tracking-[0.5em]"
                placeholder="------"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError(null);
                }}
                inputMode="numeric"
                autoComplete="one-time-code"
              />
            </label>

            {error && <ErrorBox text={error} />}
            {info && !error && (
              <div className="rounded-xl border border-neon-green/30 bg-neon-green/10 p-3 text-sm text-neon-green">
                {info}
              </div>
            )}

            <button
              onClick={handleVerify}
              disabled={loading || code.length !== 6}
              className="btn-primary w-full"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Verify Code
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>

            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">
                Next resend in{' '}
                <span className="font-mono text-gray-300">{formatSeconds(countdown)}</span>
              </span>
              <button
                onClick={() => handleSendCode(true)}
                disabled={!canResend || sendingOtp}
                className="font-medium text-neon-cyan transition disabled:cursor-not-allowed disabled:text-gray-600 hover:enabled:underline"
              >
                {resendLabel}
              </button>
            </div>

            <p className="text-center text-xs text-gray-500">
              Wait time increases 30s each resend ({BASE_WAIT}s →{' '}
              {BASE_WAIT * 2}s → {BASE_WAIT * 3}s …).
            </p>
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

function formatSeconds(total: number): string {
  if (total <= 0) return '0s';
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s}s`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}


