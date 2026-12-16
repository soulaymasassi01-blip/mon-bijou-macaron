import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/env";
import { getSettings } from "@/lib/data/public";
import { themeCss } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: s.seo.default_title, template: s.seo.title_template || "%s · Mon Bijou Macaron" },
    description: s.seo.default_description,
    applicationName: s.identity.brand_name,
    openGraph: { siteName: s.identity.brand_name, locale: "fr_TN", type: "website" },
    verification: s.seo.google_site_verification ? { google: s.seo.google_site_verification } : undefined,
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const lang = s.locales.default || "fr";
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss(s.theme) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
