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

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    
    const { data: { user }, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const denominationId = body?.denomination_id;
    const paymentMethod = body?.payment_method;
    
    // --- التنظيف (Sanitization) ---
    // تنظيف رقم الهاتف: يسمح بالأرقام وعلامة + فقط، بحد أقصى 20 حرفاً
    const rawPhone = typeof body?.contact_phone === "string" ? body.contact_phone : "";
    const sanitizedPhone = rawPhone.replace(/[^\d+]/g, "").slice(0, 20);
    
    // تنظيف الملاحظات: إزالة أي وسوم HTML محتملة
    const rawNote = typeof body?.note === "string" ? body.note : "";
    const sanitizedNote = rawNote.replace(/<[^>]*>?/gm, "").slice(0, 200);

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

    const originalCurrency = denom.currency_code;
    const paypalCurrency = originalCurrency === "AED" ? "USD" : originalCurrency;
    
    const { data: order, error: oErr } = await admin.from("orders").insert({
      user_id: user.id,
      denomination_id: denom.id,
      product_slug: (denom.product as any)?.slug ?? "",
      product_name: (denom.product as any)?.name ?? "",
      region_code: (denom.region as any)?.code ?? "",
      face_value_label: denom.face_value_label,
      face_value_cents: denom.face_value_cents,
      price_cents: denom.price_cents,
      currency_code: originalCurrency,
      payment_method: paymentMethod,
      contact_phone: sanitizedPhone, // استخدام الهاتف المنظف
      note: sanitizedNote,           // استخدام الملاحظة المنظفة
      status: "pending",
    }).select("id, status, created_at").single();
    
    if (oErr) throw oErr;

    return new Response(JSON.stringify({ order, paypalCurrency }), {
      status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});