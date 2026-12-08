import { normalizePhone } from "@/lib/phone";

// Reads TNET "SMS Off" reports (decision 043). TNET's exact payload is not documented
// yet, so the phone and sender title come from the usual field names, also one level down.
const PHONE_KEYS = ["phone_number", "phone", "msisdn", "number", "subscriber", "recipient", "from", "to"];
const SENDER_KEYS = ["sender", "sender_title", "sender_name", "title", "alpha_name", "originator", "brand"];

export type Json = Record<string, unknown>;
export const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

function pick(o: Json, keys: string[]): string | null {
  const lower = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]));
  for (const k of keys) {
    const v = lower[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  for (const v of Object.values(o)) {
    if (isObject(v)) {
      const inner = pick(v, keys);
      if (inner) return inner;
    }
  }
  return null;
}

/** Phone (E.164) and sender title from a TNET SMS Off report; null when there is no valid phone. */
export function parseSmsOff(raw: string): { phone: string; sender: string | null } | null {
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(body)) return null;
  const rawPhone = pick(body, PHONE_KEYS);
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  return phone ? { phone, sender: pick(body, SENDER_KEYS) } : null;
}
