export type SettingField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "url" | "tel" | "email" | "bool" | "color" | "media" | "select" | "list";
  help?: string;
  options?: { value: string; label: string }[];
  max?: number;
};

export type SettingGroup = { key: string; anchor: string; title: string; description?: string; fields: SettingField[]; isPublic: boolean };

export const SETTING_GROUPS: SettingGroup[] = [
  {
    key: "identity", anchor: "identite", title: "Identité", isPublic: true,
    description: "Logo officiel uniquement (fichier fourni par la marque). Sans logo, le nom est affiché en typographie.",
    fields: [
      { name: "brand_name", label: "Nom de la marque", type: "text", max: 80 },
      { name: "baseline", label: "Signature", type: "text", max: 120 },
      { name: "logo_media_id", label: "Logo (fond clair)", type: "media" },
      { name: "logo_dark_media_id", label: "Logo (fond sombre)", type: "media" },
      { name: "favicon_media_id", label: "Favicon (carré, PNG ou SVG)", type: "media" },
      { name: "logo_is_official", label: "Je confirme que ce logo est le logo officiel fourni par la marque", type: "bool" },
    ],
  },
  {
    key: "contact", anchor: "contact", title: "Coordonnées et réseaux", isPublic: true,
    description: "N'indiquez que des coordonnées confirmées par la marque : elles sont publiées sur le site.",
    fields: [
      { name: "phone", label: "Téléphone principal", type: "tel", help: "Format international conseillé : +216 xx xxx xxx" },
      { name: "whatsapp", label: "Numéro WhatsApp", type: "tel", help: "Le bouton WhatsApp s'active aussi dans « Fonctionnalités »." },
      { name: "whatsapp_message", label: "Message WhatsApp prérempli", type: "textarea", help: "{produit} est remplacé par le nom du produit." },
      { name: "email", label: "E-mail public", type: "email" },
      { name: "address", label: "Adresse générale (facultatif)", type: "textarea" },
      { name: "instagram_url", label: "Instagram", type: "url" },
      { name: "facebook_url", label: "Facebook", type: "url" },
      { name: "tiktok_url", label: "TikTok", type: "url" },
    ],
  },
  {
    key: "ordering", anchor: "commande", title: "Modalités de commande", isPublic: true,
    description: "Pas de paiement en ligne : décrivez comment commander (téléphone, boutique, plateformes…).",
    fields: [
      { name: "mode", label: "Mode", type: "select", options: [{ value: "contact", label: "Sur demande (contact / devis)" }, { value: "boutique", label: "En boutique uniquement" }] },
      { name: "summary", label: "Comment commander", type: "textarea" },
      { name: "delivery_info", label: "Livraison", type: "textarea" },
      { name: "pickup_info", label: "Retrait en boutique", type: "textarea" },
      { name: "show_prices", label: "Afficher les prix vérifiés sur le site", type: "bool" },
    ],
  },
  {
    key: "features", anchor: "fonctionnalites", title: "Fonctionnalités", isPublic: true,
    description: "N'activez un service que s'il est réellement proposé par la maison.",
    fields: [
      { name: "events", label: "Page « Événements et personnalisation »", type: "bool" },
      { name: "corporate", label: "Page « Cadeaux d'entreprise »", type: "bool" },
      { name: "box_builder", label: "Composer son coffret (nécessite des coffrets composables publiés)", type: "bool" },
      { name: "whatsapp_button", label: "Bouton WhatsApp (nécessite un numéro)", type: "bool" },
      { name: "quote_upload", label: "Image d'inspiration dans les demandes de devis", type: "bool" },
      { name: "instagram_gallery", label: "Galerie Instagram (publications aux droits confirmés)", type: "bool" },
      { name: "announcement_bar", label: "Bandeau d'annonce", type: "bool" },
      { name: "story_page", label: "Page « Notre histoire » dans le menu", type: "bool" },
    ],
  },
  {
    key: "story", anchor: "histoire", title: "Notre histoire", isPublic: true,
    description: "Texte rédigé ou validé par la marque. N'est publié qu'une fois coché.",
    fields: [
      { name: "title", label: "Titre", type: "text" },
      { name: "intro", label: "Introduction", type: "textarea" },
      { name: "body", label: "Texte", type: "textarea", max: 10000 },
      { name: "media_id", label: "Visuel", type: "media" },
      { name: "published", label: "Texte validé par la marque — publier", type: "bool" },
    ],
  },
  {
    key: "seo", anchor: "seo", title: "Référencement (SEO)", isPublic: true,
    fields: [
      { name: "default_title", label: "Titre par défaut", type: "text", max: 70 },
      { name: "title_template", label: "Modèle de titre", type: "text", help: "%s est remplacé par le titre de la page." },
      { name: "default_description", label: "Description par défaut", type: "textarea", max: 170 },
      { name: "og_media_id", label: "Image de partage (1200×630)", type: "media" },
      { name: "google_site_verification", label: "Code Google Search Console", type: "text" },
    ],
  },
  {
    key: "legal", anchor: "legal", title: "Mentions légales", isPublic: true,
    description: "Informations à fournir par la société. La page reste masquée tant qu'elle n'est pas publiée.",
    fields: [
      { name: "company_name", label: "Raison sociale", type: "text" },
      { name: "legal_form", label: "Forme juridique", type: "text" },
      { name: "tax_id", label: "Matricule fiscal", type: "text" },
      { name: "registry", label: "Registre national des entreprises (RNE)", type: "text" },
      { name: "address", label: "Siège social", type: "textarea" },
      { name: "publisher", label: "Directeur de la publication", type: "text" },
      { name: "email", label: "E-mail de contact légal / données personnelles", type: "email" },
      { name: "host", label: "Hébergeur du site", type: "textarea" },
      { name: "data_host", label: "Hébergeur des données", type: "text" },
      { name: "published", label: "Informations vérifiées — publier les mentions légales", type: "bool" },
    ],
  },
  {
    key: "theme", anchor: "theme", title: "Couleurs autorisées", isPublic: true,
    description: "Palette provisoire tant qu'elle n'est pas validée par la marque. Contraste minimum à respecter pour le texte (cacao sur crème).",
    fields: [
      { name: "cream", label: "Crème (fond)", type: "color" },
      { name: "ivory", label: "Ivoire (surfaces)", type: "color" },
      { name: "powder", label: "Rose poudré", type: "color" },
      { name: "rose", label: "Rose", type: "color" },
      { name: "pistachio", label: "Pistache", type: "color" },
      { name: "cocoa", label: "Cacao (texte)", type: "color" },
      { name: "champagne", label: "Champagne", type: "color" },
      { name: "is_official", label: "Palette validée par la marque (charte officielle)", type: "bool" },
    ],
  },
  {
    key: "locales", anchor: "langues", title: "Langues", isPublic: true,
    description: "Le français est la langue principale. L'arabe (RTL) et l'anglais sont préparés mais nécessitent des traductions validées.",
    fields: [{ name: "enabled", label: "Langues activées", type: "list", help: "Codes séparés par des virgules : fr, ar, en" }],
  },
  {
    key: "instagram_api", anchor: "instagram-api", title: "Intégration officielle Instagram", isPublic: false,
    description: "Préparation de l'API Instagram Graph (compte professionnel requis). Le jeton se configure uniquement dans la variable d'environnement INSTAGRAM_ACCESS_TOKEN, jamais ici.",
    fields: [
      { name: "enabled", label: "Activer la synchronisation (quand le jeton est configuré)", type: "bool" },
      { name: "ig_user_id", label: "Identifiant du compte professionnel", type: "text" },
    ],
  },
];
