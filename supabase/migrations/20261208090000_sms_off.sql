-- SMS Off (decision 043): a client replied "OFF" to a promotional SMS and TNET tells us.
-- The client's SMS marketing consent becomes "no" (source 'sms_off'), audit-logged,
-- exactly like the unsubscribe link (sms_unsubscribe).

alter table public.client_consents drop constraint if exists client_consents_source_check;
alter table public.client_consents add constraint client_consents_source_check
  check (source in ('admin', 'booking_page', 'import', 'unsubscribe', 'client_request', 'sms_off'));

-- Which businesses: those whose approved sender title is p_sender. If no business has
-- that title (the shared default sender, e.g. "Visito"), or no sender is given, the
-- client opted out of that shared sender → every business that has this phone number.
-- Records a "no" unless the latest SMS consent is already "no". Returns how many
-- client records changed. Server only (the TNET webhook).
create or replace function public.sms_off(p_phone text, p_sender text default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_tenants uuid[];
  v_client record;
  v_count integer := 0;
begin
  if p_phone is null or p_phone !~ '^\+[1-9][0-9]{7,14}$' then return 0; end if;

  if p_sender is not null and btrim(p_sender) <> '' then
    select array_agg(tenant_id) into v_tenants from public.tenant_settings
     where sms_sender_status = 'approved' and lower(sms_sender_name) = lower(btrim(p_sender));
  end if;

  for v_client in
    select c.id, c.tenant_id from public.clients c
     where c.phone_e164 = p_phone
       and c.anonymized_at is null
       and (v_tenants is null or c.tenant_id = any (v_tenants))
  loop
    if coalesce((
      select x.granted from public.client_consents x
       where x.client_id = v_client.id and x.channel = 'sms'
       order by x.at desc limit 1
    ), true) then
      insert into public.client_consents (tenant_id, client_id, channel, granted, source)
      values (v_client.tenant_id, v_client.id, 'sms', false, 'sms_off');
      perform public.write_audit(v_client.tenant_id, 'consent.unsubscribed', 'client', v_client.id::text,
        '{"channel": "sms", "via": "sms_off"}');
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;

revoke all on function public.sms_off(text, text) from public, anon, authenticated;
grant execute on function public.sms_off(text, text) to service_role;
