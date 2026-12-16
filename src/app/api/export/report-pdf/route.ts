import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { getSettings } from "@/lib/data";
import { todayInJakarta } from "@/lib/format";
import { buildReportPdf } from "@/lib/pdf/report";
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
    const [{ bookings, activeBusCount }, settings] = await Promise.all([
      fetchReportBookings(filters),
      getSettings(),
    ]);

    const metrics = computeReportMetrics(bookings, {
      from: filters.from,
      to: filters.to,
      activeBusCount,
    });

    const bytes = await buildReportPdf({
      settings,
      metrics,
      units: summarizeUnits(bookings),
      range: { from: filters.from, to: filters.to },
      basis: filters.basis,
      printedBy: profile.full_name ?? "Admin",
    });

    await writeAudit({
      actorId: profile.id,
      action: "report.export_pdf",
      entityType: "report",
      entityId: null,
      metadata: { ...filters, rows: bookings.length },
    });

    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="laporan-lentera-${filters.from || "awal"}-${filters.to || "akhir"}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal membuat laporan PDF." }, { status: 500 });
  }
}
