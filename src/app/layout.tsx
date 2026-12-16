import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PO Bus Lentera Pariwisata — Sewa Bus Pariwisata",
    template: "%s | PO Bus Lentera Pariwisata",
  },
  description:
    "Sewa bus pariwisata untuk rombongan, sekolah, instansi, dan keluarga. Armada terawat, harga transparan, pemesanan online.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "PO Bus Lentera Pariwisata",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <Toaster richColors position="top-center" closeButton />
      </body>
    </html>
  );
}
