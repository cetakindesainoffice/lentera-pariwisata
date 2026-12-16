-- =========================================================
-- Lentera Pariwisata — 0004 CRON
-- Catatan: pg_cron memakai zona waktu UTC.
-- 00:05 WIB = 17:05 UTC (hari sebelumnya).
-- =========================================================

create extension if not exists pg_cron;

do $$
declare
  j record;
begin
  for j in
    select jobid from cron.job
    where jobname in (
      'lentera-auto-cancel',
      'lentera-trip-status',
      'lentera-cleanup-lookup'
    )
  loop
    perform cron.unschedule(j.jobid);
  end loop;
end $$;

-- Auto-cancel DP yang tidak dibayar dalam 1x24 jam (setiap 15 menit)
select cron.schedule(
  'lentera-auto-cancel',
  '*/15 * * * *',
  $$
    update bookings
    set status = 'cancelled',
        cancelled_at = now(),
        cancel_reason = 'Auto-cancel: DP tidak dibayar dalam 1x24 jam'
    where status = 'pending'
      and dp_proof_url is null
      and dp_due_at < now();
  $$
);

-- Transisi status perjalanan harian pukul 00:05 WIB
select cron.schedule(
  'lentera-trip-status',
  '5 17 * * *',
  $$
    update bookings
    set status = 'on_trip'
    where status = 'paid_full'
      and start_date = (now() at time zone 'Asia/Jakarta')::date;

    update bookings
    set status = 'completed'
    where status = 'on_trip'
      and end_date < (now() at time zone 'Asia/Jakarta')::date;
  $$
);

-- Pembersihan rate limit (00:30 WIB)
select cron.schedule(
  'lentera-cleanup-lookup',
  '30 17 * * *',
  $$ delete from lookup_attempts where created_at < now() - interval '1 day'; $$
);
