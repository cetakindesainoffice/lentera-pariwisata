-- =========================================================
-- Lentera Pariwisata — 0001 INIT
-- Extensions, enums, core tables, indexes.
-- Jalankan di Supabase SQL Editor / `supabase db push`.
-- =========================================================

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ---------------------------------------------------------
-- ENUM
-- ---------------------------------------------------------
do $$ begin
  create type bus_operational_status as enum ('available', 'on_trip', 'maintenance');
exception when duplicate_object then null; end $$;

do $$ begin
  create type booking_status as enum (
    'pending',
    'awaiting_final_verification',
    'dp_paid',
    'paid_full',
    'on_trip',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_type as enum ('dp_30', 'full_payment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('bank_transfer', 'qris');
exception when duplicate_object then null; end $$;

do $$ begin
  create type request_type as enum ('cancel', 'reschedule');
exception when duplicate_object then null; end $$;

do $$ begin
  create type request_status as enum ('pending', 'approved', 'rejected', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type refund_status as enum ('none', 'pending', 'approved', 'paid', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type admin_role as enum ('admin', 'super_admin');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------
-- KODE BOOKING (harus ada sebelum tabel bookings)
-- ---------------------------------------------------------
create table if not exists booking_counters (
  day         date primary key,
  last_number int not null default 0
);

create or replace function next_booking_code()
returns text
language plpgsql
as $$
declare
  v_day date := (now() at time zone 'Asia/Jakarta')::date;
  v_num int;
begin
  insert into booking_counters (day, last_number)
  values (v_day, 1)
  on conflict (day) do update
    set last_number = booking_counters.last_number + 1
  returning last_number into v_num;

  return 'LNT-' || to_char(v_day, 'YYYYMMDD') || '-' || lpad(v_num::text, 3, '0');
end $$;

revoke execute on function next_booking_code() from public, anon, authenticated;
grant execute on function next_booking_code() to service_role;

-- ---------------------------------------------------------
-- PROFIL ADMIN
-- ---------------------------------------------------------
create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   varchar(120),
  role        admin_role not null default 'admin',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------
-- ARMADA
-- ---------------------------------------------------------
create table if not exists buses (
  id                  uuid primary key default gen_random_uuid(),
  name                varchar(120) not null,
  slug                varchar(140) not null unique,
  plate_number        varchar(20) not null unique,
  bus_type            varchar(80),
  capacity            int not null check (capacity > 0),
  facilities          jsonb not null default '[]'::jsonb,
  description         text,
  is_active           boolean not null default true,
  operational_status  bus_operational_status not null default 'available',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists bus_images (
  id          uuid primary key default gen_random_uuid(),
  bus_id      uuid not null references buses(id) on delete cascade,
  image_url   text not null,
  alt_text    varchar(160),
  sort_order  int not null default 0,
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now()
);

create unique index if not exists bus_images_one_primary
  on bus_images(bus_id)
  where is_primary;

-- ---------------------------------------------------------
-- TUJUAN & HARGA
-- ---------------------------------------------------------
create table if not exists destinations (
  id          uuid primary key default gen_random_uuid(),
  city_name   varchar(120) not null unique,
  slug        varchar(140) not null unique,
  province    varchar(120),
  description text,
  min_days    int not null default 1 check (min_days >= 1),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists bus_destination_prices (
  id              uuid primary key default gen_random_uuid(),
  bus_id          uuid not null references buses(id) on delete cascade,
  destination_id  uuid not null references destinations(id) on delete cascade,
  price_per_day   numeric(12,2) not null check (price_per_day > 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (bus_id, destination_id)
);

-- ---------------------------------------------------------
-- BOOKING (HEADER)
-- ---------------------------------------------------------
create table if not exists bookings (
  id                  uuid primary key default gen_random_uuid(),
  booking_code        varchar(24) not null unique default next_booking_code(),
  destination_id      uuid not null references destinations(id),
  start_date          date not null,
  end_date            date not null,
  total_days          int not null check (total_days >= 1),

  customer_name       varchar(120) not null,
  customer_phone      varchar(24) not null,
  customer_email      varchar(160) not null,
  institution_name    varchar(160),
  passenger_count     int not null check (passenger_count > 0),
  pickup_location     text not null,
  pickup_time         time,

  total_price         numeric(14,2) not null default 0 check (total_price >= 0),
  dp_amount           numeric(14,2) not null default 0 check (dp_amount >= 0),
  dp_percentage       int not null default 30 check (dp_percentage between 1 and 100),
  amount_paid         numeric(14,2) not null default 0 check (amount_paid >= 0),
  extra_charge_amount numeric(14,2) not null default 0 check (extra_charge_amount >= 0),
  extra_charge_note   text,

  payment_type        payment_type not null,
  payment_method      payment_method not null,

  dp_proof_url        text,
  dp_uploaded_at      timestamptz,
  dp_verified_at      timestamptz,
  dp_verified_by      uuid references profiles(id),
  final_proof_url     text,
  final_uploaded_at   timestamptz,
  final_verified_at   timestamptz,
  final_verified_by   uuid references profiles(id),
  dp_due_at           timestamptz not null default (now() + interval '24 hours'),

  status              booking_status not null default 'pending',

  agreed_to_terms     boolean not null default false check (agreed_to_terms = true),
  terms_version       varchar(20) not null default '1.1',
  terms_accepted_at   timestamptz not null default now(),
  privacy_accepted_at timestamptz,

  reschedule_count    int not null default 0 check (reschedule_count between 0 and 1),
  cancelled_at        timestamptz,
  cancel_reason       text,
  refund_amount       numeric(14,2) not null default 0 check (refund_amount >= 0),
  refund_status       refund_status not null default 'none',
  refund_proof_url    text,
  refund_paid_at      timestamptz,

  notes               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint bookings_date_order check (end_date >= start_date),
  constraint bookings_total_days check (total_days = (end_date - start_date + 1)),
  constraint bookings_dp_lte_total check (dp_amount <= total_price)
);

-- ---------------------------------------------------------
-- BOOKING ITEMS (PER UNIT)
-- ---------------------------------------------------------
create table if not exists booking_items (
  id             uuid primary key default gen_random_uuid(),
  booking_id     uuid not null references bookings(id) on delete cascade,
  bus_id         uuid not null references buses(id),

  start_date     date not null,
  end_date       date not null,
  total_days     int not null,
  price_per_day  numeric(12,2) not null check (price_per_day > 0),
  subtotal       numeric(14,2) not null,

  driver_name    varchar(120),
  driver_phone   varchar(24),
  co_driver_name varchar(120),
  assigned_at    timestamptz,
  assigned_by    uuid references profiles(id),

  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),

  constraint booking_items_subtotal check (subtotal = price_per_day * total_days)
);

do $$ begin
  alter table booking_items
    add constraint booking_items_no_overlap
    exclude using gist (
      bus_id with =,
      daterange(start_date, end_date, '[]') with &&
    ) where (is_active);
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------
-- PERMINTAAN BATAL / RESCHEDULE
-- ---------------------------------------------------------
create table if not exists booking_requests (
  id                       uuid primary key default gen_random_uuid(),
  booking_id               uuid not null references bookings(id) on delete cascade,
  request_type             request_type not null,
  status                   request_status not null default 'pending',

  requested_start_date     date,
  requested_end_date       date,
  requested_destination_id uuid references destinations(id),
  requested_item_ids       uuid[] not null default '{}',

  reason                   text not null,
  estimated_refund         numeric(14,2) not null default 0,
  approved_refund          numeric(14,2) not null default 0,
  price_difference         numeric(14,2) not null default 0,

  admin_note               text,
  reviewed_by              uuid references profiles(id),
  reviewed_at              timestamptz,
  created_at               timestamptz not null default now()
);

create unique index if not exists one_pending_request_per_type
  on booking_requests(booking_id, request_type)
  where status = 'pending';

-- ---------------------------------------------------------
-- PENGATURAN & PEMBAYARAN
-- ---------------------------------------------------------
create table if not exists app_settings (
  id               int primary key default 1 check (id = 1),
  company_name     varchar(160) not null default 'PO Bus Lentera Pariwisata',
  legal_name       varchar(160),
  address          text,
  phone            varchar(24),
  whatsapp         varchar(24),
  email            varchar(160),
  logo_url         text,
  qris_image_url   text,
  terms_version    varchar(20) not null default '1.1',
  dp_percentage    int not null default 30 check (dp_percentage between 1 and 100),
  dp_due_hours     int not null default 24 check (dp_due_hours > 0),
  refund_sla_days  int not null default 7 check (refund_sla_days > 0),
  updated_at       timestamptz not null default now()
);

insert into app_settings (id) values (1)
on conflict (id) do nothing;

create table if not exists bank_accounts (
  id             uuid primary key default gen_random_uuid(),
  bank_name      varchar(80) not null,
  account_number varchar(40) not null,
  account_holder varchar(120) not null,
  is_active      boolean not null default true,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------
-- KEAMANAN & AUDIT
-- ---------------------------------------------------------
create table if not exists lookup_attempts (
  id         bigint generated always as identity primary key,
  ip_hash    text not null,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid references profiles(id),
  action      varchar(80) not null,
  entity_type varchar(60) not null,
  entity_id   uuid,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------
-- INDEX
-- ---------------------------------------------------------
create index if not exists idx_bookings_status      on bookings(status);
create index if not exists idx_bookings_start_date  on bookings(start_date);
create index if not exists idx_bookings_end_date    on bookings(end_date);
create index if not exists idx_bookings_phone       on bookings(customer_phone);
create index if not exists idx_bookings_created_at  on bookings(created_at desc);
create index if not exists idx_bookings_destination on bookings(destination_id);

create index if not exists idx_booking_items_booking on booking_items(booking_id);
create index if not exists idx_booking_items_bus     on booking_items(bus_id) where is_active;

create index if not exists idx_requests_status  on booking_requests(status, created_at desc);
create index if not exists idx_requests_booking on booking_requests(booking_id);

create index if not exists idx_bus_images_bus     on bus_images(bus_id, sort_order);
create index if not exists idx_prices_destination on bus_destination_prices(destination_id);

create index if not exists idx_lookup_attempts_ip on lookup_attempts(ip_hash, created_at desc);
create index if not exists idx_audit_entity       on audit_logs(entity_type, entity_id, created_at desc);
