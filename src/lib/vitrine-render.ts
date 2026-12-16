import { VITRINE_TEMPLATE } from "./vitrine-template";
import type { Vitrine } from "./vitrine";

/** Échappement HTML (texte et attributs). */
export function h(value: string | number): string {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** JSON sûr à placer dans un <script>. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").split(String.fromCharCode(0x2028)).join("\\u2028").split(String.fromCharCode(0x2029)).join("\\u2029");
}

/** Adresse d'une image : chemin du site (/img/…) ou URL https de la médiathèque. */
function src(url: string): string {
  return h(url);
}

/** Produit la page publique à partir du contenu de la vitrine. */
export function renderVitrine(v: Vitrine): string {
  const t = v.texts;
  const c = v.contact;
  const ig = c.instagram;

  const noel = t.noel_visible
    ? `<section class="noel"><figure><img loading="lazy" src="${src(t.noel_image)}" alt="${h(t.noel_alt)}"></figure><div><h2>${h(t.noel_title)}</h2><p>${h(t.noel_text)}</p><button class="btn" data-go="${h(t.noel_category)}">${h(t.noel_button)}</button></div></section>`
    : "";

  const maison =
    `<div><h2>${h(t.maison_title)}</h2><p class="lead">${h(t.maison_text1)}</p><p class="lead">${h(t.maison_text2)}</p></div>` +
    `<figure><img loading="lazy" src="${src(t.maison_image1)}" alt="${h(t.maison_alt1)}"><figcaption>${h(t.maison_caption1)}</figcaption></figure>` +
    `<figure><img loading="lazy" src="${src(t.maison_image2)}" alt="${h(t.maison_alt2)}"><figcaption>${h(t.maison_caption2)}</figcaption></figure>`;

  const shops = v.shops
    .map(
      (s) =>
        `<article class="shop"><img loading="lazy" src="${src(s.image)}" alt="${h(s.image_alt)}"><div><h3>${h(s.name)}</h3><p>${h(s.kind)}</p><p>${h(s.hours_label)}</p><p class="open" data-h="${s.open_hour}-${s.close_hour}"></p>${s.map_url ? `<a href="${h(s.map_url)}">Voir l’itinéraire</a>` : ""}</div></article>`,
    )
    .join("\n");

  const reach =
    `<p><strong>${h(c.phone)}</strong>${h(c.phone_label)}</p>` +
    `<p><strong><a href="https://www.instagram.com/${h(ig)}/">@${h(ig)}</a></strong>${h(c.instagram_label)}</p>` +
    (c.glovo_url ? `<p><strong><a href="${h(c.glovo_url)}">Glovo</a></strong>${h(c.glovo_label)}</p>` : "");

  const data = {
    texts: { all_image: t.all_image, box_image: t.box_image, pickup_note: t.pickup_note, on_order_note: t.on_order_note },
    contact: { phone: c.phone, instagram: ig },
    categories: v.categories,
    products: v.products.filter((p) => p.visible),
    flavors: v.flavors,
    sizes: v.sizes,
  };

  const parts: Record<string, string> = {
    TITLE: h(t.page_title),
    META_DESC: h(t.meta_description),
    LOGO: src(t.logo),
    HERO_TITLE: h(t.hero_title),
    HERO_TEXT: h(t.hero_text),
    HERO_IMG: src(t.hero_image),
    HERO_ALT: h(t.hero_alt),
    PRICE_NOTE: t.price_note ? `<p class="note" style="margin-top:28px">${h(t.price_note)}</p>` : "",
    NOEL: noel,
    EV_IMG: src(t.events_image),
    EV_ALT: h(t.events_alt),
    EV_TITLE: h(t.events_title),
    EV_TEXT: h(t.events_text),
    MAISON: maison,
    SHOPS: shops,
    REACH: reach,
    IG: h(ig),
    FB_LINK: c.facebook_url ? `<a href="${h(c.facebook_url)}">Facebook</a>` : "",
    ALLERGEN: t.allergen_note ? `<p>${h(t.allergen_note)}</p>` : "",
    PICKUP_OPTIONS: v.shops.map((s) => `<option>${h(s.name)}</option>`).join(""),
    PHONE: h(c.phone),
    DATA: scriptJson(data),
  };
  return VITRINE_TEMPLATE.replace(/@@([A-Z_]+)@@/g, (m, key: string) => (key in parts ? parts[key] : m));
}
