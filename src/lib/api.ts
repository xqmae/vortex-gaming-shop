import { supabase, edgeUrl } from './supabase';
import type { Denomination, Product, Region } from '../types';

export async function fetchCatalog(): Promise<{
  products: Product[];
  regions: Region[];
  denominations: Denomination[];
}> {
  const [p, r, d] = await Promise.all([
    supabase.from('products').select('*').order('sort_order', { ascending: true }),
    supabase.from('regions').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('denominations')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
  ]);
  if (p.error) throw p.error;
  if (r.error) throw r.error;
  if (d.error) throw d.error;
  return {
    products: p.data as Product[],
    regions: r.data as Region[],
    denominations: d.data as Denomination[],
  };
}

export type SendOtpResponse =
  | { sent: true; dev_code?: string; retry_after: number }
  | { error: string; retry_after?: number };

export async function sendOtp(phone: string): Promise<SendOtpResponse> {
  const res = await fetch(`${edgeUrl}/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  const data = await res.json().catch(() => ({ error: 'Network error' }));
  if (!res.ok) {
    return { error: data?.error ?? 'Failed to send code', retry_after: data?.retry_after };
  }
  return data as SendOtpResponse;
}

export type VerifyOtpResponse =
  | { verified: true; user_id: string; phone: string; hashed_token: string; redirect_to?: string; email: string }
  | { error: string; invalid_code?: boolean; expired?: boolean };

export async function verifyOtp(
  phone: string,
  code: string,
): Promise<VerifyOtpResponse> {
  const res = await fetch(`${edgeUrl}/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, code }),
  });
  const data = await res.json().catch(() => ({ error: 'Network error' }));
  if (!res.ok) {
    return {
      error: data?.error ?? 'Verification failed',
      invalid_code: data?.invalid_code,
      expired: data?.expired,
    };
  }
  // Exchange the server-issued hashed token for a real Supabase session.
  if (data?.verified && data?.hashed_token) {
    const { error: verifyErr } = await supabase.auth.verifyOtp({
      token_hash: data.hashed_token,
      type: 'magiclink',
    });
    if (verifyErr) {
      return { error: verifyErr.message };
    }
  }
  return data as VerifyOtpResponse;
}

export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) throw error;
}

export type CreateOrderInput = {
  denomination_id: string;
  payment_method: 'instapay' | 'vodafone' | 'paypal';
  contact_phone?: string | null;
  note?: string | null;
};

export async function createOrder(input: CreateOrderInput) {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) throw new Error('Not signed in');
  const res = await fetch(`${edgeUrl}/create-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({ error: 'Network error' }));
  if (!res.ok) throw new Error(data?.error ?? 'Failed to create order');
  return data.order as {
    id: string;
    status: string;
    created_at: string;
  };
}

export function formatMoney(cents: number, currencyCode: string): string {
  const value = cents / 100;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currencyCode}`;
  }
}
