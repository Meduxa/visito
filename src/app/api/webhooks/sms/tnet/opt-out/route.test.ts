import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

// TNET "SMS Off" endpoint (decision 043): signature first, then one sms_off call
// with the client's phone in E.164 and the sender title, if TNET sends one.
const rpc = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));
vi.mock("@/lib/server-env", () => ({ serverEnv: () => ({ TNET_WEBHOOK_SECRET: SECRET }) }));

const SECRET = "e".repeat(64);
const { POST } = await import("./route");
const { parseSmsOff } = await import("./parse");

function request(body: string, opts: { secret?: string; ts?: number } = {}) {
  const ts = String(opts.ts ?? Math.floor(Date.now() / 1000));
  const sig = `v1=${createHmac("sha256", opts.secret ?? SECRET)
    .update(`${ts}.${body}`)
    .digest("hex")}`;
  return new Request("https://visito.ge/api/webhooks/sms/tnet/opt-out", {
    method: "POST",
    headers: { "content-type": "application/json", "x-webhook-timestamp": ts, "x-webhook-signature": sig },
    body,
  });
}

beforeEach(() => {
  rpc.mockReset();
  rpc.mockResolvedValue({ data: 1, error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("parseSmsOff", () => {
  it("reads the phone and sender from common field names, normalised to E.164", () => {
    expect(parseSmsOff(JSON.stringify({ phone_number: "995555123456", sender: "Orchidea" }))).toEqual({
      phone: "+995555123456",
      sender: "Orchidea",
    });
    expect(parseSmsOff(JSON.stringify({ MSISDN: "555 12 34 56" }))).toEqual({
      phone: "+995555123456",
      sender: null,
    });
    expect(parseSmsOff(JSON.stringify({ data: { phone: 995555123456, title: "Visito" } }))).toEqual({
      phone: "+995555123456",
      sender: "Visito",
    });
  });

  it("no valid phone → null", () => {
    expect(parseSmsOff("not json")).toBeNull();
    expect(parseSmsOff(JSON.stringify({ phone: "123" }))).toBeNull();
    expect(parseSmsOff(JSON.stringify(["995555123456"]))).toBeNull();
  });
});

describe("POST /api/webhooks/sms/tnet/opt-out", () => {
  it("a signed report withdraws SMS marketing consent for that phone", async () => {
    const res = await POST(request(JSON.stringify({ phone_number: "995555123456", sender: "Visito" })));
    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("sms_off", { p_phone: "+995555123456", p_sender: "Visito" });
  });

  it("unsigned, wrongly signed or stale reports are refused and change nothing", async () => {
    const body = JSON.stringify({ phone_number: "995555123456" });
    const plain = new Request("https://visito.ge/api/webhooks/sms/tnet/opt-out", { method: "POST", body });
    expect((await POST(plain)).status).toBe(401);
    expect((await POST(request(body, { secret: "x".repeat(64) }))).status).toBe(401);
    expect((await POST(request(body, { ts: Math.floor(Date.now() / 1000) - 3600 }))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("a signed report without a phone number is acknowledged, changes nothing and logs only field names", async () => {
    const res = await POST(request(JSON.stringify({ event: "off", id: 7 })));
    expect(res.status).toBe(200);
    expect(rpc).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith("tnet sms off: no phone number found; fields:", "event,id");
  });

  it("a database error → 500 so TNET retries", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "XX000" } });
    expect((await POST(request(JSON.stringify({ phone: "+995555123456" })))).status).toBe(500);
  });
});
