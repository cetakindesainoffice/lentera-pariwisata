export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  bookingSessionSecret:
    process.env.BOOKING_SESSION_SECRET ?? "dev-booking-session-secret-change-me",
  cronSecret: process.env.CRON_SECRET ?? "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function isServiceConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.serviceRoleKey);
}

export function isCronConfigured(): boolean {
  return Boolean(env.cronSecret);
}
