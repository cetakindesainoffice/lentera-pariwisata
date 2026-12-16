import { PdfWriter, formatRupiahPdf, formatTanggalPdf } from "@/lib/pdf/document";
import type { ReportMetrics, UnitSummary } from "@/lib/reports";
import type { AppSettings } from "@/types";

export async function buildReportPdf(params: {
  settings: AppSettings;
  metrics: ReportMetrics;
  units: UnitSummary[];
  range: { from: string; to: string };
  basis: "created_at" | "start_date";
  printedBy: string;
}): Promise<Uint8Array> {
  const { settings, metrics, units, range, basis, printedBy } = params;
  const writer = await PdfWriter.create();

  writer.text(settings.company_name, { size: 15, bold: true, color: writer.brandColor });
  if (settings.legal_name) {
    writer.text(settings.legal_name, { size: 9, color: writer.mutedColor });
  }
  if (settings.address) {
    writer.text(settings.address, { size: 9, color: writer.mutedColor });
  }
  writer.gap(4);
  writer.rule();

  writer.text("Laporan Ringkasan Pesanan", { size: 13, bold: true });
  writer.text(
    `Periode (${basis === "created_at" ? "tanggal pesan" : "tanggal sewa"}): ${formatTanggalPdf(range.from)} - ${formatTanggalPdf(range.to)}`,
    { size: 9.5, color: writer.mutedColor },
  );
  writer.gap(6);

  writer.keyValue("Jumlah pesanan", String(metrics.bookingCount));
  writer.keyValue("Pesanan dibatalkan", String(metrics.cancelledCount));
  writer.keyValue("Omzet kontrak", formatRupiahPdf(metrics.contractRevenue));
  writer.keyValue("Dana masuk (bruto)", formatRupiahPdf(metrics.grossInflow));
  writer.keyValue("Refund disetujui", formatRupiahPdf(metrics.refundsApproved));
  writer.keyValue("Refund sudah dibayar", formatRupiahPdf(metrics.refundsPaid));
  writer.keyValue("Pendapatan bersih", formatRupiahPdf(metrics.netRevenue));
  writer.keyValue("Piutang aktif", formatRupiahPdf(metrics.receivables));
  writer.keyValue("DP hangus / dana ditahan", formatRupiahPdf(metrics.forfeited));
  writer.keyValue("Unit-hari terpakai", `${metrics.usedUnitDays} unit-hari`);
  writer.keyValue("Unit-hari tersedia", `${metrics.availableUnitDays} unit-hari`);
  writer.keyValue("Tingkat okupansi", `${(metrics.occupancyRate * 100).toFixed(1)}%`);

  writer.gap(6);
  writer.text("Rincian per unit", { size: 11, bold: true });
  writer.gap(2);

  if (units.length) {
    writer.table(
      ["Unit", "Plat", "Trip", "Kontrak", "Diterima", "Refund"],
      units.map((unit) => [
        unit.name,
        unit.plate,
        String(unit.trips),
        formatRupiahPdf(unit.contractTotal),
        formatRupiahPdf(unit.receivedTotal),
        formatRupiahPdf(unit.refundTotal),
      ]),
      [150, 70, 40, 95, 95, 95],
    );
  } else {
    writer.text("Tidak ada unit terpakai pada periode ini.", { size: 9.5, color: writer.mutedColor });
  }

  writer.gap(24);
  writer.text(`Dicetak oleh: ${printedBy}`, { size: 9.5 });
  writer.text(
    `Waktu cetak: ${new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date())} WIB`,
    { size: 9.5, color: writer.mutedColor },
  );

  return writer.save();
}
