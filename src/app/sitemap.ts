import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getActiveBuses } from "@/lib/data";

export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  { path: "", priority: 1, changeFrequency: "daily" as const },
  { path: "/cari", priority: 0.9, changeFrequency: "daily" as const },
  { path: "/cek-pesanan", priority: 0.6, changeFrequency: "monthly" as const },
  { path: "/syarat-ketentuan", priority: 0.4, changeFrequency: "yearly" as const },
  { path: "/kebijakan-privasi", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/kontak", priority: 0.7, changeFrequency: "monthly" as const },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl.replace(/\/$/, "");
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((entry) => ({
    url: `${base}${entry.path}`,
    lastModified: now,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));

  const buses = await getActiveBuses();
  const busEntries: MetadataRoute.Sitemap = buses.map((bus) => ({
    url: `${base}/bus/${bus.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries, ...busEntries];
}
