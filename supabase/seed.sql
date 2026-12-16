-- =========================================================
-- Lentera Pariwisata — SEED DATA
-- Jalankan setelah semua migrasi.
-- Placeholder [ISI: ...] wajib diganti sebelum produksi.
-- =========================================================

-- ---------------------------------------------------------
-- Pengaturan
-- ---------------------------------------------------------
update app_settings
set company_name     = 'PO Bus Lentera Pariwisata',
    legal_name       = 'PT. Lentera Sejahtera',
    address          = 'Jl. Ciremai Raya No.10, Karang Tengah, Tangernag',
    phone            = '0821-3022-9780',
    whatsapp         = '0821-3022-9780',
    email            = 'lentera.office@gmail.com',
    logo_url         = null,
    qris_image_url   = null,
    terms_version    = '1.1',
    dp_percentage    = 30,
    dp_due_hours     = 24,
    refund_sla_days  = 7
where id = 1;

-- ---------------------------------------------------------
-- Tujuan
-- ---------------------------------------------------------
insert into destinations (id, city_name, slug, province, description, min_days)
values
  ('11111111-1111-4111-8111-111111111101', 'Dalam Kota Tangerang', 'dalam-kota-tangerang', 'Banten', 'Rute dalam kota Tangerang dan sekitarnya.', 1),
  ('11111111-1111-4111-8111-111111111102', 'Bandung', 'bandung', 'Jawa Barat', 'Rute Tangerang - Bandung dan sekitarnya.', 2),
  ('11111111-1111-4111-8111-111111111103', 'Puncak / Bogor', 'puncak-bogor', 'Jawa Barat', 'Rute wisata Puncak dan Bogor.', 1),
  ('11111111-1111-4111-8111-111111111104', 'Yogyakarta', 'yogyakarta', 'DI Yogyakarta', 'Rute Tangerang - Yogyakarta.', 3),
  ('11111111-1111-4111-8111-111111111105', 'Bali', 'bali', 'Bali', 'Rute Tangerang - Bali via darat dan feri.', 4)
on conflict (id) do nothing;

-- ---------------------------------------------------------
-- Armada
-- ---------------------------------------------------------
insert into buses (id, name, slug, plate_number, bus_type, capacity, facilities, description)
values
  (
    '22222222-2222-4222-8222-222222222201',
    'Lentera 01 — Jetbus 5 HDD',
    'lentera-01-jetbus-5-hdd',
    'B 7123 TAA',
    'Jetbus 5 HDD',
    50,
    '["AC","Toilet","Smoking Area","Wi-Fi","Karaoke","Bantal/Selimut","Reclining Seat","USB Charger"]'::jsonb,
    'Unit premium untuk perjalanan jauh dengan kabin luas dan toilet.'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Lentera 02 — Jetbus 3+',
    'lentera-02-jetbus-3',
    'B 7456 TAA',
    'Jetbus 3+',
    45,
    '["AC","Wi-Fi","Karaoke","Bantal/Selimut","Reclining Seat","USB Charger"]'::jsonb,
    'Unit nyaman untuk rombongan menengah.'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'Lentera 03 — Medium Bus',
    'lentera-03-medium-bus',
    'B 7890 TAA',
    'Medium Bus',
    35,
    '["AC","Reclining Seat","USB Charger","TV"]'::jsonb,
    'Unit lincah untuk dalam kota dan rombongan kecil.'
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    'Lentera 04 — Double Decker',
    'lentera-04-double-decker',
    'B 7012 TAA',
    'Double Decker',
    59,
    '["AC","Toilet","Wi-Fi","Karaoke","Bantal/Selimut","Reclining Seat","USB Charger"]'::jsonb,
    'Unit kapasitas besar untuk rombongan besar.'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------
-- Harga per tujuan (contoh, silakan sesuaikan)
-- ---------------------------------------------------------
insert into bus_destination_prices (bus_id, destination_id, price_per_day)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 2500000),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102', 4500000),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111103', 4000000),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111104', 7500000),
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111105', 12000000),

  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 2300000),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 4200000),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111103', 3800000),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111104', 7000000),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111105', 11500000),

  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 2000000),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', 3800000),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111103', 3500000),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111104', 6500000),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111105', 10500000),

  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101', 2800000),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102', 5000000),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111103', 4500000),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111104', 8000000),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111105', 13000000)
on conflict (bus_id, destination_id) do nothing;

-- ---------------------------------------------------------
-- Rekening
-- ---------------------------------------------------------
insert into bank_accounts (id, bank_name, account_number, account_holder, is_active, sort_order)
values
  ('33333333-3333-4333-8333-333333333301', 'BCA', '1234567890', 'PO Bus Lentera Pariwisata', true, 1),
  ('33333333-3333-4333-8333-333333333302', 'Mandiri', '9876543210', 'PO Bus Lentera Pariwisata', true, 2)
on conflict (id) do nothing;
