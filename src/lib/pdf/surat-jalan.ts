import { PdfWriter, formatTanggalPdf } from "@/lib/pdf/document";
import type { AppSettings, BookingItem, BookingWithRelations } from "@/types";

export async function buildSuratJalanPdf(params: {
  booking: BookingWithRelations;
  item: BookingItem;
  settings: AppSettings;
}): Promise<Uint8Array> {
  const { booking, item, settings } = params;
  const writer = await PdfWriter.create();

  writer.text(settings.company_name, { size: 15, bold: true, color: writer.brandColor });
  writer.text(
    [settings.legal_name, settings.address, settings.phone].filter(Boolean).join(" | ") || "-",
    { size: 8.5, color: writer.mutedColor },
  );

  writer.gap(6);
  writer.rule();
  writer.text("SURAT JALAN", { size: 18, bold: true });
  writer.keyValue("Kode Booking", booking.booking_code);
  writer.keyValue("Unit", item.buses?.name ?? "-");
  writer.keyValue("Plat Nomor", item.buses?.plate_number ?? "-");
  writer.keyValue("Tipe", item.buses?.bus_type ?? "-");
  writer.keyValue("Kapasitas", `${item.buses?.capacity ?? "-"} penumpang`);

  writer.gap(6);
  writer.rule();
  writer.text("Perjalanan", { size: 10, bold: true });
  writer.keyValue("Tujuan", booking.destinations?.city_name ?? "-");
  writer.keyValue("Mulai", formatTanggalPdf(booking.start_date));
  writer.keyValue("Selesai", formatTanggalPdf(booking.end_date));
  writer.keyValue("Durasi", `${booking.total_days} hari`);
  writer.keyValue(
    "Penjemputan",
    `${booking.pickup_location}${booking.pickup_time ? `, ${booking.pickup_time} WIB` : ""}`,
  );
  writer.keyValue("Jumlah Penumpang", `${booking.passenger_count} orang`);
  writer.keyValue("PIC", `${booking.customer_name} - ${booking.customer_phone}`);

  writer.gap(8);
  writer.rule();
  writer.text("Kru yang Bertugas", { size: 10, bold: true });
  writer.keyValue("Supir", item.driver_name ?? "Belum ditugaskan");
  writer.keyValue("Telepon Supir", item.driver_phone ?? "-");
  writer.keyValue("Kernet", item.co_driver_name ?? "-");

  writer.gap(8);
  writer.rule();
  writer.text(
    "Surat jalan ini wajib dibawa selama perjalanan dan diperlihatkan kepada petugas bila diminta. Segala biaya di luar sewa (tol, parkir, tiket wisata, feri, makan/akomodasi kru, tips) menjadi tanggungan penyewa.",
    { size: 8.5, color: writer.mutedColor },
  );

  writer.gap(24);
  const left = writer.margin;
  const right = writer.margin + 300;
  writer.ensureSpace(80);
  const y = writer.y;

  writer.page.drawText("Admin Operasional", { x: left, y, size: 9, font: writer.regular, color: writer.mutedColor });
  writer.page.drawText("Supir", { x: right, y, size: 9, font: writer.regular, color: writer.mutedColor });

  writer.page.drawLine({
    start: { x: left, y: y - 48 },
    end: { x: left + 160, y: y - 48 },
    thickness: 0.8,
    color: writer.mutedColor,
  });
  writer.page.drawLine({
    start: { x: right, y: y - 48 },
    end: { x: right + 160, y: y - 48 },
    thickness: 0.8,
    color: writer.mutedColor,
  });

  return writer.save();
}
