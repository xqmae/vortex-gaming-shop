# Vortex Gaming Shop

A full-stack, dark-themed gaming e-commerce site selling **digital gift cards** —
Steam Wallet, PlayStation Network, and PlayStation Plus — across three regions
(Saudi Arabia 🇸🇦, UAE 🇦🇪, USA 🇺🇸) with Google OAuth + WhatsApp OTP login
and three payment methods (InstaPay, Vodafone Cash, PayPal).

## Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + lucide-react
- **Backend:** Supabase (PostgreSQL + Auth + Edge Functions in Deno)
- **Auth:** Supabase Auth — Google OAuth (provider) + phone OTP via WhatsApp Business API
- **Payments:** Method selection is fully wired; gateway integration is stubbed at the
  order-creation step (see "Going live with payments" below)

## Features

- Dark gaming UI with neon accents, custom Orbitron display font, animated cards
- Homepage with 3 product cards (Steam, PlayStation, PlayStation Plus)
- Region selector (SA / AE / US) with flag emojis + currency-aware pricing
- Denomination picker per product × region (24 seeded SKUs)
- Auth modal:
  - **Continue with Google** → real Google OAuth via Supabase
  - **WhatsApp OTP** → server issues a 6-digit code, sends via WhatsApp Business API,
    client verifies. Wrong code shows `الرجاء إدخال الكود الصحيح`.
  - **Resend throttle:** disabled 30s after first send, then 30s more each resend
    (30s → 60s → 90s …), with a live countdown. Enforced server-side.
- Payment method selector (InstaPay, Vodafone Cash, PayPal) in a responsive grid
- Order summary + confirmation screen with order ID
- Fully responsive: mobile, tablet, laptop — no overlapping elements

## Project structure

```
src/
  App.tsx                      # state machine: home → region → denom → auth → pay → done
  main.tsx
  index.css                    # Tailwind + custom component classes
  types.ts                     # shared TS types
  context/AuthContext.tsx      # Supabase session provider + useAuth hook
  lib/
    supabase.ts                # Supabase client singleton
    api.ts                     # catalog fetch, send/verify OTP, Google OAuth, createOrder
  components/
    Header.tsx  Hero.tsx  Footer.tsx
    ProductCard.tsx  RegionSelector.tsx  DenominationPicker.tsx
    PaymentSelector.tsx  OrderConfirmation.tsx
    AuthModal.tsx              # Google + WhatsApp OTP UI with countdown
    BrandLogos.tsx             # inline SVG logos (Steam, PS, PS+, Google, payments, WhatsApp)

supabase/functions/
  send-otp/index.ts            # POST { phone } → issues + sends 6-digit code (throttled)
  verify-otp/index.ts          # POST { phone, code } → verifies, creates auth user, returns session token
  create-order/index.ts        # POST (authed) { denomination_id, payment_method } → inserts order
```

## Database schema

Applied via Supabase migration. Tables:

| Table | Purpose | RLS |
|---|---|---|
| `products` | 3 gift-card products | public SELECT (anon + authenticated) |
| `regions` | SA / AE / US with currency + phone code | public SELECT |
| `denominations` | purchasable face values per product × region | public SELECT |
| `profiles` | user display info (phone, avatar) | owner-scoped CRUD |
| `orders` | purchase records | owner-scoped CRUD (`user_id` defaults to `auth.uid()`) |
| `otp_codes` | issued OTP codes | **service-role only** (no anon/auth policies) |
| `otp_rate_limits` | per-phone resend throttle | **service-role only** |

## Local development

The dev server runs automatically in Bolt. To run locally outside Bolt:

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build
npm run typecheck
```

`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are already in `.env`.

---

## API keys & setup you need to complete for LIVE usage

The app runs end-to-end in **demo mode** out of the box — OTP codes are printed to
the edge function logs (and surfaced in the UI) instead of being sent via WhatsApp,
and orders are created with `status = 'pending'` without charging a real gateway.
To make each piece live, configure the keys below.

### 1. Google OAuth

Google login uses Supabase's built-in Google provider. No code changes needed.

1. Go to [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add your Supabase auth callback URL to **Authorized redirect URIs**:
   `https://<your-supabase-project>.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and **Client Secret**.
5. In Supabase Dashboard → **Authentication → Providers → Google**:
   - Enable Google
   - Paste the Client ID + Client Secret
   - Save

> No `.env` changes required on the frontend — Supabase handles the OAuth dance
> server-side and returns a session to the app via the redirect.

### 2. WhatsApp OTP (WhatsApp Business Cloud API)

The `send-otp` edge function reads these from Supabase edge secrets. If they are
**not set**, the function runs in demo mode (logs the code + returns it in the
response so the UI can show it).

Required secrets (set via Supabase Dashboard → **Edge Functions → Secrets**, or
`mcp__supabase__list_edge_function_secrets` to check what's already configured):

| Secret name | Where to get it |
|---|---|
| `WHATSAPP_TOKEN` | Meta Business Suite → WhatsApp Manager → your app's **permanent access token** |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Manager → your **Phone Number ID** |

Setup steps:

1. Create a **Meta for Developers** business app with the WhatsApp product.
2. Add a recipient phone number and complete the test-number / verification flow.
3. Create a WhatsApp **message template** named `otp_code` with language `en_US`
   and a body parameter `{{1}}` for the code. Submit it for approval (takes minutes).
   The edge function already calls this template — see
   `supabase/functions/send-otp/index.ts`.
4. Set the two secrets above in Supabase Edge Functions secrets.

> **Twilio alternative:** the function is structured to swap in Twilio's WhatsApp
> API instead — replace the `sendWhatsApp()` body with a Twilio API call and store
> `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` as secrets.

### 3. Payment gateways

The app currently records the chosen method and creates an order with
`status = 'pending'`. To actually charge a customer, integrate a gateway for each
method and update `create-order` (or add a new `confirm-payment` edge function)
to mark `orders.status = 'paid'` after webhook confirmation.

| Method | Recommended gateway | Secrets to set |
|---|---|---|
| InstaPay | Your bank's InstaPay merchant API / manual reconciliation | (provider-specific) |
| Vodafone Cash | Vodafone Cash merchant API (Egypt) | `VODAFONE_MERCHANT_ID`, `VODAFONE_API_KEY` |
| PayPal | [PayPal REST API](https://developer.paypal.com/api/rest/) | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` |

For PayPal, the cleanest path is the PayPal JS SDK on the frontend to capture an
order ID, then verify it server-side in an edge function before flipping the
Supabase order to `paid`. For InstaPay / Vodafone Cash, the common pattern is:
show the merchant's handle/number in the UI, let the user transfer, then verify
via a reconciliation webhook or manual admin action.

### 4. Supabase Auth settings (Dashboard)

- **Authentication → Sign In / Providers:** enable **Google** (after step 1).
- **Authentication → URL configuration:** set the Site URL to your production origin
  and add `http://localhost:5173` to Redirect URLs for local dev.
- Email confirmation stays **OFF** (phone users are auto-confirmed server-side).

---

## Environment variables reference

### Frontend (`.env` — already set by Bolt)

| Var | Notes |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon public key |

### Edge function secrets (set in Supabase Dashboard → Edge Functions → Secrets)

| Secret | Required for | Default behavior if missing |
|---|---|---|
| `WHATSAPP_TOKEN` | live OTP delivery | demo mode (code logged + shown in UI) |
| `WHATSAPP_PHONE_NUMBER_ID` | live OTP delivery | demo mode |
| `PAYPAL_CLIENT_ID` | live PayPal | payment step records method only |
| `PAYPAL_CLIENT_SECRET` | live PayPal | payment step records method only |
| `VODAFONE_MERCHANT_ID` | live Vodafone Cash | payment step records method only |
| `VODAFONE_API_KEY` | live Vodafone Cash | payment step records method only |

> Supabase's own `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and
> `SUPABASE_DB_URL` are pre-populated in the hosted environment and used by the
> edge functions automatically — do not set them manually.

---

## Extending

- **Add a product:** insert a row in `products` + denominations per region. The UI
  renders all products from the catalog dynamically.
- **Add a region:** insert into `regions` + seed denominations.
- **Add a payment method:** add it to the `methods` array in
  `src/components/PaymentSelector.tsx`, add a logo to `BrandLogos.tsx`, and add
  its id to `VALID_METHODS` in `supabase/functions/create-order/index.ts`.
