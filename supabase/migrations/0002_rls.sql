-- =========================================================
-- Lentera Pariwisata — 0002 RLS & STORAGE
-- =========================================================

-- ---------------------------------------------------------
-- Helper otorisasi
-- ---------------------------------------------------------
create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and is_active = true
      and role in ('admin', 'super_admin')
  );
$$;

create or replace function is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and is_active = true
      and role = 'super_admin'
  );
$$;

-- ---------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------
alter table profiles               enable row level security;
alter table buses                  enable row level security;
alter table bus_images             enable row level security;
alter table destinations           enable row level security;
alter table bus_destination_prices enable row level security;
alter table bookings               enable row level security;
alter table booking_items          enable row level security;
alter table booking_requests       enable row level security;
alter table app_settings           enable row level security;
alter table bank_accounts          enable row level security;
alter table booking_counters       enable row level security;
alter table lookup_attempts        enable row level security;
alter table audit_logs             enable row level security;

-- ---------------------------------------------------------
-- Kebijakan katalog publik
-- ---------------------------------------------------------
drop policy if exists "public read active buses" on buses;
create policy "public read active buses" on buses
  for select to anon, authenticated
  using (is_active = true);

drop policy if exists "admin manage buses" on buses;
create policy "admin manage buses" on buses
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read bus images" on bus_images;
create policy "public read bus images" on bus_images
  for select to anon, authenticated
  using (exists (
    select 1 from buses b where b.id = bus_images.bus_id and b.is_active = true
  ));

drop policy if exists "admin manage bus images" on bus_images;
create policy "admin manage bus images" on bus_images
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read active destinations" on destinations;
create policy "public read active destinations" on destinations
  for select to anon, authenticated
  using (is_active = true);

drop policy if exists "admin manage destinations" on destinations;
create policy "admin manage destinations" on destinations
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read prices" on bus_destination_prices;
create policy "public read prices" on bus_destination_prices
  for select to anon, authenticated
  using (exists (
    select 1
    from buses b
    join destinations d on d.id = bus_destination_prices.destination_id
    where b.id = bus_destination_prices.bus_id
      and b.is_active = true
      and d.is_active = true
  ));

drop policy if exists "admin manage prices" on bus_destination_prices;
create policy "admin manage prices" on bus_destination_prices
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- Pengaturan & rekening
-- ---------------------------------------------------------
drop policy if exists "public read settings" on app_settings;
create policy "public read settings" on app_settings
  for select to anon, authenticated using (true);

drop policy if exists "super admin manage settings" on app_settings;
create policy "super admin manage settings" on app_settings
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "public read active bank accounts" on bank_accounts;
create policy "public read active bank accounts" on bank_accounts
  for select to anon, authenticated using (is_active = true);

drop policy if exists "super admin manage bank accounts" on bank_accounts;
create policy "super admin manage bank accounts" on bank_accounts
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------
-- Profil
-- ---------------------------------------------------------
drop policy if exists "self or admin read profile" on profiles;
create policy "self or admin read profile" on profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "super admin manage profiles" on profiles;
create policy "super admin manage profiles" on profiles
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------
-- Pesanan: hanya admin untuk akses langsung.
-- Insert/update pelanggan melalui server action (service role).
-- ---------------------------------------------------------
drop policy if exists "admin read bookings" on bookings;
create policy "admin read bookings" on bookings
  for select to authenticated using (public.is_admin());

drop policy if exists "admin update bookings" on bookings;
create policy "admin update bookings" on bookings
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read booking items" on booking_items;
create policy "admin read booking items" on booking_items
  for select to authenticated using (public.is_admin());

drop policy if exists "admin update booking items" on booking_items;
create policy "admin update booking items" on booking_items
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read booking requests" on booking_requests;
create policy "admin read booking requests" on booking_requests
  for select to authenticated using (public.is_admin());

drop policy if exists "admin read audit logs" on audit_logs;
create policy "admin read audit logs" on audit_logs
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------
-- Storage
-- ---------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('bus-images', 'bus-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

drop policy if exists "public read bus images" on storage.objects;
create policy "public read bus images" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'bus-images');

drop policy if exists "admin write bus images" on storage.objects;
create policy "admin write bus images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'bus-images' and public.is_admin());

drop policy if exists "admin update bus images" on storage.objects;
create policy "admin update bus images" on storage.objects
  for update to authenticated
  using (bucket_id = 'bus-images' and public.is_admin());

drop policy if exists "admin delete bus images" on storage.objects;
create policy "admin delete bus images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'bus-images' and public.is_admin());
