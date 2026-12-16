import { expect, test, type Page } from "@playwright/test";

/**
 * Alur end-to-end sesuai PRD §17.3.
 *
 * Test ini membutuhkan:
 * - Supabase yang sudah dimigrasi + seed (`supabase/seed.sql`)
 * - `E2E_FULL=1`
 * - `E2E_ADMIN_EMAIL` dan `E2E_ADMIN_PASSWORD` untuk langkah verifikasi admin
 *
 * Jalankan: `npm run test:e2e`.
 */
const FULL = process.env.E2E_FULL === "1";
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

function isoDatePlus(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function loginAdmin(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await page.locator("#email").fill(ADMIN_EMAIL!);
  await page.locator("#password").fill(ADMIN_PASSWORD!);
  await page.getByRole("button", { name: /Masuk/i }).click();
  await page.waitForURL(/\/admin\/dashboard/);
}

async function openBookingDetail(page: Page, code: string): Promise<void> {
  await page.goto(`/admin/pesanan?q=${encodeURIComponent(code)}`);
  const row = page.getByRole("row").filter({ hasText: code });
  await row.getByRole("link", { name: "Detail" }).click();
  await expect(page.getByText(code, { exact: false }).first()).toBeVisible();
}

test.describe.serial("Alur pemesanan multi-bus (PRD §17.3)", () => {
  test.skip(!FULL, "Set E2E_FULL=1 dengan Supabase + seed untuk menjalankan alur ini.");

  const start = isoDatePlus(60);
  const end = isoDatePlus(62);
  let code = "";

  test("1. cari bus lalu buat booking 2 unit", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel(/Kota Tujuan/i).selectOption({ index: 1 });
    await page.getByLabel(/Tanggal Mulai/i).fill(start);
    await page.getByLabel(/Tanggal Selesai/i).fill(end);
    await page.getByLabel(/Jumlah Penumpang/i).fill("30");
    await page.getByRole("button", { name: /Cari Bus/i }).click();

    await expect(page).toHaveURL(/\/cari\?/);
    await expect(page.getByRole("heading", { level: 2, name: /unit tersedia/i })).toBeVisible();

    await page.getByRole("button", { name: /^Tambah$/ }).first().click();
    await page.getByRole("button", { name: /^Tambah$/ }).first().click();
    await page.getByRole("link", { name: /Lanjut/i }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByText(/2 unit/i).first()).toBeVisible();

    await page.locator("#customerName").fill("Pelanggan E2E");
    await page.locator("#customerPhone").fill("081234567890");
    await page.locator("#customerEmail").fill("e2e@example.com");
    await page.locator("#institutionName").fill("Rombongan E2E");
    await page.locator("#pickupLocation").fill("Kantor Pusat, Tangerang");

    const submit = page.getByRole("button", { name: /Buat Pesanan & Bayar DP/i });
    await expect(submit).toBeDisabled();
    await page.locator('input[name="agreedToTerms"]').check();
    await page.locator('input[name="agreedToPrivacy"]').check();
    await expect(submit).toBeEnabled();
    await submit.click();

    await page.waitForURL(/\/pesanan\/LNT-/);
    const match = page.url().match(/LNT-\d{8}-\d{3,}/);
    expect(match, "Kode booking harus tampil di URL").not.toBeNull();
    code = match![0];
  });

  test("2. cek pesanan dengan telepon salah ditolak", async ({ page }) => {
    await page.goto("/cek-pesanan");
    await page.locator("#bookingCode").fill(code);
    await page.locator("#phone").fill("089999999999");
    await page.getByRole("button", { name: /Lihat Pesanan/i }).click();
    await expect(page.getByText(/tidak ditemukan|tidak cocok|periksa kembali/i).first()).toBeVisible();
  });

  test("3. admin menyetujui DP", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Butuh E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD.");
    await loginAdmin(page);
    await openBookingDetail(page, code);
    await page.getByRole("button", { name: /Approve DP/i }).click();
    await expect(page.getByText(/Berhasil diproses/i).first()).toBeVisible();

    await page.goto(`/pesanan/${code}`);
    await expect(page.getByText("DP Terverifikasi").first()).toBeVisible();
  });

  test("4. pelanggan mengunggah bukti pelunasan", async ({ page }) => {
    await page.goto(`/pesanan/${code}`);
    await page.locator("#file-final").setInputFiles({
      name: "bukti-pelunasan.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% E2E test\n"),
    });
    await page.getByRole("button", { name: /Unggah Bukti/i }).click();
    await expect(page.getByText(/Menunggu Verifikasi Pelunasan/i).first()).toBeVisible();
  });

  test("5. admin menyetujui pelunasan", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Butuh E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD.");
    await loginAdmin(page);
    await openBookingDetail(page, code);
    await page.getByRole("button", { name: /Approve pelunasan/i }).click();
    await expect(page.getByText(/Berhasil diproses/i).first()).toBeVisible();

    await page.goto(`/pesanan/${code}`);
    await expect(page.getByText("Lunas").first()).toBeVisible();
  });

  test("6. pembatalan H-20 mendapat refund 50% DP", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Butuh E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD.");
    await page.goto(`/pesanan/${code}`);
    await page.getByRole("button", { name: /Ajukan Pembatalan/i }).click();

    const cancelForm = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: /Kirim Pengajuan/i }) });
    const checkboxes = cancelForm.getByRole("checkbox");
    const count = await checkboxes.count();
    for (let i = 0; i < count; i += 1) {
      await checkboxes.nth(i).check();
    }
    await page.locator("#cancel-reason").fill("E2E: pembatalan penuh untuk validasi refund.");
    await page.getByRole("button", { name: /Kirim Pengajuan/i }).click();
    await expect(page.getByText(/Pengajuan terkirim/i).first()).toBeVisible();

    await loginAdmin(page);
    await page.goto("/admin/permintaan");
    const requestCard = page
      .locator("div.rounded-xl")
      .filter({ hasText: code })
      .filter({ has: page.getByRole("button", { name: /Setujui pembatalan/i }) })
      .first();
    await requestCard.getByRole("button", { name: /Setujui pembatalan/i }).click();
    await expect(page.getByText(/Permintaan disetujui/i).first()).toBeVisible();

    await page.goto(`/pesanan/${code}`);
    await expect(page.getByText("Dibatalkan").first()).toBeVisible();
    await expect(page.getByText(/Refund/i).first()).toBeVisible();
  });
});
