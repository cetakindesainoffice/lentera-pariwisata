const jakartaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
});

const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "Rp0";
  return currencyFormatter.format(num).replace(/\s/g, "");
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(`${value}T00:00:00+07:00`) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return dateFormatter.format(date);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return `${dateTimeFormatter.format(date)} WIB`;
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return "-";
  const [hour, minute] = value.split(":");
  if (!hour || !minute) return value;
  const date = new Date(`2000-01-01T${hour}:${minute}:00+07:00`);
  return `${timeFormatter.format(date)} WIB`;
}

export function todayInJakarta(): string {
  return jakartaDate.format(new Date());
}

export function normalizePhone(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("62")) digits = `0${digits.slice(2)}`;
  if (digits.startsWith("8")) digits = `0${digits}`;
  return digits;
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function nightsLabel(totalDays: number): string {
  return `${totalDays} hari`;
}
