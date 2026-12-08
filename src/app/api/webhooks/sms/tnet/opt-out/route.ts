import { verifyTnetWebhook } from "@/integrations/sms/providers/tnet";
import { serverEnv } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";
import { isObject, parseSmsOff } from "./parse";

// TNET "SMS Off" reports (decision 043): a client replied OFF to a promotional SMS.
// Address to register with TNET:
//   https://visito.ge/api/webhooks/sms/tnet/opt-out
// 1. Signed like the delivery reports (same secret, X-Webhook-Timestamp/-Signature),
//    checked on the raw body before parsing; unsigned or wrong → 401, nothing changes.
// 2. TNET's exact payload is not documented yet, so the phone number and the sender
//    title are taken from the usual field names (also one level down, e.g. data.phone).
// 3. sms_off records a "no" for SMS marketing consent (source sms_off), audit-logged.
//    Repeats are harmless: a "no" is recorded only once.
// 4. 200 only after the database accepted it; otherwise 500 and TNET retries.
// No phone numbers are logged; for an unreadable report only the field names are.
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();
  const ok = verifyTnetWebhook(
    raw,
    req.headers.get("x-webhook-timestamp"),
    req.headers.get("x-webhook-signature"),
    serverEnv().TNET_WEBHOOK_SECRET,
  );
  if (!ok) return new Response(null, { status: 401 });

  const off = parseSmsOff(raw);
  if (!off) {
    let keys = "not json";
    try {
      const b: unknown = JSON.parse(raw);
      keys = isObject(b) ? Object.keys(b).join(",") : typeof b;
    } catch {}
    console.error("tnet sms off: no phone number found; fields:", keys);
    return Response.json({ ignored: "no phone number" }, { status: 200 });
  }

  const { data, error } = await createAdminClient().rpc("sms_off", {
    p_phone: off.phone,
    p_sender: off.sender ?? undefined,
  });
  if (error) {
    console.error("tnet sms off: could not store", error.code);
    return new Response(null, { status: 500 });
  }
  return Response.json({ ok: true, changed: data ?? 0 });
}
