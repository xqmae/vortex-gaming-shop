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

/**
 * تقوم هذه الدالة بتنسيق السعر وعرض المقابل بالجنيه المصري (EGP) 
 * لأي عملة غير العملة المحلية لتسهيل الدفع.
 */
export function formatMoney(cents: number, currencyCode: string): string {
  const value = cents / 100;
  
  // جدول أسعار الصرف التقريبي مقابل الجنيه المصري (يمكنك تعديلها لاحقاً)
  const exchangeRates: Record<string, number> = {
    'SAR': 13.5, // ريال سعودي
    'USD': 50.5, // دولار أمريكي
    'EUR': 55.2, // يورو
    'AED': 13.7, // درهم إماراتي
  };

  // إذا كانت العملة EGP، نعرضها مباشرة
  if (currencyCode === 'EGP') {
    return `${value.toFixed(2)} EGP`;
  }

  // إذا كانت العملة مدعومة في الجدول، نعرض السعر الأصلي بجانبه التقديري بالجنيه
  if (exchangeRates[currencyCode]) {
    const egpValue = (value * exchangeRates[currencyCode]).toFixed(2);
    return `${value.toFixed(2)} ${currencyCode} ≈ ${egpValue} EGP`;
  }

  // عرض افتراضي في حال عدم وجود سعر صرف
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