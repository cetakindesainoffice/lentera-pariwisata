import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { getBookingSessionId } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBankAccounts, getSettings } from "@/lib/data";
import { buildInvoicePdf } from "@/lib/pdf/invoice";
import type { BookingWithRelations } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INVOICE_READY = ["dp_paid", "awaiting_final_verification", "paid_full", "on_trip", "completed"];

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;

  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .from("bookings")
      .select("*, destinations(id, city_name, slug), booking_items(*, buses(id, name, plate_number, bus_type, capacity))")
      .eq("booking_code", code.toUpperCase())
      .maybeSingle();

    const booking = data as BookingWithRelations | null;
    if (!booking) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    const profile = await getCurrentProfile();
    const sessionBookingId = await getBookingSessionId();
    const isOwner = sessionBookingId === booking.id;

    if (!profile && !isOwner) {
      return NextResponse.json({ error: "Tidak berhak mengakses invoice ini." }, { status: 403 });
    }

    if (!profile && !INVOICE_READY.includes(booking.status)) {
      return NextResponse.json(
        { error: "Invoice tersedia setelah pembayaran pertama diverifikasi." },
        { status: 403 },
      );
    }

    const [settings, banks] = await Promise.all([getSettings(), getBankAccounts()]);
    const pdf = await buildInvoicePdf({ booking, settings, banks });

    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="invoice-${booking.booking_code}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal membuat invoice." }, { status: 500 });
  }
}
