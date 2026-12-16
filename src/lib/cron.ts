import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/lib/audit";

export type CronResult = {
  autoCancelled?: number;
  started?: number;
  completed?: number;
  cleaned?: number;
};

/** Auto-cancel booking `pending` yang belum mengunggah bukti DP melewati `dp_due_at`. */
export async function runAutoCancel(): Promise<CronResult> {
  const supabase = createAdminClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("bookings")
    .update({
      status: "cancelled",
      cancelled_at: now,
      cancel_reason: "Auto-cancel: DP tidak dibayar dalam 1x24 jam",
    })
    .eq("status", "pending")
    .is("dp_proof_url", null)
    .lt("dp_due_at", now)
    .select("id");

  if (error) throw new Error(error.message);

  const count = data?.length ?? 0;
  if (count > 0) {
    await writeAudit({
      action: "cron.auto_cancel",
      entityType: "booking",
      metadata: { count },
    });
  }
  return { autoCancelled: count };
}

/** Transisi `paid_full` → `on_trip` dan `on_trip` → `completed`. */
export async function runTripStatus(): Promise<CronResult> {
  const supabase = createAdminClient();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const { data: started } = await supabase
    .from("bookings")
    .update({ status: "on_trip" })
    .eq("status", "paid_full")
    .eq("start_date", today)
    .select("id");

  const { data: completed } = await supabase
    .from("bookings")
    .update({ status: "completed" })
    .eq("status", "on_trip")
    .lt("end_date", today)
    .select("id");

  return { started: started?.length ?? 0, completed: completed?.length ?? 0 };
}

/** Bersihkan catatan rate limit lebih dari 1 hari. */
export async function runCleanup(): Promise<CronResult> {
  const supabase = createAdminClient();
  const cutoff = new Date(Date.now() - 86_400_000).toISOString();
  const { data } = await supabase
    .from("lookup_attempts")
    .delete()
    .lt("created_at", cutoff)
    .select("id");
  return { cleaned: data?.length ?? 0 };
}

export function assertCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  return header === `Bearer ${secret}`;
}
