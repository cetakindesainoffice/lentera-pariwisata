import { expect, test, type Page } from "@playwright/test";

/**
 * Validasi aturan reschedule mandiri (PRD FR-PUB-07, AC-16, AC-17).
 * Butuh Supabase + seed dan `E2E_FULL=1`.
 */
const FULL = process.env.E2E_FULL === "1";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

function isoDatePlus(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function createBooking(page: Page, start: string, end: string): Promise<string> {
  await page.goto("/");
  await page.getByLabel(/Kota Tujuan/i).selectOption({ index: 1 });
  await page.getByLabel(/Tanggal Mulai/i).fill(start);
  await page.getByLabel(/Tanggal Selesai/i).fill(end);
  await page.getByLabel(/Jumlah Penumpang/i).fill("20");
  await page.getByRole("button", { name: /Cari Bus/i }).click();

  await expect(page.getByRole("heading", { level: 2, name: /unit tersedia/i })).toBeVisible();
  await page.getByRole("button", { name: /^Tambah$/ }).first().click();
  await page.getByRole("link", { name: /Lanjut/i }).click();
  await expect(page).toHaveURL(/\/checkout/);

  await page.locator("#customerName").fill("Pelanggan Reschedule E2E");
  await page.locator("#customerPhone").fill("081298765432");
  await page.locator("#customerEmail").fill("reschedule-e2e@example.com");
  await page.locator("#pickupLocation").fill("Kantor Pusat, Tangerang");
  await page.locator('input[name="agreedToTerms"]').check();
  await page.locator('input[name="agreedToPrivacy"]').check();
  await page.getByRole("button", { name: /Buat Pesanan & Bayar DP/i }).click();

  await page.waitForURL(/\/pesanan\/LNT-/);
  return page.url().match(/LNT-\d{8}-\d{3,}/)![0];
}

async function loginAdmin(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await page.locator("#email").fill(ADMIN_EMAIL!);
  await page.locator("#password").fill(ADMIN_PASSWORD!);
  await page.getByRole("button", { name: /Masuk/i }).click();
  await page.waitForURL(/\/admin\/dashboard/);
}

test.describe.serial("Reschedule mandiri", () => {
  test.skip(!FULL, "Set E2E_FULL=1 dengan Supabase + seed untuk menjalankan alur ini.");

  test("pengajuan kurang dari H-7 tidak tersedia", async ({ page }) => {
    await createBooking(page, isoDatePlus(4), isoDatePlus(5));
    await expect(page.getByRole("button", { name: /Ajukan Reschedule/i })).toBeDisabled();
    await expect(page.getByText(/minimal H-7/i).first()).toBeVisible();
  });

  test("reschedule kedua ditolak setelah satu kali disetujui", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Butuh E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD.");

    const code = await createBooking(page, isoDatePlus(90), isoDatePlus(91));

    await page.getByRole("button", { name: /Ajukan Reschedule/i }).click();
    await page.locator("#rs-start").fill(isoDatePlus(100));
    await page.locator("#rs-end").fill(isoDatePlus(101));
    await page.locator("#rs-reason").fill("E2E: perubahan jadwal untuk validasi batas satu kali.");
    await page.getByRole("button", { name: /^Kirim Pengajuan$/ }).click();
    await expect(page.getByText(/Pengajuan terkirim/i).first()).toBeVisible();

    await loginAdmin(page);
    await page.goto("/admin/permintaan");
    const requestCard = page
      .locator("div.rounded-xl")
      .filter({ hasText: code })
      .filter({ has: page.getByRole("button", { name: /Setujui reschedule/i }) })
      .first();
    await requestCard.getByRole("button", { name: /Setujui reschedule/i }).click();
    await expect(page.getByText(/Permintaan disetujui/i).first()).toBeVisible();

    await page.goto(`/pesanan/${code}`);
    await expect(page.getByText(/Reschedule sudah pernah digunakan/i).first()).toBeVisible();
  });
});
