import { Mail, Phone } from "lucide-react";
import { InstagramIcon as Instagram } from "@/components/ui/InstagramIcon";
import { ContactForm } from "@/components/site/forms/ContactForm";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getProductBySlug, getSettings, getStores } from "@/lib/data/public";
import { telHref, whatsappHref } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Contactez Mon Bijou Macaron : une question sur nos créations, un coffret, une commande ou un événement.",
  path: "/contact",
});

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const sp = await searchParams;
  const slug = typeof sp.produit === "string" ? sp.produit : undefined;
  const variant = typeof sp.variante === "string" ? sp.variante.slice(0, 120) : undefined;
  const [settings, stores, product] = await Promise.all([getSettings(), getStores(), slug ? getProductBySlug(slug) : null]);
  const c = settings.contact;
  const subject = sp.objet === "devis" && product ? `Demande de devis — ${product.name}` : typeof sp.sujet === "string" ? sp.sujet.slice(0, 160) : undefined;
  return (
    <div className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Contact" }]} />
      <div className="mt-8 grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="eyebrow">Écrivez-nous</p>
          <h1 className="display-lg mt-4">Contact</h1>
          <p className="lead mt-6 max-w-md">Une question, une envie, une occasion à célébrer ? Laissez-nous un message, nous vous répondons rapidement.</p>
          {settings.ordering.summary ? <p className="mt-6 border-l-2 border-champagne pl-4 text-sm text-cocoa-soft">{settings.ordering.summary}</p> : null}
          <ul className="mt-10 space-y-4">
            {c.phone ? <li><a className="flex items-center gap-3 link-underline w-fit" href={telHref(c.phone)}><Phone className="size-4" strokeWidth={1.4} aria-hidden />{c.phone}</a></li> : null}
            {settings.features.whatsapp_button && c.whatsapp ? (
              <li><a className="flex items-center gap-3 link-underline w-fit" href={whatsappHref(c.whatsapp, "Bonjour Mon Bijou Macaron,")} target="_blank" rel="noopener noreferrer"><Phone className="size-4" strokeWidth={1.4} aria-hidden />WhatsApp</a></li>
            ) : null}
            {c.email ? <li><a className="flex items-center gap-3 link-underline w-fit" href={`mailto:${c.email}`}><Mail className="size-4" strokeWidth={1.4} aria-hidden />{c.email}</a></li> : null}
            {c.instagram_url ? <li><a className="flex items-center gap-3 link-underline w-fit" href={c.instagram_url} target="_blank" rel="noopener noreferrer"><Instagram className="size-4" strokeWidth={1.4} aria-hidden />@mon.bijou.macaron</a></li> : null}
          </ul>
          {stores.length ? (
            <div className="mt-10 border-t border-line pt-8">
              <p className="eyebrow">Nos adresses</p>
              <ul className="mt-4 space-y-3 text-sm">
                {stores.map((s) => (
                  <li key={s.id}><a href={`/boutiques#${s.slug}`} className="link-underline"><span className="font-display text-xl">{s.name}</span></a> — {[s.address_line, s.city].filter(Boolean).join(", ")}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          {product ? (
            <p className="mb-6 border border-line bg-ivory px-4 py-3 text-sm">
              Votre demande concerne : <strong className="font-medium">{product.name}</strong>{variant ? ` — ${variant}` : ""}
            </p>
          ) : null}
          <ContactForm productSlug={product?.slug} productName={product?.name} variant={variant} subject={subject} />
        </div>
      </div>
    </div>
  );
}
