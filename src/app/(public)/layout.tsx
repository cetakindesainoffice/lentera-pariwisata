import { getSettings } from "@/lib/data";
import { env } from "@/lib/env";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.company_name,
    legalName: settings.legal_name ?? undefined,
    url: env.siteUrl.replace(/\/$/, ""),
    image: settings.logo_url ?? undefined,
    telephone: settings.phone ?? settings.whatsapp ?? undefined,
    email: settings.email ?? undefined,
    address: settings.address
      ? {
          "@type": "PostalAddress",
          streetAddress: settings.address,
          addressCountry: "ID",
        }
      : undefined,
    priceRange: "Rp",
    areaServed: "Indonesia",
  };

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader settings={settings} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}
