-- =========================================================
-- Lentera Pariwisata — 0005 GRANTS
-- =========================================================
-- Proyek Supabase ini tidak memiliki default privileges untuk role API,
-- sehingga RLS tidak pernah tercapai (PostgREST mengembalikan
-- "permission denied for table ..."). Migrasi ini memberikan hak tabel
-- yang diperlukan; RLS tetap membatasi baris sesuai peran.

grant usage on schema public to anon, authenticated, service_role;

-- Service role (server actions / cron): akses penuh, melewati RLS.
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Admin yang login (authenticated): DML penuh, dibatasi kebijakan RLS.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Publik (anon): hanya katalog & pengaturan publik; RLS membatasi baris aktif.
grant select on table
  public.buses,
  public.bus_images,
  public.destinations,
  public.bus_destination_prices,
  public.app_settings,
  public.bank_accounts
to anon;

-- Fungsi helper RLS.
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_super_admin() to authenticated, service_role;

-- Tabel/sequence baru di masa depan mengikuti hak yang sama.
alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant all privileges on sequences to service_role;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
alter default privileges in schema public
  grant select on tables to anon;
