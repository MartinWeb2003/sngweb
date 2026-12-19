import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, Syne } from "next/font/google";
import { formatPrice, siteConfig, songPrice } from "@/config/site";
import { PendingOrderBar } from "@/components/PendingOrderBar";
import { SaleBanner } from "@/components/SaleBanner";
import { JsonLd } from "@/components/JsonLd";
import { Tracking } from "@/components/Tracking";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  display: "swap",
});
const syne = Syne({ variable: "--font-syne", subsets: ["latin", "latin-ext"], weight: ["700"], display: "swap" });

// Re-render pages every 10 minutes so sale prices switch back on their own when the sale ends.
export const revalidate = 600;

const title = "Personalizirana pjesma po narudžbi i animirana video čestitka | moja pjesma";
const description = `Pjesma kao poklon, napisana samo za njih: imena, uspomene i interne fore u originalnoj pjesmi već od ${formatPrice(songPrice())}. Uz to animirana video čestitka ili pozivnica spremna za WhatsApp i Viber.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: { default: title, template: `%s | ${siteConfig.brandName}` },
  description,
  keywords: [
    "personalizirana pjesma",
    "pjesma po narudžbi",
    "pjesma kao poklon",
    "animirana video pozivnica",
    "personalizirana video čestitka",
    "poklon za rođendan",
    "pitalica za kumstvo",
    "izrada jinglova",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "hr_HR",
    siteName: siteConfig.brandName,
    title,
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#fbf5ec",
  width: "device-width",
  initialScale: 1,
};

const p = siteConfig.pricing;
const organizationLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteConfig.siteUrl}/#org`,
      name: siteConfig.brandName,
      url: siteConfig.siteUrl,
      email: siteConfig.ownerEmail,
      logo: `${siteConfig.siteUrl}/icon.svg`,
      sameAs: Object.values(siteConfig.socialLinks).filter(Boolean),
    },
    {
      "@type": "Service",
      "@id": `${siteConfig.siteUrl}/#service`,
      name: "Personalizirana pjesma po narudžbi",
      serviceType: "Personalizirana pjesma i animirana video čestitka",
      provider: { "@id": `${siteConfig.siteUrl}/#org` },
      areaServed: { "@type": "Country", name: "Hrvatska" },
      availableLanguage: "hr",
      offers: [
        { "@type": "Offer", name: "Personalizirana pjesma (MP3)", price: songPrice(), priceCurrency: "EUR" },
        {
          "@type": "Offer",
          name: "Pjesma + animirani video (MP4)",
          price: songPrice() + p.videoAddon,
          priceCurrency: "EUR",
        },
        { "@type": "Offer", name: "Hitna izrada, isporuka isti dan", price: p.expressAddon, priceCurrency: "EUR" },
      ],
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hr" className={`${inter.variable} ${jakarta.variable} ${syne.variable} antialiased`}>
      <body className="min-h-dvh font-sans">
        <JsonLd data={organizationLd} />
        <PendingOrderBar />
        <SaleBanner />
        {children}
        <Tracking />
      </body>
    </html>
  );
}
