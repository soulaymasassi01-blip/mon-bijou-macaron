// Configuration déclarative des contenus administrables (partagée client/serveur).

export type FieldType =
  | "text" | "textarea" | "slug" | "number" | "price" | "boolean" | "select" | "relation"
  | "media" | "color" | "datetime" | "date" | "tags" | "hours" | "json" | "url";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: { value: string; label: string }[];
  relation?: RelationKey;
  min?: number;
  max?: number;
  maxLength?: number;
  readOnlyOnEdit?: boolean;
  adminOnly?: boolean;
  wide?: boolean;
  slugFrom?: string;
  mediaFolder?: string;
};

export type RelationKey = "categories" | "products" | "flavors" | "collections" | "occasions";

export type Group = { title: string; fields: Field[] };

export type Resource = {
  key: string;
  table: string;
  label: string;
  singular: string;
  feminine?: boolean;
  description?: string;
  groups: Group[];
  list: { name: string; label: string; kind?: "status" | "verification" | "bool" | "price" | "relation" | "color" | "date" }[];
  order: { column: string; ascending?: boolean }[];
  searchColumns: string[];
  deletable: "admin" | "staff" | false;
  creatable?: boolean;
  titleField: string;
  publicPath?: (row: Record<string, unknown>) => string | null;
};

const STATUS = [
  { value: "draft", label: "Brouillon" },
  { value: "published", label: "Publié" },
  { value: "archived", label: "Archivé" },
];
const VERIFICATION = [
  { value: "a_valider", label: "À valider" },
  { value: "source_tierce", label: "Source tierce — à valider" },
  { value: "verifie", label: "Vérifié" },
  { value: "rejete", label: "Rejeté" },
];
const AVAILABILITY = [
  { value: "disponible", label: "Disponible" },
  { value: "sur_commande", label: "Sur commande" },
  { value: "indisponible", label: "Indisponible" },
  { value: "saisonnier", label: "Saisonnier" },
];
const RIGHTS = [
  { value: "a_verifier", label: "Droits à vérifier" },
  { value: "autorise", label: "Utilisation autorisée" },
  { value: "refuse", label: "Utilisation refusée" },
];

const VERIF_HELP = "Seule une information « Vérifié » peut être publiée sur le site.";
const seo: Group = {
  title: "Référencement (facultatif)",
  fields: [
    { name: "seo_title", label: "Titre SEO", type: "text", maxLength: 70, help: "60 caractères environ. Par défaut : le nom." },
    { name: "seo_description", label: "Description SEO", type: "textarea", maxLength: 180, help: "150 à 160 caractères." },
  ],
};

export const RESOURCES: Record<string, Resource> = {
  produits: {
    key: "produits",
    table: "products",
    label: "Produits",
    singular: "produit",
    description: "Toutes les créations du catalogue. Un produit n'apparaît sur le site que s'il est « Publié » et « Vérifié ».",
    titleField: "name",
    deletable: "admin",
    order: [{ column: "updated_at", ascending: false }],
    searchColumns: ["name", "slug"],
    publicPath: (r) => `/produits/${r.slug}`,
    list: [
      { name: "name", label: "Nom" },
      { name: "category_id", label: "Catégorie", kind: "relation" },
      { name: "price_millimes", label: "Prix", kind: "price" },
      { name: "availability", label: "Disponibilité" },
      { name: "verification", label: "Vérification", kind: "verification" },
      { name: "status", label: "Statut", kind: "status" },
    ],
    groups: [
      {
        title: "Informations principales",
        fields: [
          { name: "name", label: "Nom", type: "text", required: true, maxLength: 160 },
          { name: "slug", label: "Adresse de la page (slug)", type: "slug", required: true, slugFrom: "name", help: "Ex. : coffret-12-macarons" },
          { name: "short_description", label: "Accroche", type: "textarea", maxLength: 300, wide: true },
          { name: "description", label: "Description", type: "textarea", maxLength: 5000, wide: true },
          { name: "category_id", label: "Catégorie", type: "relation", relation: "categories" },
          {
            name: "product_type", label: "Type", type: "select", required: true,
            options: [
              { value: "macaron", label: "Macaron" }, { value: "coffret", label: "Coffret" }, { value: "assortiment", label: "Assortiment" },
              { value: "creation", label: "Création gourmande" }, { value: "evenementiel", label: "Création événementielle" }, { value: "autre", label: "Autre" },
            ],
          },
          {
            name: "lifecycle", label: "Période", type: "select", required: true,
            options: [{ value: "actuel", label: "Création actuelle" }, { value: "saisonnier", label: "Collection saisonnière" }, { value: "ancienne_creation", label: "Ancienne création" }],
          },
          { name: "availability", label: "Disponibilité", type: "select", required: true, options: AVAILABILITY },
        ],
      },
      {
        title: "Prix et format",
        fields: [
          { name: "price_millimes", label: "Prix (DT)", type: "price", help: "Ex. : 43,000. Laisser vide pour afficher « Nous contacter »." },
          { name: "piece_count", label: "Nombre de pièces", type: "number", min: 1, max: 10000 },
          { name: "weight_grams", label: "Grammage (g)", type: "number", min: 1, max: 100000 },
          { name: "format", label: "Format", type: "text", maxLength: 120 },
          { name: "colors", label: "Couleurs", type: "tags", help: "Séparées par des virgules." },
        ],
      },
      {
        title: "Publication",
        fields: [
          { name: "status", label: "Statut", type: "select", required: true, options: STATUS },
          { name: "verification", label: "Vérification des informations", type: "select", required: true, options: VERIFICATION, help: VERIF_HELP },
          { name: "is_new", label: "Nouveauté", type: "boolean" },
          { name: "is_featured", label: "Mettre en avant (sélection de l'accueil)", type: "boolean" },
          { name: "featured_order", label: "Ordre dans la sélection", type: "number", min: 0, max: 1000 },
          { name: "publish_at", label: "Publier à partir du", type: "datetime", help: "Facultatif : publication programmée." },
          { name: "unpublish_at", label: "Retirer le", type: "datetime", help: "Facultatif : dépublication programmée." },
        ],
      },
      {
        title: "Source et notes internes",
        fields: [
          { name: "source_url", label: "Publication source (Instagram…)", type: "url" },
          { name: "source_published_at", label: "Date de la publication source", type: "date" },
          { name: "internal_notes", label: "Notes internes (jamais publiées)", type: "textarea", wide: true },
        ],
      },
      seo,
    ],
  },

  categories: {
    key: "categories",
    table: "categories",
    label: "Catégories",
    singular: "catégorie",
    feminine: true,
    description: "Les catégories publiées apparaissent automatiquement dans le menu et le catalogue.",
    titleField: "name",
    deletable: "admin",
    order: [{ column: "sort_order" }, { column: "name" }],
    searchColumns: ["name", "slug"],
    publicPath: (r) => `/categories/${r.slug}`,
    list: [
      { name: "name", label: "Nom" },
      { name: "parent_id", label: "Catégorie parente", kind: "relation" },
      { name: "sort_order", label: "Ordre" },
      { name: "show_in_menu", label: "Menu", kind: "bool" },
      { name: "status", label: "Statut", kind: "status" },
    ],
    groups: [
      {
        title: "Catégorie",
        fields: [
          { name: "name", label: "Nom", type: "text", required: true, maxLength: 120 },
          { name: "slug", label: "Adresse (slug)", type: "slug", required: true, slugFrom: "name" },
          { name: "parent_id", label: "Catégorie parente (pour une sous-catégorie)", type: "relation", relation: "categories" },
          { name: "description", label: "Description", type: "textarea", wide: true },
          { name: "cover_media_id", label: "Image de couverture", type: "media", mediaFolder: "macarons" },
          { name: "sort_order", label: "Ordre d'affichage", type: "number", min: 0, max: 10000 },
          { name: "status", label: "Statut", type: "select", required: true, options: STATUS },
          { name: "show_in_menu", label: "Afficher dans le menu", type: "boolean" },
        ],
      },
      seo,
    ],
  },

  collections: {
    key: "collections",
    table: "collections",
    label: "Collections",
    singular: "collection",
    feminine: true,
    description: "Collections saisonnières et éditions limitées, avec publication et expiration programmées.",
    titleField: "name",
    deletable: "admin",
    order: [{ column: "sort_order" }, { column: "starts_at", ascending: false }],
    searchColumns: ["name", "slug"],
    publicPath: (r) => `/collections/${r.slug}`,
    list: [
      { name: "name", label: "Nom" },
      { name: "starts_at", label: "Début", kind: "date" },
      { name: "ends_at", label: "Fin", kind: "date" },
      { name: "verification", label: "Vérification", kind: "verification" },
      { name: "status", label: "Statut", kind: "status" },
    ],
    groups: [
      {
        title: "Collection",
        fields: [
          { name: "name", label: "Nom", type: "text", required: true },
          { name: "slug", label: "Adresse (slug)", type: "slug", required: true, slugFrom: "name" },
          { name: "description", label: "Description", type: "textarea", wide: true },
          { name: "banner_media_id", label: "Bannière", type: "media", mediaFolder: "collections" },
          { name: "is_seasonal", label: "Collection saisonnière", type: "boolean" },
          { name: "starts_at", label: "Date de début", type: "datetime" },
          { name: "ends_at", label: "Date de fin", type: "datetime" },
          { name: "sort_order", label: "Ordre d'affichage", type: "number", min: 0, max: 10000 },
          { name: "status", label: "Statut", type: "select", required: true, options: STATUS },
          { name: "verification", label: "Vérification", type: "select", required: true, options: VERIFICATION, help: VERIF_HELP },
        ],
      },
      seo,
    ],
  },

  saveurs: {
    key: "saveurs",
    table: "flavors",
    label: "Saveurs",
    singular: "saveur",
    feminine: true,
    description: "Le nuancier des saveurs. Une saveur peut être associée à plusieurs produits et coffrets.",
    titleField: "name",
    deletable: "admin",
    order: [{ column: "sort_order" }, { column: "name" }],
    searchColumns: ["name", "slug"],
    publicPath: (r) => `/saveurs#${r.slug}`,
    list: [
      { name: "color_hex", label: "", kind: "color" },
      { name: "name", label: "Nom" },
      { name: "is_available", label: "Disponible", kind: "bool" },
      { name: "verification", label: "Vérification", kind: "verification" },
      { name: "status", label: "Statut", kind: "status" },
    ],
    groups: [
      {
        title: "Saveur",
        fields: [
          { name: "name", label: "Nom", type: "text", required: true },
          { name: "slug", label: "Adresse (slug)", type: "slug", required: true, slugFrom: "name" },
          { name: "description", label: "Description", type: "textarea", wide: true },
          { name: "color_hex", label: "Couleur associée", type: "color" },
          { name: "media_id", label: "Photographie du macaron", type: "media", mediaFolder: "macarons" },
          { name: "is_available", label: "Disponible", type: "boolean" },
          { name: "extra_price_millimes", label: "Supplément éventuel (DT / pièce)", type: "price" },
          { name: "sort_order", label: "Ordre", type: "number", min: 0, max: 10000 },
        ],
      },
      {
        title: "Allergènes (information vérifiée uniquement)",
        fields: [
          { name: "allergens_info", label: "Allergènes", type: "textarea", wide: true, help: "Ne renseigner que des informations confirmées par la maison." },
          { name: "allergens_verified", label: "Information allergènes vérifiée (affichée sur le site)", type: "boolean" },
        ],
      },
      {
        title: "Publication",
        fields: [
          { name: "status", label: "Statut", type: "select", required: true, options: STATUS },
          { name: "verification", label: "Vérification", type: "select", required: true, options: VERIFICATION, help: VERIF_HELP },
          { name: "internal_notes", label: "Notes internes", type: "textarea", wide: true },
        ],
      },
    ],
  },

  coffrets: {
    key: "coffrets",
    table: "gift_boxes",
    label: "Coffrets",
    singular: "coffret",
    description: "Formats de coffrets et règles de composition (utilisées par « Composer mon coffret »).",
    titleField: "name",
    deletable: "admin",
    order: [{ column: "sort_order" }, { column: "capacity" }],
    searchColumns: ["name", "slug"],
    publicPath: (r) => `/coffrets#${r.slug}`,
    list: [
      { name: "name", label: "Nom" },
      { name: "capacity", label: "Capacité" },
      { name: "price_millimes", label: "Prix", kind: "price" },
      { name: "allow_custom_composition", label: "Composable", kind: "bool" },
      { name: "status", label: "Statut", kind: "status" },
    ],
    groups: [
      {
        title: "Coffret",
        fields: [
          { name: "name", label: "Nom", type: "text", required: true },
          { name: "slug", label: "Adresse (slug)", type: "slug", required: true, slugFrom: "name" },
          { name: "description", label: "Description", type: "textarea", wide: true },
          { name: "media_id", label: "Photographie", type: "media", mediaFolder: "coffrets" },
          { name: "product_id", label: "Fiche produit liée (facultatif)", type: "relation", relation: "products" },
          { name: "capacity", label: "Capacité (nombre de macarons)", type: "number", required: true, min: 1, max: 500 },
          { name: "price_millimes", label: "Prix de base (DT)", type: "price", help: "Vide : « prix communiqué par la boutique »." },
          { name: "availability", label: "Disponibilité", type: "select", required: true, options: AVAILABILITY },
        ],
      },
      {
        title: "Règles de composition",
        fields: [
          { name: "allow_custom_composition", label: "Le client peut composer ce coffret", type: "boolean" },
          { name: "min_flavors", label: "Nombre minimum de saveurs", type: "number", required: true, min: 1, max: 100 },
          { name: "max_flavors", label: "Nombre maximum de saveurs", type: "number", min: 1, max: 100 },
          { name: "max_per_flavor", label: "Maximum par saveur", type: "number", min: 1, max: 500 },
          { name: "allow_message", label: "Message personnalisé possible", type: "boolean" },
          { name: "message_max_length", label: "Longueur maximale du message", type: "number", required: true, min: 0, max: 1000 },
        ],
      },
      {
        title: "Publication",
        fields: [
          { name: "sort_order", label: "Ordre", type: "number", min: 0, max: 10000 },
          { name: "status", label: "Statut", type: "select", required: true, options: STATUS },
          { name: "verification", label: "Vérification", type: "select", required: true, options: VERIFICATION, help: VERIF_HELP },
        ],
      },
    ],
  },

  occasions: {
    key: "occasions",
    table: "occasions",
    label: "Occasions",
    singular: "occasion",
    feminine: true,
    description: "N'activez que les occasions réellement prises en charge par la maison.",
    titleField: "name",
    deletable: "admin",
    order: [{ column: "sort_order" }],
    searchColumns: ["name", "slug"],
    list: [
      { name: "name", label: "Nom" },
      { name: "sort_order", label: "Ordre" },
      { name: "is_active", label: "Active (visible)", kind: "bool" },
    ],
    groups: [
      {
        title: "Occasion",
        fields: [
          { name: "name", label: "Nom", type: "text", required: true },
          { name: "slug", label: "Adresse (slug)", type: "slug", required: true, slugFrom: "name" },
          { name: "description", label: "Description", type: "textarea", wide: true },
          { name: "cover_media_id", label: "Image", type: "media" },
          { name: "sort_order", label: "Ordre", type: "number", min: 0, max: 10000 },
          { name: "is_active", label: "Prise en charge par la maison (affichée sur le site)", type: "boolean" },
        ],
      },
    ],
  },

  boutiques: {
    key: "boutiques",
    table: "stores",
    label: "Boutiques",
    singular: "boutique",
    feminine: true,
    description: "Points de vente affichés sur le site, dans le pied de page et dans les données Google (LocalBusiness).",
    titleField: "name",
    deletable: "admin",
    order: [{ column: "sort_order" }],
    searchColumns: ["name", "city"],
    publicPath: (r) => `/boutiques#${r.slug}`,
    list: [
      { name: "name", label: "Nom" },
      { name: "city", label: "Ville" },
      { name: "phone", label: "Téléphone" },
      { name: "verification", label: "Vérification", kind: "verification" },
      { name: "status", label: "Statut", kind: "status" },
    ],
    groups: [
      {
        title: "Boutique",
        fields: [
          { name: "name", label: "Nom", type: "text", required: true },
          { name: "slug", label: "Identifiant (slug)", type: "slug", required: true, slugFrom: "name" },
          { name: "kind", label: "Type", type: "select", required: true, options: [{ value: "boutique", label: "Boutique" }, { value: "point_de_vente", label: "Point de vente" }, { value: "corner", label: "Corner" }] },
          { name: "address_line", label: "Adresse", type: "text" },
          { name: "postal_code", label: "Code postal", type: "text", maxLength: 10 },
          { name: "city", label: "Ville", type: "text" },
          { name: "phone", label: "Téléphone", type: "text", maxLength: 30 },
          { name: "email", label: "E-mail", type: "text" },
          { name: "opening_hours", label: "Horaires", type: "hours", wide: true },
          { name: "media_id", label: "Photographie", type: "media", mediaFolder: "boutiques" },
        ],
      },
      {
        title: "Localisation",
        fields: [
          { name: "google_maps_url", label: "Lien Google Maps", type: "url" },
          { name: "latitude", label: "Latitude", type: "number", min: -90, max: 90 },
          { name: "longitude", label: "Longitude", type: "number", min: -180, max: 180 },
        ],
      },
      {
        title: "Publication",
        fields: [
          { name: "sort_order", label: "Ordre", type: "number", min: 0, max: 1000 },
          { name: "status", label: "Statut", type: "select", required: true, options: STATUS },
          { name: "verification", label: "Vérification", type: "select", required: true, options: VERIFICATION, help: VERIF_HELP },
          { name: "internal_notes", label: "Notes internes", type: "textarea", wide: true },
        ],
      },
    ],
  },

  instagram: {
    key: "instagram",
    table: "instagram_posts",
    label: "Instagram",
    singular: "publication",
    feminine: true,
    description: "Publications Instagram sources : importez la photo autorisée, associez-la à un produit, choisissez celles de la galerie.",
    titleField: "url",
    deletable: "staff",
    order: [{ column: "posted_at", ascending: false }, { column: "created_at", ascending: false }],
    searchColumns: ["url", "caption"],
    list: [
      { name: "url", label: "Publication" },
      { name: "posted_at", label: "Date", kind: "date" },
      { name: "product_id", label: "Produit", kind: "relation" },
      { name: "processing_status", label: "Traitement" },
      { name: "show_in_gallery", label: "Galerie", kind: "bool" },
      { name: "rights_status", label: "Droits" },
    ],
    groups: [
      {
        title: "Publication",
        fields: [
          { name: "url", label: "URL de la publication", type: "url", required: true, help: "https://www.instagram.com/p/…" },
          { name: "posted_at", label: "Date de publication", type: "date" },
          { name: "media_type", label: "Type", type: "select", required: true, options: [{ value: "image", label: "Photo" }, { value: "carrousel", label: "Carrousel" }, { value: "reel", label: "Reel" }, { value: "story", label: "Story à la une" }] },
          { name: "caption", label: "Description / légende", type: "textarea", wide: true },
          { name: "media_id", label: "Photo importée (téléversée, sans dépendre d'Instagram)", type: "media", mediaFolder: "instagram" },
        ],
      },
      {
        title: "Traitement",
        fields: [
          { name: "product_id", label: "Produit associé", type: "relation", relation: "products" },
          { name: "processing_status", label: "État", type: "select", required: true, options: [{ value: "a_traiter", label: "À traiter" }, { value: "associe", label: "Associée à un produit" }, { value: "ignore", label: "Ignorée" }] },
          { name: "rights_status", label: "Droits de réutilisation", type: "select", required: true, options: RIGHTS },
          { name: "show_in_gallery", label: "Afficher dans la galerie du site", type: "boolean", help: "Nécessite des droits « autorisés » et une photo importée." },
          { name: "sort_order", label: "Ordre", type: "number", min: 0, max: 10000 },
          { name: "notes", label: "Notes", type: "textarea", wide: true },
        ],
      },
    ],
  },

  annonces: {
    key: "annonces",
    table: "banners",
    label: "Annonces",
    singular: "annonce",
    feminine: true,
    description: "Barre d'annonce en haut du site (nouvelle collection, information, offre). La première annonce active est affichée.",
    titleField: "message",
    deletable: "staff",
    order: [{ column: "sort_order" }, { column: "created_at", ascending: false }],
    searchColumns: ["message"],
    list: [
      { name: "message", label: "Message" },
      { name: "starts_at", label: "Début", kind: "date" },
      { name: "ends_at", label: "Fin", kind: "date" },
      { name: "is_active", label: "Active", kind: "bool" },
    ],
    groups: [
      {
        title: "Annonce",
        fields: [
          { name: "message", label: "Message", type: "text", required: true, maxLength: 240, wide: true },
          { name: "kind", label: "Type", type: "select", required: true, options: [{ value: "annonce", label: "Annonce" }, { value: "promo", label: "Offre" }, { value: "information", label: "Information" }] },
          { name: "link_label", label: "Texte du lien", type: "text", maxLength: 60 },
          { name: "link_href", label: "Lien", type: "text", help: "Ex. : /collections/fin-d-annee" },
          { name: "starts_at", label: "Afficher à partir du", type: "datetime" },
          { name: "ends_at", label: "Jusqu'au", type: "datetime" },
          { name: "sort_order", label: "Priorité (0 = la plus haute)", type: "number", min: 0, max: 1000 },
          { name: "is_active", label: "Active", type: "boolean" },
        ],
      },
    ],
  },

  sections: {
    key: "sections",
    table: "homepage_sections",
    label: "Page d'accueil",
    singular: "section",
    feminine: true,
    description: "Contenus, visuels, ordre et visibilité des sections de la page d'accueil.",
    titleField: "label",
    deletable: "admin",
    order: [{ column: "sort_order" }],
    searchColumns: ["label", "title"],
    publicPath: () => "/",
    list: [
      { name: "sort_order", label: "Ordre" },
      { name: "label", label: "Section" },
      { name: "title", label: "Titre" },
      { name: "is_visible", label: "Visible", kind: "bool" },
    ],
    groups: [
      {
        title: "Section",
        fields: [
          { name: "key", label: "Identifiant technique", type: "text", required: true, readOnlyOnEdit: true, help: "hero, univers, selection, saveurs, art_offrir, collections, savoir_faire, evenements, entreprises, instagram, boutiques — ou un identifiant libre pour un bloc éditorial." },
          { name: "label", label: "Nom (interne)", type: "text", required: true },
          { name: "is_visible", label: "Visible", type: "boolean" },
          { name: "sort_order", label: "Ordre", type: "number", min: 0, max: 1000 },
        ],
      },
      {
        title: "Textes",
        fields: [
          { name: "eyebrow", label: "Sur-titre", type: "text" },
          { name: "title", label: "Titre", type: "text", wide: true },
          { name: "subtitle", label: "Sous-titre", type: "textarea", wide: true },
          { name: "body", label: "Texte", type: "textarea", wide: true },
        ],
      },
      {
        title: "Boutons",
        fields: [
          { name: "cta_label", label: "Bouton principal — texte", type: "text" },
          { name: "cta_href", label: "Bouton principal — lien", type: "text" },
          { name: "cta2_label", label: "Bouton secondaire — texte", type: "text" },
          { name: "cta2_href", label: "Bouton secondaire — lien", type: "text" },
        ],
      },
      {
        title: "Visuels",
        fields: [
          { name: "media_id", label: "Photographie", type: "media", mediaFolder: "bannieres" },
          { name: "video_media_id", label: "Vidéo (prioritaire sur la photo)", type: "media", mediaFolder: "videos" },
          { name: "settings", label: "Réglages avancés (JSON)", type: "json", wide: true, help: "Ex. : {\"limit\": 8} ou {\"offers\": [\"Pyramides de macarons\", \"Cadeaux invités\"]}" },
        ],
      },
    ],
  },
};

export const RESOURCE_LIST = Object.values(RESOURCES);

export function allFields(r: Resource) {
  return r.groups.flatMap((g) => g.fields);
}
