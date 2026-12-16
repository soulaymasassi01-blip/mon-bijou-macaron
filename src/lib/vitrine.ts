import { z } from "zod";

/**
 * Contenu du site vitrine (page unique issue de la maquette de la propriétaire).
 * Stocké dans site_settings, clé « vitrine », et modifiable dans l'admin
 * (Site vitrine). Les valeurs par défaut reproduisent exactement la maquette.
 */

const IMG = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^\/img\/[\w.-]+$/.test(v) || /^https:\/\/[^\s"'<>]+$/.test(v), "Photo invalide.");
const TEXT = (max: number) => z.string().trim().max(max);
const SLUG = z.string().trim().regex(/^[a-z0-9][a-z0-9-]{0,59}$/, "Identifiant : minuscules, chiffres et tirets.");
const COLOR = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Couleur #RRGGBB attendue.");
const PRICE = z.coerce.number().min(0, "Prix positif attendu.").max(100000).refine((n) => Math.round(n * 1000) === n * 1000, "3 décimales au plus.");

export const productSchema = z.object({
  id: SLUG,
  name: TEXT(120).min(1, "Nom obligatoire."),
  category: z.string().trim().max(60),
  price: PRICE,
  description: TEXT(300),
  image: IMG,
  featured: z.coerce.number().int().min(0).max(999).default(0),
  on_order: z.boolean().default(false),
  visible: z.boolean().default(true),
});
export const categorySchema = z.object({ key: SLUG, name: TEXT(40).min(1, "Nom obligatoire."), image: IMG });
export const flavorSchema = z.object({ name: TEXT(40).min(1, "Nom obligatoire."), shell: COLOR, filling: COLOR, image: IMG });
export const sizeSchema = z.object({ count: z.coerce.number().int().min(1).max(60), price: PRICE });
export const shopSchema = z.object({
  name: TEXT(60).min(1, "Nom obligatoire."),
  kind: TEXT(80),
  hours_label: TEXT(80),
  open_hour: z.coerce.number().int().min(0).max(23),
  close_hour: z.coerce.number().int().min(1).max(24),
  map_url: z.string().trim().max(500).refine((v) => v === "" || /^https:\/\/[^\s"'<>]+$/.test(v), "Lien https:// attendu."),
  image: IMG,
  image_alt: TEXT(200),
});

export const textsSchema = z.object({
  page_title: TEXT(80).min(1),
  meta_description: TEXT(300),
  logo: IMG,
  hero_title: TEXT(120).min(1),
  hero_text: TEXT(400),
  hero_image: IMG,
  hero_alt: TEXT(200),
  price_note: TEXT(200),
  noel_visible: z.boolean(),
  noel_title: TEXT(120),
  noel_text: TEXT(400),
  noel_button: TEXT(60),
  noel_category: z.string().trim().max(60),
  noel_image: IMG,
  noel_alt: TEXT(200),
  events_title: TEXT(120),
  events_text: TEXT(500),
  events_image: IMG,
  events_alt: TEXT(200),
  maison_title: TEXT(160),
  maison_text1: TEXT(500),
  maison_text2: TEXT(500),
  maison_image1: IMG,
  maison_alt1: TEXT(200),
  maison_caption1: TEXT(120),
  maison_image2: IMG,
  maison_alt2: TEXT(200),
  maison_caption2: TEXT(120),
  box_image: IMG,
  all_image: IMG,
  pickup_note: TEXT(200),
  on_order_note: TEXT(200),
  allergen_note: TEXT(600),
});

export const contactSchema = z.object({
  phone: z.string().trim().regex(/^\+?[0-9 ().-]{6,25}$/, "Numéro invalide."),
  phone_label: TEXT(120),
  instagram: z.string().trim().regex(/^[a-z0-9._]{1,30}$/i, "Nom de compte Instagram invalide (sans @)."),
  instagram_label: TEXT(120),
  facebook_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\/[^\s"'<>]+$/.test(v), "Lien https:// attendu."),
  glovo_url: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\/[^\s"'<>]+$/.test(v), "Lien https:// attendu."),
  glovo_label: TEXT(120),
});

export const vitrineSchema = z.object({
  texts: textsSchema,
  contact: contactSchema,
  categories: z.array(categorySchema).max(20),
  products: z.array(productSchema).max(300),
  flavors: z.array(flavorSchema).min(1, "Au moins un parfum.").max(60),
  sizes: z.array(sizeSchema).min(1, "Au moins une taille de coffret.").max(6),
  shops: z.array(shopSchema).max(10),
});

export type Vitrine = z.infer<typeof vitrineSchema>;
export type VitrineSection = keyof Vitrine;
export const VITRINE_SECTIONS: VitrineSection[] = ["texts", "contact", "categories", "products", "flavors", "sizes", "shops"];

const P = (id: string, name: string, category: string, price: number, description: string, featured = 0): Vitrine["products"][number] => ({
  id, name, category, price, description, image: `/img/${id}.jpg`, featured,
  on_order: ["gateaux", "perso", "pyramides"].includes(category) && price > 20, visible: true,
});

export const DEFAULT_VITRINE: Vitrine = {
  texts: {
    page_title: "Mon Bijou Macaron",
    meta_description: "Maison du macaron artisanal à Tunis : coffrets, gâteaux, ice macarons et pyramides. Menzah 5 et Géant Tunis City.",
    logo: "/img/logo.png",
    hero_title: "La maison du macaron artisanal",
    hero_text: "Coffrets, gâteaux, pyramides et ice macarons, à retirer à Menzah 5 ou au Géant Tunis City, 7 jours sur 7.",
    hero_image: "/img/hero.jpg",
    hero_alt: "Macarons pistache, framboise et citron sur un présentoir blanc, entourés de bougainvilliers",
    price_note: "Prix provisoires, donnés à titre d’exemple.",
    noel_visible: true,
    noel_title: "Les petits personnages de Noël sont de retour",
    noel_text: "Père Noël, renne, lutin, sapin et bonhomme de neige : des macarons décorés, rangés dans un coffret prêt à offrir.",
    noel_button: "Voir la collection de Noël",
    noel_category: "noel",
    noel_image: "/img/noel-large.jpg",
    noel_alt: "Assiette de macarons décorés : père Noël, sapins, lutins, bonshommes de neige et ours",
    events_title: "Mariages, fiançailles, anniversaires",
    events_text: "Pyramides, number cakes et macarons personnalisés aux couleurs de votre fête. Décrivez votre projet, nous préparons le message à nous envoyer.",
    events_image: "/img/pyramides-large.jpg",
    events_alt: "Trois pyramides de macarons roses, framboise et vanille",
    maison_title: "Des coques, une poche à douille et beaucoup de patience",
    maison_text1: "Chez nous, tout part du macaron. On le garnit de purées de fruits, de pistache croquante, de caramel onctueux ou de chocolat.",
    maison_text2: "Puis on s’amuse avec : en gâteau, en glace sur un bâtonnet, en verrine à la cuillère ou en pyramide de fête.",
    maison_image1: "/img/p-choco-orange.jpg",
    maison_alt1: "Macarons glacés au chocolat, décorés d’un quartier d’orange",
    maison_caption1: "Choco-orange, un quartier posé à la main",
    maison_image2: "/img/geste-poche.jpg",
    maison_alt2: "Crème vanille et fruits pochés sur une grande coque",
    maison_caption2: "Crème vanille et fruits, pochés un par un",
    box_image: "/img/coffret-ouvert.jpg",
    all_image: "/img/hero-m.jpg",
    pickup_note: "À retirer à Menzah 5 ou au Géant Tunis City.",
    on_order_note: "Sur commande : appelez le 94 306 482 pour convenir de la date.",
    allergen_note: "Les macarons contiennent de l’amande et de l’œuf, et selon les parfums du lait, du gluten ou d’autres fruits à coque. En cas d’allergie, appelez-nous avant de commander.",
  },
  contact: {
    phone: "94 306 482",
    phone_label: "Pour commander ou poser une question",
    instagram: "mon.bijou.macaron",
    instagram_label: "Les nouveautés en photo, chaque semaine",
    facebook_url: "https://www.facebook.com/mon.bijou.macaron",
    glovo_url: "https://glovoapp.com/tn/en/tunis/mon-bijou-macaron-tie/",
    glovo_label: "Pour être livré à Tunis",
  },
  categories: [
    { key: "noel", name: "Noël", image: "/img/noel-grand.jpg" },
    { key: "coffrets", name: "Coffrets", image: "/img/coffret-ouvert.jpg" },
    { key: "mac", name: "Mac-Gourmand", image: "/img/mg-coupe.jpg" },
    { key: "ice", name: "Ice Macaron", image: "/img/ice-plateau.jpg" },
    { key: "gateaux", name: "Gâteaux", image: "/img/gateau-fruits-rouges.jpg" },
    { key: "perso", name: "Sur mesure", image: "/img/perso-sirene.jpg" },
    { key: "pyramides", name: "Pyramides", image: "/img/pyramide-fleurie.jpg" },
  ],
  products: [
    P("coffret-6", "Coffret de 6 macarons", "coffrets", 22, "La petite attention, dans son étui coloré.", 1),
    P("gateau-fruits-rouges", "Gâteau fruits rouges", "gateaux", 95, "Coques framboise, crème vanille, fraises, cerises et myrtilles.", 2),
    P("noel-12", "Coffret Noël, 12 macarons", "noel", 55, "Douze personnages décorés, dans un coffret compartimenté.", 3),
    P("mg-pistache", "Mac-Gourmand pistache chocolat", "mac", 14, "Une verrine à la cuillère : crumble pistache, mousse et ganache chocolat.", 4),
    P("ice-fraise", "Ice Macaron fraise", "ice", 9, "Deux coques croquantes, un cœur glacé à la fraise.", 5),
    P("coffret-24", "Coffret de 24 macarons", "coffrets", 78, "L’assortiment de la maison, à partager.", 6),
    P("paris-brest", "Couronne façon Paris-Brest", "gateaux", 85, "Coques aux amandes effilées, crème pralinée et noisettes.", 7),
    P("pyramide", "Pyramide de macarons", "pyramides", 180, "Vos parfums et vos couleurs, étage par étage.", 8),
    P("noel-4", "Petit coffret Noël, 4 macarons", "noel", 22, "Père Noël, sapin, ours et bonhomme de neige."),
    P("noel-grand", "Grand macaron de Noël", "noel", 12, "Un format à l’assiette, garni à la poche. Vendu à la pièce."),
    P("noel-assortiment", "Macaron décoré de Noël", "noel", 5, "Un personnage à choisir en vitrine. Vendu à la pièce."),
    P("coffret-fleuri", "Coffret fleuri", "coffrets", 75, "Macarons et fleurs fraîches dans la même boîte."),
    P("plateau", "Plateau de réception", "coffrets", 95, "Une rosace de macarons, prête à poser sur la table."),
    P("mg-mangue", "Mac-Gourmand mangue coco", "mac", 14, "Mangue fondante et noix de coco râpée."),
    P("mg-framboise", "Mac-Gourmand framboise chocolat", "mac", 14, "Framboise, crème légère et chocolat en couches."),
    P("mg-citron", "Mac-Gourmand citron", "mac", 14, "Crème légère, citron et crumble pistache."),
    P("mg-speculoos", "Mac-Gourmand Nutella spéculoos", "mac", 14, "Crème et biscuit spéculoos, cœur Nutella."),
    P("ice-chocolat", "Ice Macaron chocolat", "ice", 9, "Coques cacao et glace au chocolat."),
    P("ice-plateau", "Ice Macaron fruits des bois", "ice", 9, "Un cœur glacé aux fruits des bois, sur bâtonnet."),
    P("gateau-pistache-fraise", "Gâteau pistache fraise", "gateaux", 98, "Deux étages de crème pistache, fraises et menthe."),
    P("couronne-fruits", "Couronne pistache et fruits", "gateaux", 98, "Crème pistache, framboises, kiwi, clémentine et grenade."),
    P("couronne-vanille", "Couronne vanille framboise", "gateaux", 92, "Crème vanille, framboises, raisin et grenade."),
    P("couronne-pistache", "Couronne pistache", "gateaux", 88, "Grandes coques dorées et crème pistache."),
    P("coeur-chocolat", "Cœur au chocolat", "gateaux", 80, "Coques rouges et ganache au chocolat."),
    P("patisserie-fruits-rouges", "Pâtisserie fruits rouges", "gateaux", 16, "Crème framboise et fruits frais. Pour une personne."),
    P("grand-pistache", "Grand macaron pistache", "gateaux", 14, "Crème pistache pochée. Pour une personne."),
    P("grand-vanille", "Grand macaron vanille", "gateaux", 14, "Crème à la vanille. Pour une personne."),
    P("number-cake", "Number cake", "perso", 120, "Le chiffre de votre choix, couvert de fruits et de meringues."),
    P("perso-sirene", "Coffret personnalisé, 6 macarons", "perso", 42, "Un thème, un prénom, une couleur : décoré sur demande."),
    P("pyramide-fleurie", "Pyramide fleurie", "pyramides", 320, "Le grand format, habillé de fleurs fraîches."),
    P("pyramide-argent", "Pyramide argentée", "pyramides", 190, "Coques nature et coques argentées."),
  ],
  flavors: [
    { name: "Pistache", shell: "#b9c24a", filling: "#8d7a3c", image: "/img/p-pistache.jpg" },
    { name: "Framboise", shell: "#f0a3ae", filling: "#d4506f", image: "/img/p-framboise.jpg" },
    { name: "Chocolat noir", shell: "#6b4231", filling: "#38201a", image: "/img/p-chocolat.jpg" },
    { name: "Vanille", shell: "#f6ebcf", filling: "#fff8e4", image: "" },
    { name: "Fruits des bois", shell: "#a678ad", filling: "#e9dcea", image: "/img/p-fruits-bois.jpg" },
    { name: "Fraise", shell: "#e8697a", filling: "#c43a50", image: "/img/p-fraise.jpg" },
    { name: "Bounty", shell: "#5cc9c6", filling: "#4a2a20", image: "/img/p-bounty.jpg" },
    { name: "Crème brûlée", shell: "#eadbb6", filling: "#b98243", image: "/img/p-creme-brulee.jpg" },
    { name: "Café", shell: "#efb9a2", filling: "#5b3526", image: "/img/p-cafe.jpg" },
    { name: "Choco-orange", shell: "#855038", filling: "#e08a2c", image: "/img/p-choco-orange.jpg" },
    { name: "Pistache framboise", shell: "#c3ca5c", filling: "#d4506f", image: "" },
    { name: "Noisette", shell: "#c39a6d", filling: "#8a5c37", image: "" },
    { name: "Chocolat au lait", shell: "#a8714f", filling: "#70432d", image: "" },
    { name: "Chocolat praliné", shell: "#8f5d41", filling: "#c4925a", image: "" },
    { name: "Snickers", shell: "#cfa06c", filling: "#7a4527", image: "" },
  ],
  sizes: [
    { count: 6, price: 22 },
    { count: 12, price: 42 },
    { count: 24, price: 78 },
  ],
  shops: [
    {
      name: "Menzah 5", kind: "La boutique", hours_label: "Tous les jours, 10h à 20h", open_hour: 10, close_hour: 20,
      map_url: "https://maps.app.goo.gl/sHTuTQB26nf2cCBu6", image: "/img/boutique-menzah.jpg",
      image_alt: "Façade bleue de la boutique de Menzah 5, avec son store rayé",
    },
    {
      name: "Géant Tunis City", kind: "Le stand, dans la galerie", hours_label: "Tous les jours, 9h à 21h", open_hour: 9, close_hour: 21,
      map_url: "https://www.google.com/maps/search/?api=1&query=G%C3%A9ant+Tunis+City", image: "/img/stand-tunis-city.jpg",
      image_alt: "Comptoir bleu du stand de Tunis City, avec l’enseigne lumineuse",
    },
  ],
};

/** Complète une valeur stockée avec les valeurs par défaut, section par section. */
export function mergeVitrine(stored: unknown): Vitrine {
  const v = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_VITRINE } as Record<string, unknown>;
  for (const key of VITRINE_SECTIONS) {
    const schema = vitrineSchema.shape[key];
    const value = key === "texts" || key === "contact" ? { ...(DEFAULT_VITRINE[key] as object), ...((v[key] as object) ?? {}) } : v[key];
    if (value === undefined) continue;
    const parsed = schema.safeParse(value);
    if (parsed.success) out[key] = parsed.data;
  }
  return out as Vitrine;
}
