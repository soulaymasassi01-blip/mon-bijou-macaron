import type { Settings } from "@/lib/types";

export const DEFAULT_SETTINGS: Settings = {
  identity: {
    brand_name: "Mon Bijou Macaron",
    baseline: "Maison de macarons — Tunisie",
    logo_media_id: null,
    logo_dark_media_id: null,
    favicon_media_id: null,
    logo_is_official: false,
  },
  contact: {
    phone: "",
    whatsapp: "",
    whatsapp_message: "Bonjour Mon Bijou Macaron, je souhaite me renseigner sur : {produit}",
    email: "",
    instagram_url: "https://www.instagram.com/mon.bijou.macaron/",
    facebook_url: "",
    tiktok_url: "",
    address: "",
  },
  ordering: { mode: "contact", summary: "", delivery_info: "", pickup_info: "", show_prices: true },
  features: {
    box_builder: false,
    events: false,
    corporate: false,
    instagram_gallery: true,
    whatsapp_button: false,
    quote_upload: true,
    story_page: false,
    announcement_bar: true,
  },
  seo: {
    default_title: "Mon Bijou Macaron — Macarons en Tunisie",
    title_template: "%s · Mon Bijou Macaron",
    default_description:
      "Mon Bijou Macaron, maison de macarons en Tunisie : découvrez nos créations, nos coffrets et nos points de vente.",
    og_media_id: null,
    google_site_verification: "",
  },
  legal: {
    company_name: "",
    legal_form: "",
    tax_id: "",
    registry: "",
    address: "",
    publisher: "",
    email: "",
    host: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
    data_host: "Supabase",
    published: false,
  },
  theme: {
    is_official: false,
    cream: "#FFFFFF",
    ivory: "#FFFFFF",
    powder: "#FBDBE5",
    rose: "#C22D66",
    pistachio: "#D1EBF1",
    cocoa: "#43264D",
    champagne: "#8CCFDB",
  },
  story: { title: "Notre histoire", intro: "", body: "", media_id: null, published: false },
  locales: { default: "fr", enabled: ["fr"], available: ["fr", "ar", "en"] },
};

export const SETTINGS_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

export function mergeSettings(rows: { key: string; value: unknown }[]): Settings {
  const out = structuredClone(DEFAULT_SETTINGS) as unknown as Record<string, Record<string, unknown>>;
  for (const row of rows) {
    if (row.key in out && row.value && typeof row.value === "object") {
      out[row.key] = { ...out[row.key], ...(row.value as Record<string, unknown>) };
    }
  }
  return out as unknown as Settings;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
export const THEME_TOKENS = ["cream", "ivory", "powder", "rose", "pistachio", "cocoa", "champagne"] as const;

/** Variables CSS issues des couleurs autorisées (paramètres). */
export function themeCss(theme: Settings["theme"]): string {
  const vars = THEME_TOKENS.map((t) => {
    const v = theme[t];
    return typeof v === "string" && HEX.test(v) ? `--color-${t}:${v};` : "";
  }).join("");
  return vars ? `:root{${vars}}` : "";
}
