import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import { buildSuratJalanPdf } from "@/lib/pdf/surat-jalan";
import type { BookingItem, BookingWithRelations } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const READY = ["paid_full", "on_trip", "completed"];

export async function GET(_request: Request, context: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await context.params;

  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "Tidak berhak." }, { status: 403 });
  }

  try {
    const supabase = createAdminClient();
    const { data: itemRow } = await supabase
      .from("booking_items")
      .select("*, buses(id, name, plate_number, bus_type, capacity)")
      .eq("id", itemId)
      .maybeSingle();

    const item = itemRow as BookingItem | null;
    if (!item) {
      return NextResponse.json({ error: "Unit tidak ditemukan." }, { status: 404 });
    }

    const { data: bookingRow } = await supabase
      .from("bookings")
      .select("*, destinations(id, city_name, slug), booking_items(*, buses(id, name, plate_number, bus_type, capacity))")
      .eq("id", item.booking_id)
      .maybeSingle();

    const booking = bookingRow as BookingWithRelations | null;
    if (!booking) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    if (!READY.includes(booking.status)) {
      return NextResponse.json(
        { error: "Surat jalan tersedia setelah pesanan lunas." },
        { status: 403 },
      );
    }
    if (!item.driver_name) {
      return NextResponse.json({ error: "Kru belum ditugaskan untuk unit ini." }, { status: 409 });
    }

    const settings = await getSettings();
    const pdf = await buildSuratJalanPdf({ booking, item, settings });

    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="surat-jalan-${booking.booking_code}-${item.buses?.plate_number ?? item.id}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal membuat surat jalan." }, { status: 500 });
  }
}
