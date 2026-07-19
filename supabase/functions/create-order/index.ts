import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const VALID_METHODS = ["instapay", "vodafone", "paypal"];
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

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
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the caller's JWT and extract their user id.
    const userClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const denominationId = typeof body?.denomination_id === "string" ? body.denomination_id : null;
    const paymentMethod = typeof body?.payment_method === "string" ? body.payment_method : null;
    const contactPhone = typeof body?.contact_phone === "string" ? body.contact_phone : null;
    const note = typeof body?.note === "string" ? body.note : null;
    if (!denominationId || !paymentMethod) {
      return new Response(JSON.stringify({ error: "denomination_id and payment_method are required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!VALID_METHODS.includes(paymentMethod)) {
      return new Response(JSON.stringify({ error: "Invalid payment method" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Service-role client for catalog read + order insert.
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

    const { data: denom, error: dErr } = await admin
      .from("denominations")
      .select(`
        id, face_value_label, face_value_cents, price_cents, currency_code,
        product:products(slug, name),
        region:regions(code)
      `)
      .eq("id", denominationId)
      .eq("active", true)
      .maybeSingle();
    if (dErr) throw dErr;
    if (!denom) {
      return new Response(JSON.stringify({ error: "Denomination not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const productSlug = denom.product?.slug ?? "";
    const productName = denom.product?.name ?? "";
    const regionCode = denom.region?.code ?? "";

    const { data: order, error: oErr } = await admin.from("orders").insert({
      user_id: user.id,
      denomination_id: denom.id,
      product_slug: productSlug,
      product_name: productName,
      region_code: regionCode,
      face_value_label: denom.face_value_label,
      face_value_cents: denom.face_value_cents,
      price_cents: denom.price_cents,
      currency_code: denom.currency_code,
      payment_method: paymentMethod,
      contact_phone: contactPhone,
      note,
      status: "pending",
    }).select("id, status, created_at").single();
    if (oErr) throw oErr;

    return new Response(JSON.stringify({ order }), {
      status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
