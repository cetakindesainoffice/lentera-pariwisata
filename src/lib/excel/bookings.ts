import ExcelJS from "exceljs";
import { BOOKING_STATUS_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "@/lib/booking-status";
import type { BookingWithRelations } from "@/types";
import type { ReportMetrics, UnitSummary } from "@/lib/reports";

type ReportPayload = {
  bookings: BookingWithRelations[];
  metrics: ReportMetrics;
  units: UnitSummary[];
  range: { from: string; to: string };
  basis: "created_at" | "start_date";
};

const BRAND = "FF0D6659";
const MONEY_FMT = '"Rp"#,##0';

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BRAND } };
  row.alignment = { vertical: "middle" };
  row.height = 22;
}

export async function buildBookingsXlsx({
  bookings,
  metrics,
  units,
  range,
  basis,
}: ReportPayload): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "PO Bus Lentera Pariwisata";
  workbook.created = new Date();

  /* ----------------------------- Ringkasan ----------------------------- */
  const summary = workbook.addWorksheet("Ringkasan");
  summary.columns = [
    { key: "label", width: 34 },
    { key: "value", width: 24 },
  ];

  summary.addRow(["Laporan Pesanan — PO Bus Lentera Pariwisata"]).font = { bold: true, size: 14 };
  summary.addRow([`Periode (${basis === "created_at" ? "tanggal pesan" : "tanggal sewa"})`, `${range.from} s/d ${range.to}`]);
  summary.addRow([]);

  const metricRows: Array<[string, number | string]> = [
    ["Jumlah pesanan", metrics.bookingCount],
    ["Pesanan dibatalkan", metrics.cancelledCount],
    ["Omzet kontrak", metrics.contractRevenue],
    ["Dana masuk (bruto)", metrics.grossInflow],
    ["Refund disetujui", metrics.refundsApproved],
    ["Refund sudah dibayar", metrics.refundsPaid],
    ["Pendapatan bersih", metrics.netRevenue],
    ["Piutang aktif", metrics.receivables],
    ["DP hangus / dana ditahan", metrics.forfeited],
    ["Unit-hari terpakai", metrics.usedUnitDays],
    ["Unit-hari tersedia", metrics.availableUnitDays],
    [
      "Tingkat okupansi",
      metrics.availableUnitDays > 0 ? metrics.occupancyRate : 0,
    ],
  ];

  for (const [label, value] of metricRows) {
    const row = summary.addRow([label, value]);
    if (typeof value === "number" && label !== "Jumlah pesanan" && label !== "Pesanan dibatalkan" && !label.startsWith("Unit-hari")) {
      if (label === "Tingkat okupansi") {
        row.getCell(2).numFmt = "0.0%";
      } else {
        row.getCell(2).numFmt = MONEY_FMT;
      }
    }
  }
  summary.addRow([]);
  summary.addRow(["Dicetak", new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })]);

  /* -------------------------- Rincian booking -------------------------- */
  const detail = workbook.addWorksheet("Rincian Booking", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  detail.columns = [
    { header: "Kode Booking", key: "code", width: 22 },
    { header: "Tanggal Pesan", key: "created", width: 18 },
    { header: "Status", key: "status", width: 26 },
    { header: "Pelanggan", key: "customer", width: 26 },
    { header: "Telepon", key: "phone", width: 16 },
    { header: "Instansi", key: "institution", width: 22 },
    { header: "Tujuan", key: "destination", width: 20 },
    { header: "Mulai", key: "start", width: 13 },
    { header: "Selesai", key: "end", width: 13 },
    { header: "Hari", key: "days", width: 7 },
    { header: "Unit", key: "units", width: 34 },
    { header: "Pax", key: "pax", width: 7 },
    { header: "Total", key: "total", width: 16 },
    { header: "DP", key: "dp", width: 16 },
    { header: "Dibayar", key: "paid", width: 16 },
    { header: "Sisa", key: "remaining", width: 16 },
    { header: "Refund", key: "refund", width: 15 },
    { header: "Skema", key: "paymentType", width: 14 },
    { header: "Metode", key: "paymentMethod", width: 15 },
  ];
  styleHeader(detail.getRow(1));

  for (const booking of bookings) {
    const activeItems = (booking.booking_items ?? []).filter((item) => item.is_active);
    const unitsLabel = activeItems
      .map((item) => `${item.buses?.name ?? "-"} (${item.buses?.plate_number ?? "-"})`)
      .join(", ");

    detail.addRow({
      code: booking.booking_code,
      created: new Date(booking.created_at).toLocaleDateString("id-ID"),
      status: BOOKING_STATUS_LABEL[booking.status],
      customer: booking.customer_name,
      phone: booking.customer_phone,
      institution: booking.institution_name ?? "-",
      destination: booking.destinations?.city_name ?? "-",
      start: booking.start_date,
      end: booking.end_date,
      days: booking.total_days,
      units: unitsLabel || "-",
      pax: booking.passenger_count,
      total: Number(booking.total_price),
      dp: Number(booking.dp_amount),
      paid: Number(booking.amount_paid),
      remaining: Math.max(0, Number(booking.total_price) - Number(booking.amount_paid)),
      refund: Number(booking.refund_amount),
      paymentType: PAYMENT_TYPE_LABEL[booking.payment_type] ?? booking.payment_type,
      paymentMethod: PAYMENT_METHOD_LABEL[booking.payment_method] ?? booking.payment_method,
    });
  }

  for (const key of ["total", "dp", "paid", "remaining", "refund"] as const) {
    detail.getColumn(key).numFmt = MONEY_FMT;
  }
  detail.getColumn("start").numFmt = "yyyy-mm-dd";
  detail.getColumn("end").numFmt = "yyyy-mm-dd";
  detail.autoFilter = { from: "A1", to: "S1" };

  /* ---------------------------- Rincian unit --------------------------- */
  const unitSheet = workbook.addWorksheet("Rincian Unit", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  unitSheet.columns = [
    { header: "Unit", key: "name", width: 28 },
    { header: "Plat", key: "plate", width: 16 },
    { header: "Jumlah Trip", key: "trips", width: 12 },
    { header: "Total Kontrak", key: "contract", width: 18 },
    { header: "Total Diterima", key: "received", width: 18 },
    { header: "Refund Dialokasikan", key: "refund", width: 20 },
  ];
  styleHeader(unitSheet.getRow(1));

  for (const unit of units) {
    unitSheet.addRow({
      name: unit.name,
      plate: unit.plate,
      trips: unit.trips,
      contract: unit.contractTotal,
      received: unit.receivedTotal,
      refund: unit.refundTotal,
    });
  }

  for (const key of ["contract", "received", "refund"] as const) {
    unitSheet.getColumn(key).numFmt = MONEY_FMT;
  }

  const contractSum = units.reduce((sum, unit) => sum + unit.contractTotal, 0);
  const receivedSum = units.reduce((sum, unit) => sum + unit.receivedTotal, 0);
  const refundSum = units.reduce((sum, unit) => sum + unit.refundTotal, 0);
  const totalRow = unitSheet.addRow({
    name: "TOTAL",
    plate: "",
    trips: units.reduce((sum, unit) => sum + unit.trips, 0),
    contract: contractSum,
    received: receivedSum,
    refund: refundSum,
  });
  totalRow.font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}
