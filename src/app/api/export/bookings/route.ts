import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { buildBookingsXlsx } from "@/lib/excel/bookings";
import { todayInJakarta } from "@/lib/format";
import { computeReportMetrics, summarizeUnits } from "@/lib/reports";
import { fetchReportBookings, normalizeReportFilters } from "@/lib/report-filters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "Tidak berhak." }, { status: 403 });
  }

  const url = new URL(request.url);
  const filters = normalizeReportFilters(
    {
      basis: url.searchParams.get("basis") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      busId: url.searchParams.get("busId") ?? undefined,
      destinationId: url.searchParams.get("destinationId") ?? undefined,
      paymentType: url.searchParams.get("paymentType") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
    },
    todayInJakarta(),
  );

  try {
    const { bookings, activeBusCount } = await fetchReportBookings(filters);

    const metrics = computeReportMetrics(bookings, {
      from: filters.from,
      to: filters.to,
      activeBusCount,
    });
    const units = summarizeUnits(bookings);

    const buffer = await buildBookingsXlsx({
      bookings,
      metrics,
      units,
      range: { from: filters.from, to: filters.to },
      basis: filters.basis,
    });

    const filename = `laporan-lentera-${filters.from || "awal"}-${filters.to || "akhir"}.xlsx`;

    await writeAudit({
      actorId: profile.id,
      action: "report.export_xlsx",
      entityType: "report",
      entityId: null,
      metadata: { ...filters, rows: bookings.length },
    });

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal membuat laporan." }, { status: 500 });
  }
}
