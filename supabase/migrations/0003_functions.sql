-- =========================================================
-- Lentera Pariwisata — 0003 FUNCTIONS & TRIGGERS
-- =========================================================

-- ---------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_buses_updated_at on buses;
create trigger trg_buses_updated_at
before update on buses
for each row execute function set_updated_at();

drop trigger if exists trg_destinations_updated_at on destinations;
create trigger trg_destinations_updated_at
before update on destinations
for each row execute function set_updated_at();

drop trigger if exists trg_prices_updated_at on bus_destination_prices;
create trigger trg_prices_updated_at
before update on bus_destination_prices
for each row execute function set_updated_at();

drop trigger if exists trg_bookings_updated_at on bookings;
create trigger trg_bookings_updated_at
before update on bookings
for each row execute function set_updated_at();

drop trigger if exists trg_settings_updated_at on app_settings;
create trigger trg_settings_updated_at
before update on app_settings
for each row execute function set_updated_at();

-- ---------------------------------------------------------
-- Profil otomatis untuk user Supabase Auth
-- ---------------------------------------------------------
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'admin'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

-- ---------------------------------------------------------
-- total_days header otomatis
-- ---------------------------------------------------------
create or replace function set_booking_total_days()
returns trigger
language plpgsql
as $$
begin
  new.total_days := (new.end_date - new.start_date) + 1;
  return new;
end $$;

drop trigger if exists trg_booking_total_days on bookings;
create trigger trg_booking_total_days
before insert or update of start_date, end_date on bookings
for each row execute function set_booking_total_days();

-- ---------------------------------------------------------
-- Snapshot item: tanggal, durasi, subtotal
-- ---------------------------------------------------------
create or replace function set_booking_item_snapshot()
returns trigger
language plpgsql
as $$
declare
  v_start date;
  v_end date;
begin
  select start_date, end_date into v_start, v_end
  from bookings where id = new.booking_id;

  new.start_date := v_start;
  new.end_date := v_end;
  new.total_days := (v_end - v_start) + 1;
  new.subtotal := new.price_per_day * new.total_days;
  return new;
end $$;

drop trigger if exists trg_booking_item_snapshot on booking_items;
create trigger trg_booking_item_snapshot
before insert or update of booking_id, price_per_day on booking_items
for each row execute function set_booking_item_snapshot();

-- ---------------------------------------------------------
-- Sinkronisasi tanggal item saat reschedule
-- ---------------------------------------------------------
create or replace function sync_booking_items_dates()
returns trigger
language plpgsql
as $$
begin
  if new.start_date <> old.start_date or new.end_date <> old.end_date then
    update booking_items
    set start_date = new.start_date,
        end_date = new.end_date,
        total_days = (new.end_date - new.start_date) + 1,
        subtotal = price_per_day * ((new.end_date - new.start_date) + 1)
    where booking_id = new.id and is_active = true;
  end if;
  return new;
end $$;

drop trigger if exists trg_sync_booking_items_dates on bookings;
create trigger trg_sync_booking_items_dates
after update of start_date, end_date on bookings
for each row execute function sync_booking_items_dates();

-- ---------------------------------------------------------
-- Nonaktifkan semua item saat booking dibatalkan
-- ---------------------------------------------------------
create or replace function sync_items_on_cancel()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    update booking_items set is_active = false where booking_id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists trg_sync_items_on_cancel on bookings;
create trigger trg_sync_items_on_cancel
after update of status on bookings
for each row execute function sync_items_on_cancel();

-- ---------------------------------------------------------
-- Hitung ulang total & DP
-- ---------------------------------------------------------
create or replace function recalculate_booking_totals(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric(14,2);
  v_pct int;
begin
  select coalesce(sum(subtotal), 0) into v_total
  from booking_items
  where booking_id = p_booking_id and is_active = true;

  select coalesce(dp_percentage, 30) into v_pct
  from bookings where id = p_booking_id;

  update bookings
  set total_price = v_total + extra_charge_amount,
      dp_amount = round((v_total + extra_charge_amount) * v_pct / 100.0, 2)
  where id = p_booking_id;
end $$;

revoke execute on function recalculate_booking_totals(uuid) from public, anon, authenticated;
grant execute on function recalculate_booking_totals(uuid) to service_role;

-- ---------------------------------------------------------
-- Pembuatan booking multi-bus (atomik)
-- ---------------------------------------------------------
create or replace function create_booking(payload jsonb)
returns table (booking_id uuid, booking_code text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking_id uuid;
  v_code text;
  v_dest uuid := (payload->>'destination_id')::uuid;
  v_start date := (payload->>'start_date')::date;
  v_end date := (payload->>'end_date')::date;
  v_days int;
  v_min_days int;
  v_bus record;
  v_price numeric(12,2);
  v_capacity int := 0;
  v_pax int := (payload->>'passenger_count')::int;
  v_pct int;
  v_due int;
begin
  if coalesce((payload->>'agreed_to_terms')::boolean, false) = false then
    raise exception 'TERMS_NOT_ACCEPTED';
  end if;

  if jsonb_array_length(coalesce(payload->'items', '[]'::jsonb)) = 0 then
    raise exception 'NO_ITEMS';
  end if;

  if v_start < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'START_DATE_IN_PAST';
  end if;

  select min_days into v_min_days
  from destinations
  where id = v_dest and is_active = true;

  if v_min_days is null then
    raise exception 'DESTINATION_INVALID';
  end if;

  v_days := (v_end - v_start) + 1;
  if v_days < v_min_days then
    raise exception 'MIN_DAYS_NOT_MET';
  end if;

  select dp_percentage, dp_due_hours into v_pct, v_due
  from app_settings where id = 1;

  v_pct := coalesce(v_pct, 30);
  v_due := coalesce(v_due, 24);
  v_code := next_booking_code();

  insert into bookings (
    booking_code, destination_id, start_date, end_date, total_days,
    customer_name, customer_phone, customer_email, institution_name,
    passenger_count, pickup_location, pickup_time, dp_percentage,
    payment_type, payment_method, agreed_to_terms, terms_version,
    terms_accepted_at, privacy_accepted_at, dp_due_at, status
  ) values (
    v_code, v_dest, v_start, v_end, v_days,
    payload->>'customer_name', payload->>'customer_phone', payload->>'customer_email',
    nullif(payload->>'institution_name', ''),
    v_pax, payload->>'pickup_location', nullif(payload->>'pickup_time', '')::time,
    v_pct,
    (payload->>'payment_type')::payment_type,
    (payload->>'payment_method')::payment_method,
    true, coalesce(payload->>'terms_version', '1.1'),
    now(), now(),
    now() + (v_due || ' hours')::interval,
    'pending'
  ) returning id into v_booking_id;

  for v_bus in
    select (value->>'bus_id')::uuid as bus_id
    from jsonb_array_elements(payload->'items')
  loop
    select price_per_day into v_price
    from bus_destination_prices
    where bus_id = v_bus.bus_id and destination_id = v_dest;

    if v_price is null then
      raise exception 'PRICE_NOT_FOUND';
    end if;

    if not exists (
      select 1 from buses
      where id = v_bus.bus_id
        and is_active = true
        and operational_status <> 'maintenance'
    ) then
      raise exception 'BUS_UNAVAILABLE';
    end if;

    insert into booking_items (booking_id, bus_id, price_per_day)
    values (v_booking_id, v_bus.bus_id, v_price);
  end loop;

  select coalesce(sum(capacity), 0) into v_capacity
  from buses
  where id in (
    select (value->>'bus_id')::uuid from jsonb_array_elements(payload->'items')
  );

  if v_pax > v_capacity then
    raise exception 'CAPACITY_EXCEEDED';
  end if;

  perform recalculate_booking_totals(v_booking_id);

  return query select v_booking_id, v_code;
end $$;

revoke execute on function create_booking(jsonb) from public, anon, authenticated;
grant execute on function create_booking(jsonb) to service_role;
