import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const MAX_ATTEMPTS = 5;

function normalizePhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return "+" + digits;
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
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const phone = normalizePhone(rawPhone);
    if (!phone) {
      return new Response(
        JSON.stringify({ error: "Invalid phone number" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (!/^\d{4,8}$/.test(code)) {
      return new Response(
        JSON.stringify({ error: "الرجاء إدخال الكود الصحيح", invalid_code: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Latest unconsumed code for this phone.
    const { data: latest, error: qErr } = await supabase
      .from("otp_codes")
      .select("id, code, expires_at, consumed, attempts")
      .eq("phone", phone)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (qErr) throw qErr;

    if (!latest) {
      return new Response(
        JSON.stringify({ error: "الرجاء إدخال الكود الصحيح", invalid_code: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (latest.consumed) {
      return new Response(
        JSON.stringify({ error: "This code has already been used. Please request a new one.", expired: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (new Date(latest.expires_at).getTime() < Date.now()) {
      return new Response(
        JSON.stringify({ error: "Code expired. Please request a new one.", expired: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (latest.attempts >= MAX_ATTEMPTS) {
      return new Response(
        JSON.stringify({ error: "Too many attempts. Please request a new code.", expired: true }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (latest.code !== code) {
      // increment attempts
      await supabase
        .from("otp_codes")
        .update({ attempts: latest.attempts + 1 })
        .eq("id", latest.id);
      return new Response(
        JSON.stringify({ error: "الرجاء إدخال الكود الصحيح", invalid_code: true }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Success — mark consumed.
    await supabase.from("otp_codes").update({ consumed: true }).eq("id", latest.id);

    // Create / fetch a Supabase Auth user for this phone.
    // We treat the phone number as an email-style identity for passwordless users.
    const fakeEmail = `${phone.replace(/\+/g, "")}@phone.vortex.local`;
    const { data: existing, error: listErr } = await supabase.auth.admin.listUsers();
    if (listErr) throw listErr;
    let userId: string | undefined;
    for (const u of existing.users) {
      if (u.email === fakeEmail) {
        userId = u.id;
        break;
      }
    }
    if (!userId) {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: fakeEmail,
        email_confirm: true,
        user_metadata: { phone, provider: "phone" },
      });
      if (createErr) throw createErr;
      userId = created.user.id;
      // upsert profile
      await supabase.from("profiles").upsert({ id: userId, phone }, { onConflict: "id" });
    } else {
      await supabase.from("profiles").upsert({ id: userId, phone }, { onConflict: "id" });
    }

    // Issue a session token for the frontend.
    const { data: ticket, error: linkErr } = await supabase.auth.admin.generateLink({
      type: "magiclink",
      email: fakeEmail,
    });
    if (linkErr) throw linkErr;
    // ticket.properties.hashed_token is the one-time token; we exchange it client-side.
    return new Response(
      JSON.stringify({
        verified: true,
        user_id: userId,
        phone,
        hashed_token: ticket.properties?.hashed_token,
        redirect_to: ticket.properties?.redirect_to,
        email: fakeEmail,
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
