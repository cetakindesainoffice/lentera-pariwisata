import { PdfWriter, formatRupiahPdf, formatTanggalPdf } from "@/lib/pdf/document";
import { BOOKING_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/lib/booking-status";
import type { AppSettings, BankAccount, BookingWithRelations } from "@/types";

export async function buildInvoicePdf(params: {
  booking: BookingWithRelations;
  settings: AppSettings;
  banks: BankAccount[];
}): Promise<Uint8Array> {
  const { booking, settings, banks } = params;
  const writer = await PdfWriter.create();

  writer.text(settings.company_name, { size: 15, bold: true, color: writer.brandColor });
  writer.text(
    [settings.legal_name, settings.address, settings.phone, settings.email]
      .filter(Boolean)
      .join(" | ") || "-",
    { size: 8.5, color: writer.mutedColor },
  );

  writer.gap(6);
  writer.rule();

  writer.text("INVOICE", { size: 18, bold: true });
  writer.keyValue("Kode Booking", booking.booking_code);
  writer.keyValue("Tanggal Terbit", formatTanggalPdf(new Date().toISOString().slice(0, 10)));
  writer.keyValue("Status", BOOKING_STATUS_LABEL[booking.status]);
  writer.keyValue("Tujuan", booking.destinations?.city_name ?? "-");
  writer.keyValue("Periode Sewa", `${formatTanggalPdf(booking.start_date)} - ${formatTanggalPdf(booking.end_date)}`);
  writer.keyValue("Durasi", `${booking.total_days} hari`);

  writer.gap(6);
  writer.rule();
  writer.text("Ditagihkan kepada", { size: 10, bold: true });
  writer.text(booking.customer_name);
  if (booking.institution_name) writer.text(booking.institution_name);
  writer.text(booking.customer_phone);
  writer.text(booking.customer_email);
  writer.text(`Penjemputan: ${booking.pickup_location}${booking.pickup_time ? `, ${booking.pickup_time} WIB` : ""}`);

  writer.gap(8);
  writer.text("Rincian Unit", { size: 10, bold: true });

  const rows = booking.booking_items
    .filter((item) => item.is_active)
    .map((item, index) => [
      String(index + 1),
      item.buses?.name ?? "-",
      item.buses?.plate_number ?? "-",
      `${item.total_days} hari`,
      formatRupiahPdf(Number(item.price_per_day)),
      formatRupiahPdf(Number(item.subtotal)),
    ]);

  writer.table(
    ["No", "Unit", "Plat", "Durasi", "Harga/Hari", "Subtotal"],
    rows,
    [24, 150, 80, 55, 90, 100],
  );

  if (Number(booking.extra_charge_amount) > 0) {
    writer.keyValue("Biaya Tambahan", formatRupiahPdf(Number(booking.extra_charge_amount)));
    if (booking.extra_charge_note) writer.text(booking.extra_charge_note, { size: 8.5, color: writer.mutedColor });
  }

  writer.keyValue("Total Tagihan", formatRupiahPdf(Number(booking.total_price)));
  writer.keyValue("DP (30%)", formatRupiahPdf(Number(booking.dp_amount)));
  writer.keyValue("Sudah Dibayar", formatRupiahPdf(Number(booking.amount_paid)));
  writer.keyValue(
    "Sisa Tagihan",
    formatRupiahPdf(Math.max(0, Number(booking.total_price) - Number(booking.amount_paid))),
  );
  writer.keyValue("Metode", PAYMENT_METHOD_LABEL[booking.payment_method] ?? booking.payment_method);

  if (banks.length) {
    writer.gap(8);
    writer.rule();
    writer.text("Pembayaran ke rekening", { size: 10, bold: true });
    for (const bank of banks) {
      writer.text(`${bank.bank_name} - ${bank.account_number} a.n. ${bank.account_holder}`, { size: 9.5 });
    }
  }

  writer.gap(10);
  writer.text(
    "Invoice ini dihasilkan otomatis oleh sistem dan sah tanpa tanda tangan. Pelunasan wajib dilakukan maksimal H-1 sebelum keberangkatan.",
    { size: 8.5, color: writer.mutedColor },
  );

  return writer.save();
}
