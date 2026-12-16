// Exporte le contenu éditorial de la base (sauvegarde JSON lisible) dans data/export/.
// Usage : npm run db:seed-json   — nécessite SUPABASE_SERVICE_ROLE_KEY (jamais côté navigateur).
// Les demandes clients (données personnelles) ne sont PAS exportées.
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { need } from "./_env.mjs";

const db = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const TABLES = ["site_settings", "categories", "collections", "occasions", "flavors", "products", "product_variants", "product_images",
  "product_flavors", "product_collections", "product_occasions", "gift_boxes", "gift_box_options", "gift_box_flavors",
  "homepage_sections", "banners", "stores", "media", "instagram_posts"];
const dir = "data/export";
fs.mkdirSync(dir, { recursive: true });
for (const t of TABLES) {
  const { data, error } = await db.from(t).select("*").limit(10000);
  if (error) { console.error(`${t} : ${error.message}`); continue; }
  fs.writeFileSync(`${dir}/${t}.json`, JSON.stringify(data, null, 2) + "\n");
  console.log(`${t} : ${data.length} ligne(s)`);
}
console.log(`Export terminé dans ${dir}/`);
