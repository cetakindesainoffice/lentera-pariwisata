import { z } from "zod";

const slug = z
  .string()
  .trim()
  .min(3, "Slug minimal 3 karakter.")
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung.");

export const busSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(3, "Nama unit minimal 3 karakter.").max(120),
  slug,
  plateNumber: z.string().trim().min(3, "Plat nomor wajib diisi.").max(20),
  busType: z.string().trim().max(80).optional().default(""),
  capacity: z.coerce.number().int().min(1, "Kapasitas minimal 1.").max(200),
  facilities: z.string().trim().max(2000).optional().default(""),
  description: z.string().trim().max(4000).optional().default(""),
  operationalStatus: z.enum(["available", "on_trip", "maintenance"]),
  isActive: z.coerce.boolean().default(true),
});

export const destinationSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  cityName: z.string().trim().min(3, "Nama kota minimal 3 karakter.").max(120),
  slug,
  province: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(4000).optional().default(""),
  minDays: z.coerce.number().int().min(1, "Minimal 1 hari.").max(60),
  isActive: z.coerce.boolean().default(true),
});

export const priceSchema = z.object({
  busId: z.string().uuid(),
  destinationId: z.string().uuid(),
  pricePerDay: z.coerce.number().positive("Harga harus lebih dari 0."),
});

export const settingsSchema = z.object({
  companyName: z.string().trim().min(3).max(160),
  legalName: z.string().trim().max(160).optional().default(""),
  address: z.string().trim().max(500).optional().default(""),
  phone: z.string().trim().max(24).optional().default(""),
  whatsapp: z.string().trim().max(24).optional().default(""),
  email: z.string().trim().email("Email tidak valid.").max(160).or(z.literal("")),
  logoUrl: z.string().trim().max(500).optional().default(""),
  qrisImageUrl: z.string().trim().max(500).optional().default(""),
  termsVersion: z.string().trim().min(1).max(20),
  dpPercentage: z.coerce.number().int().min(1).max(100),
  dpDueHours: z.coerce.number().int().min(1).max(168),
  refundSlaDays: z.coerce.number().int().min(1).max(60),
});

export const bankAccountSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  bankName: z.string().trim().min(2).max(80),
  accountNumber: z.string().trim().min(4).max(40),
  accountHolder: z.string().trim().min(3).max(120),
  isActive: z.coerce.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const crewSchema = z.object({
  itemId: z.string().uuid(),
  driverName: z.string().trim().min(2, "Nama supir wajib diisi.").max(120),
  driverPhone: z.string().trim().max(24).optional().default(""),
  coDriverName: z.string().trim().max(120).optional().default(""),
});

export const extraChargeSchema = z.object({
  bookingId: z.string().uuid(),
  amount: z.coerce.number().min(0).max(1_000_000_000),
  note: z.string().trim().max(500).optional().default(""),
});

export const rejectSchema = z.object({
  id: z.string().uuid(),
  reason: z.string().trim().min(3, "Alasan wajib diisi.").max(500),
});

export const cancelApproveSchema = z.object({
  requestId: z.string().uuid(),
  adminNote: z.string().trim().max(500).optional().default(""),
});

export const rescheduleApproveSchema = z.object({
  requestId: z.string().uuid(),
  adminNote: z.string().trim().max(500).optional().default(""),
});

export const cancelBookingSchema = z.object({
  bookingId: z.string().uuid(),
  reason: z.string().trim().min(10, "Alasan minimal 10 karakter.").max(500),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid."),
  password: z.string().min(6, "Password minimal 6 karakter."),
});

export const profileUpdateSchema = z.object({
  profileId: z.string().uuid(),
  role: z.enum(["admin", "super_admin"]),
  isActive: z.coerce.boolean().default(true),
});
