import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WHATSAPP_TOKEN = Deno.env.get("WHATSAPP_TOKEN") ?? "";
const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") ?? "";

// Throttle: 30s, then 60s, 90s, ... = 30 * send_count
const BASE_THROTTLE_SECONDS = 30;
const CODE_TTL_SECONDS = 5 * 60;
const CODE_LEN = 6;

function makeCode(len: number): string {
  let out = "";
  const digits = "0123456789";
  for (let i = 0; i < len; i++) {
    out += digits[Math.floor(Math.random() * digits.length)];
  }
  return out;
}

function normalizePhone(input: string): string | null {
  // accept +<digits> or plain digits; ensure leading +
  const digits = input.replace(/[^\d]/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return "+" + digits;
}

async function sendWhatsApp(phone: string, code: string): Promise<void> {
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    // Dev mode: print to logs so the OTP flow works end-to-end without keys.
    console.log(`[send-otp] DEV MODE — no WhatsApp creds. OTP for ${phone}: ${code}`);
    return;
  }
  const url = `https://graph.facebook.com/v20.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const body = {
    messaging_product: "whatsapp",
    to: phone.replace("+", ""),
    type: "template",
    template: {
      name: "otp_code",
      language: { code: "en_US" },
      components: [
        {
          type: "body",
          parameters: [{ type: "text", text: code }],
        },
      ],
    },
  };
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`WhatsApp API error ${res.status}: ${text}`);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const rawPhone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const phone = normalizePhone(rawPhone);
    if (!phone) {
      return new Response(
        JSON.stringify({ error: "Invalid phone number" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Enforce resend throttle.
    const { data: limit } = await supabase
      .from("otp_rate_limits")
      .select("send_count, next_allowed_at")
      .eq("phone", phone)
      .maybeSingle();

    const now = new Date();
    if (limit) {
      const nextAllowed = new Date(limit.next_allowed_at);
      if (nextAllowed.getTime() > now.getTime()) {
        const waitSec = Math.ceil((nextAllowed.getTime() - now.getTime()) / 1000);
        return new Response(
          JSON.stringify({
            error: "Please wait before requesting another code",
            retry_after: waitSec,
          }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    // Generate + persist code.
    const code = makeCode(CODE_LEN);
    const expiresAt = new Date(now.getTime() + CODE_TTL_SECONDS * 1000).toISOString();
    const { error: insertErr } = await supabase.from("otp_codes").insert({
      phone,
      code,
      expires_at: expiresAt,
    });
    if (insertErr) throw insertErr;

    // Update throttle row.
    const nextCount = (limit?.send_count ?? 0) + 1;
    const nextAllowedAt = new Date(now.getTime() + BASE_THROTTLE_SECONDS * nextCount * 1000).toISOString();
    const { error: upsertErr } = await supabase
      .from("otp_rate_limits")
      .upsert(
        { phone, send_count: nextCount, last_sent_at: now.toISOString(), next_allowed_at: nextAllowedAt },
        { onConflict: "phone" },
      );
    if (upsertErr) throw upsertErr;

    await sendWhatsApp(phone, code);

    return new Response(
      JSON.stringify({
        sent: true,
        dev_code: WHATSAPP_TOKEN ? undefined : code,
        retry_after: BASE_THROTTLE_SECONDS * nextCount,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
