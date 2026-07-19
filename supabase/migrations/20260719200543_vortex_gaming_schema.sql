/*
# Vortex Gaming Shop — initial schema

## Summary
Creates the full data model for a dark-themed gaming e-commerce site selling
digital gift cards (Steam, PlayStation, PlayStation Plus) across three regions
(Saudi Arabia, UAE, USA) with phone OTP (WhatsApp) + Google OAuth login and
three payment methods (InstaPay, Vodafone Cash, PayPal).

## Tables
1. `products` — the 3 sellable gift-card products (catalog, public read).
2. `regions` — SA / AE / US with currency + phone code (catalog, public read).
3. `denominations` — purchasable face values per product per region with price
   in local currency (catalog, public read).
4. `profiles` — extra info for an auth.users account (full name, phone, avatar).
5. `orders` — a purchase: user, denomination, payment method, status.
   Owner-scoped (user_id defaults to auth.uid()).
6. `otp_codes` — one-time codes issued for WhatsApp phone verification.
   Service-role only (no anon/authenticated policies) — written/read exclusively
   by edge functions using the service role key.
7. `otp_rate_limits` — per-phone resend throttle (send_count, next_allowed_at).
   Service-role only.

## Security (RLS)
- products, regions, denominations: SELECT open to anon + authenticated (public
  catalog). No frontend writes.
- profiles: owner-scoped CRUD (auth.uid() = id).
- orders: owner-scoped CRUD (auth.uid() = user_id); user_id defaults to
  auth.uid() so inserts that omit it still satisfy WITH CHECK.
- otp_codes, otp_rate_limits: RLS enabled with NO policies → locked from
  anon/authenticated. Only the service role (edge functions) can read/write.

## Notes
- OTP resend throttle is enforced server-side in the send-otp edge function
  using otp_rate_limits (30s → 60s → 90s ... = 30 * send_count seconds).
- Orders denormalize product_slug, region_code, face_value_label, price, and
  currency so historical orders stay readable even if the catalog changes.
*/

-- ---------- products ----------
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  logo_key text NOT NULL,            -- 'steam' | 'playstation' | 'playstation-plus'
  accent text NOT NULL,              -- neon hex used in UI
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_read_products" ON products;
CREATE POLICY "public_read_products" ON products FOR SELECT
  TO anon, authenticated USING (true);

-- ---------- regions ----------
CREATE TABLE IF NOT EXISTS regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,         -- 'SA' | 'AE' | 'US'
  name text NOT NULL,
  flag_emoji text NOT NULL,
  currency_code text NOT NULL,       -- 'SAR' | 'AED' | 'USD'
  currency_symbol text NOT NULL,
  phone_code text NOT NULL,          -- '+966' | '+971' | '+1'
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_read_regions" ON regions;
CREATE POLICY "public_read_regions" ON regions FOR SELECT
  TO anon, authenticated USING (true);

-- ---------- denominations ----------
CREATE TABLE IF NOT EXISTS denominations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  region_id uuid NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  face_value_label text NOT NULL,
  face_value_cents int NOT NULL,
  price_cents int NOT NULL,
  currency_code text NOT NULL,
  sku text,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, region_id, face_value_cents)
);
ALTER TABLE denominations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_read_denominations" ON denominations;
CREATE POLICY "public_read_denominations" ON denominations FOR SELECT
  TO anon, authenticated USING (true);
CREATE INDEX IF NOT EXISTS idx_denominations_lookup
  ON denominations (product_id, region_id, active);

-- ---------- profiles ----------
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text UNIQUE,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "delete_own_profile" ON profiles;
CREATE POLICY "delete_own_profile" ON profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- ---------- orders ----------
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  denomination_id uuid NOT NULL REFERENCES denominations(id) ON DELETE RESTRICT,
  product_slug text NOT NULL,
  product_name text NOT NULL,
  region_code text NOT NULL,
  face_value_label text NOT NULL,
  face_value_cents int NOT NULL,
  price_cents int NOT NULL,
  currency_code text NOT NULL,
  payment_method text NOT NULL,      -- 'instapay' | 'vodafone' | 'paypal'
  contact_phone text,
  status text NOT NULL DEFAULT 'pending',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "select_own_orders" ON orders;
CREATE POLICY "select_own_orders" ON orders FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_orders" ON orders;
CREATE POLICY "insert_own_orders" ON orders FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_orders" ON orders;
CREATE POLICY "update_own_orders" ON orders FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_orders" ON orders;
CREATE POLICY "delete_own_orders" ON orders FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders (user_id, created_at DESC);

-- ---------- otp_codes (service-role only) ----------
CREATE TABLE IF NOT EXISTS otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  code text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed boolean NOT NULL DEFAULT false,
  attempts int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE otp_codes ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_otp_codes_phone
  ON otp_codes (phone, created_at DESC);

-- ---------- otp_rate_limits (service-role only) ----------
CREATE TABLE IF NOT EXISTS otp_rate_limits (
  phone text PRIMARY KEY,
  send_count int NOT NULL DEFAULT 0,
  last_sent_at timestamptz NOT NULL DEFAULT now(),
  next_allowed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE otp_rate_limits ENABLE ROW LEVEL SECURITY;

-- ---------- seed: products ----------
INSERT INTO products (slug, name, tagline, description, logo_key, accent, sort_order) VALUES
  ('steam', 'Steam Wallet', 'Top up your Steam balance', 'Redeemable Steam wallet codes for games, DLC, and in-game items on the Steam store.', 'steam', '#1b9dff', 1),
  ('playstation', 'PlayStation Gift Card', 'PSN wallet credit', 'PlayStation Network wallet top-up for PS4 & PS5 games, add-ons, and subscriptions.', 'playstation', '#0070d1', 2),
  ('playstation-plus', 'PlayStation Plus', 'Online play + monthly games', 'PS Plus membership unlocks online multiplayer, monthly game library, and exclusive discounts.', 'playstation-plus', '#1f8fff', 3)
ON CONFLICT (slug) DO NOTHING;

-- ---------- seed: regions ----------
INSERT INTO regions (code, name, flag_emoji, currency_code, currency_symbol, phone_code, sort_order) VALUES
  ('SA', 'Saudi Arabia', '🇸🇦', 'SAR', 'ر.س', '+966', 1),
  ('AE', 'UAE', '🇦🇪', 'AED', 'د.إ', '+971', 2),
  ('US', 'USA', '🇺🇸', 'USD', '$', '+1', 3)
ON CONFLICT (code) DO NOTHING;

-- ---------- seed: denominations ----------
-- Steam — US
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('Steam Wallet $20', 2000, 2000, 1),
    ('Steam Wallet $50', 5000, 5000, 2),
    ('Steam Wallet $100', 10000, 10000, 3)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'steam' AND r.code = 'US'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- Steam — SA
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('Steam Wallet 75 SAR', 7500, 7500, 1),
    ('Steam Wallet 188 SAR', 18800, 18800, 2),
    ('Steam Wallet 376 SAR', 37600, 37600, 3)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'steam' AND r.code = 'SA'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- Steam — AE
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('Steam Wallet 75 AED', 7500, 7500, 1),
    ('Steam Wallet 188 AED', 18800, 18800, 2),
    ('Steam Wallet 376 AED', 37600, 37600, 3)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'steam' AND r.code = 'AE'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- PlayStation (PSN wallet) — US
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('PSN Wallet $10', 1000, 1000, 1),
    ('PSN Wallet $25', 2500, 2500, 2),
    ('PSN Wallet $50', 5000, 5000, 3)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'playstation' AND r.code = 'US'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- PlayStation — SA
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('PSN Wallet 40 SAR', 4000, 4000, 1),
    ('PSN Wallet 100 SAR', 10000, 10000, 2),
    ('PSN Wallet 200 SAR', 20000, 20000, 3)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'playstation' AND r.code = 'SA'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- PlayStation — AE
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('PSN Wallet 40 AED', 4000, 4000, 1),
    ('PSN Wallet 100 AED', 10000, 10000, 2),
    ('PSN Wallet 200 AED', 20000, 20000, 3)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'playstation' AND r.code = 'AE'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- PlayStation Plus — US
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('PS Plus Essential — 3 Months', 2500, 2500, 1),
    ('PS Plus Essential — 12 Months', 6000, 6000, 2)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'playstation-plus' AND r.code = 'US'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- PlayStation Plus — SA
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('PS Plus Essential — 3 Months', 13000, 13000, 1),
    ('PS Plus Essential — 12 Months', 32000, 32000, 2)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'playstation-plus' AND r.code = 'SA'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;

-- PlayStation Plus — AE
INSERT INTO denominations (product_id, region_id, face_value_label, face_value_cents, price_cents, currency_code, sort_order)
SELECT p.id, r.id, x.lbl, x.face, x.price, r.currency_code, x.ord
FROM products p, regions r,
  (VALUES
    ('PS Plus Essential — 3 Months', 13000, 13000, 1),
    ('PS Plus Essential — 12 Months', 32000, 32000, 2)
  ) AS x(lbl, face, price, ord)
WHERE p.slug = 'playstation-plus' AND r.code = 'AE'
ON CONFLICT (product_id, region_id, face_value_cents) DO NOTHING;
