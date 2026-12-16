import { z } from "zod";

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD).");

export const phoneSchema = z
  .string()
  .trim()
  .min(9, "Nomor WhatsApp minimal 9 digit.")
  .max(24, "Nomor WhatsApp terlalu panjang.")
  .regex(/^[0-9+\-\s()]+$/, "Nomor WhatsApp hanya boleh berisi angka dan tanda baca umum.");

export const createBookingSchema = z
  .object({
    destinationId: z.string().uuid("Tujuan tidak valid."),
    startDate: dateString,
    endDate: dateString,
    customerName: z.string().trim().min(3, "Nama minimal 3 karakter.").max(120),
    customerPhone: phoneSchema,
    customerEmail: z.string().trim().email("Email tidak valid.").max(160),
    institutionName: z.string().trim().max(160).optional().default(""),
    passengerCount: z.coerce
      .number()
      .int("Jumlah penumpang harus bilangan bulat.")
      .min(1, "Jumlah penumpang minimal 1."),
    pickupLocation: z.string().trim().min(5, "Titik penjemputan minimal 5 karakter.").max(300),
    pickupTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam tidak valid.")
      .optional()
      .or(z.literal("")),
    paymentType: z.enum(["dp_30", "full_payment"]),
    paymentMethod: z.enum(["bank_transfer", "qris"]),
    busIds: z.array(z.string().uuid()).min(1, "Pilih minimal satu unit bus."),
    agreedToTerms: z.literal(true, { message: "Anda wajib menyetujui S&K." }),
    agreedToPrivacy: z.literal(true, { message: "Anda wajib menyetujui Kebijakan Privasi." }),
    termsVersion: z.string().default("1.1"),
  })
  .refine((value) => value.endDate >= value.startDate, {
    message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    path: ["endDate"],
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const lookupBookingSchema = z.object({
  bookingCode: z.string().trim().min(6, "Kode booking tidak valid.").max(24),
  phone: phoneSchema,
});

export const cancelRequestSchema = z.object({
  bookingId: z.string().uuid(),
  itemIds: z.array(z.string().uuid()).min(1, "Pilih minimal satu unit."),
  reason: z.string().trim().min(10, "Alasan minimal 10 karakter.").max(1000),
});

export const rescheduleRequestSchema = z.object({
  bookingId: z.string().uuid(),
  startDate: dateString,
  endDate: dateString,
  destinationId: z.string().uuid().optional().or(z.literal("")),
  reason: z.string().trim().min(10, "Alasan minimal 10 karakter.").max(1000),
});

export const paymentUploadSchema = z.object({
  bookingId: z.string().uuid(),
  kind: z.enum(["dp", "final"]),
});
