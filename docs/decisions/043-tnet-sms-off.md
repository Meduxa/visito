# 043 — TNET "SMS Off": a reply "OFF" withdraws SMS marketing consent

**Context.** TNET (2026-12-08) offered a second callback address for "SMS Off": a recipient replies OFF to a promotional SMS, and the reply reaches TNET, not Visito. Without the callback, the client would still have "yes" in Visito. That is wrong under the personal data law, where withdrawing consent must work at once. TNET's payload format is not documented yet.

**Decision.**
- **Endpoint:** `POST /api/webhooks/sms/tnet/opt-out`. Register it with TNET together with the delivery-report address.
- **Signature:** the same as delivery reports (`TNET_WEBHOOK_SECRET`, HMAC over `timestamp.rawBody`), checked before parsing. If TNET signs differently, change only the check.
- **Reading the report** (`opt-out/parse.ts`): the phone is taken from the usual field names (`phone_number`, `phone`, `msisdn`, …, also one level down) and normalised to E.164. The sender title is read the same way, if it is there. A signed report without a valid phone gets 200, changes nothing, and logs only its field names, so the format can be seen without logging phone numbers.
- **`sms_off(phone, sender)`** (server only) records SMS consent "no" with source `sms_off`, audit `consent.unsubscribed`, and skips clients whose latest consent is already "no".
  - If the sender title is a business's approved title, only that business's client changes.
  - If the title is the shared one ("Visito") or missing, every business with that phone changes, because the person said no to that sender.

**Consequences.**
- Opt-outs are recorded right away, the same as the unsubscribe link.
- Once TNET sends the real format, check the logs or a test report, and adjust `parse.ts` if the fields differ.
- Service SMS (reminders) are not affected. If TNET itself blocks all SMS from that sender to the number, that is TNET's side.
- Tests: `opt-out/route.test.ts` (6, no network) and `rls_phase5` (server-only, business vs shared sender, once only).
