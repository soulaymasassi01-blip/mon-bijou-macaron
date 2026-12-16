import { AnnouncementBar } from "@/components/site/AnnouncementBar";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { getActiveBanners, getMediaById, getSettings, getStores } from "@/lib/data/public";
import { getNavigation } from "@/lib/data/nav";
import { localBusinessJsonLd } from "@/lib/seo";
import { mediaUrl } from "@/lib/media";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, nav, banners, stores] = await Promise.all([getSettings(), getNavigation(), getActiveBanners(), getStores()]);
  const [logo, logoDark] = await Promise.all([
    getMediaById(settings.identity.logo_media_id),
    getMediaById(settings.identity.logo_dark_media_id),
  ]);
  const logoUrl = mediaUrl(logo);
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-ivory focus:px-4 focus:py-2">
        Aller au contenu
      </a>
      {settings.features.announcement_bar ? <AnnouncementBar banners={banners} /> : null}
      <SiteHeader nav={nav} logoUrl={logoUrl} brandName={settings.identity.brand_name} showStores={stores.length > 0} />
      <main id="contenu" className="flex-1">{children}</main>
      <SiteFooter settings={settings} nav={nav} stores={stores} logoUrl={mediaUrl(logoDark) ?? logoUrl} />
      <JsonLd data={localBusinessJsonLd(settings, stores, logoUrl)} />
    </div>
  );
}
