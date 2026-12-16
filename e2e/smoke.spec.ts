import { expect, test } from "@playwright/test";

/**
 * Smoke test yang selalu dapat dijalankan tanpa Supabase.
 * Memastikan halaman publik inti, SEO, dan guard admin hidup.
 */
test.describe("Halaman publik & SEO", () => {
  test("beranda menampilkan hero dan widget pencarian", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: /Sewa bus pariwisata/i }),
    ).toBeVisible();
    await expect(page.getByLabel(/Kota Tujuan/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Cari Bus/i })).toBeVisible();
  });

  test("robots.txt menunjuk sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.ok()).toBeTruthy();
    const body = await response.text();
    expect(body).toContain("Sitemap:");
    expect(body).toContain("Disallow: /admin");
  });

  test("sitemap.xml memuat URL publik", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBeTruthy();
    const body = await response.text();
    expect(body).toContain("<urlset");
    expect(body).toContain("/syarat-ketentuan");
  });

  test("halaman legal dapat dibuka", async ({ page }) => {
    await page.goto("/syarat-ketentuan");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Syarat/i);

    await page.goto("/kebijakan-privasi");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Kebijakan Privasi/i);
  });

  test("admin tanpa sesi diarahkan ke login", async ({ page }) => {
    await page.goto("/admin/pesanan");
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("heading", { name: /Panel Admin/i })).toBeVisible();
  });
});
