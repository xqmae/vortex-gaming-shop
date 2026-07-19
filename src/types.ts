export type Product = {
  id: string;
  slug: 'steam' | 'playstation' | 'playstation-plus';
  name: string;
  tagline: string;
  description: string;
  logo_key: 'steam' | 'playstation' | 'playstation-plus';
  accent: string;
  sort_order: number;
};

export type Region = {
  id: string;
  code: 'SA' | 'AE' | 'US';
  name: string;
  flag_emoji: string;
  currency_code: string;
  currency_symbol: string;
  phone_code: string;
  sort_order: number;
};

export type Denomination = {
  id: string;
  product_id: string;
  region_id: string;
  face_value_label: string;
  face_value_cents: number;
  price_cents: number;
  currency_code: string;
  sku: string | null;
  sort_order: number;
  active: boolean;
};

export type ProductWithDenoms = Product & {
  regions: Array<{
    region: Region;
    denominations: Denomination[];
  }>;
};

export type PaymentMethod = 'instapay' | 'vodafone' | 'paypal';

export type OrderRow = {
  id: string;
  user_id: string;
  denomination_id: string;
  product_slug: string;
  product_name: string;
  region_code: string;
  face_value_label: string;
  face_value_cents: number;
  price_cents: number;
  currency_code: string;
  payment_method: PaymentMethod;
  contact_phone: string | null;
  status: 'pending' | 'paid' | 'fulfilled' | 'cancelled';
  note: string | null;
  created_at: string;
  updated_at: string;
};
