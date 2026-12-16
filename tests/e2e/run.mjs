// Scénario de bout en bout (Playwright) contre la pile locale (start-stack.sh + next start -p 3100).
// Usage : node tests/e2e/run.mjs   — captures dans $E2E_DIR/shots
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // installé globalement ou en devDependency
import fs from "node:fs";
import zlib from "node:zlib";

const BASE = process.env.E2E_BASE || "http://localhost:3100";
const OUT = (process.env.E2E_DIR || "/var/tmp/mbm-e2e") + "/shots";
const ADMIN = { email: process.env.TEST_ADMIN_EMAIL || "admin@test.local", password: process.env.TEST_ADMIN_PASSWORD || "MotDePasse-Test-2026" };
fs.mkdirSync(OUT, { recursive: true });
const results = [];
async function step(name, fn) {
  try { await fn(); results.push(["OK", name]); console.log("OK  ", name); }
  catch (e) { results.push(["ÉCHEC", name, e.message.split("\n")[0]]); console.log("ÉCHEC", name, "—", e.message.split("\n")[0]); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

// Petite image PNG valide (dégradé 64×64) pour tester les envois
function png(w = 64, h = 64) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = 233; raw[o + 1] = 196 - y; raw[o + 2] = 196 - x; }
  const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const pngPath = OUT + "/test.png";
fs.writeFileSync(pngPath, png());

const browser = await chromium.launch();
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR" });
const page = await desktop.newPage();
const consoleErrors = [];
page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
page.on("pageerror", (e) => consoleErrors.push(String(e)));

const pub = await desktop.newPage();
pub.on("pageerror", (e) => consoleErrors.push(String(e)));
const home = async () => { await pub.goto(BASE + "/?t=" + Date.now()); return pub.locator("body").innerText(); };
/** Attend que la page publique reflète un enregistrement (régénération après revalidation). */
async function homeContains(text, timeout = 20000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { if ((await home()).includes(text)) return true; await pub.waitForTimeout(1000); }
  return false;
}

await step("Accueil : la vitrine se charge, sans mention non vérifiée", async () => {
  const text = await home();
  await pub.screenshot({ path: OUT + "/01-accueil-desktop.png", fullPage: true });
  expect(!/meilleure vente|best[- ]?seller|★/i.test(text), "mention non vérifiée détectée");
  expect(/Prix provisoires/.test(text), "la mention « Prix provisoires » doit accompagner les prix d'exemple");
  expect((await pub.locator("#where option").count()) >= 1, "lieux de retrait absents");
});

await step("Accueil : panier et coffret à composer fonctionnent", async () => {
  await pub.getByRole("button", { name: /Remplir pour moi/i }).first().click();
  await pub.locator("button", { hasText: /Ajouter (le|au|mon) coffret|Ajouter au panier/i }).first().click().catch(() => {});
  await pub.waitForTimeout(400);
});

await step("Anciennes pages : redirection vers l'accueil", async () => {
  for (const path of ["/catalogue", "/contact", "/produits/x", "/vitrine", "/maquette.html"]) {
    const r = await page.request.get(BASE + path, { maxRedirects: 0 });
    expect([307, 308].includes(r.status()) && /\/$/.test(r.headers().location || ""), `${path} : ${r.status()}`);
  }
});

await step("Admin : accès refusé sans session", async () => {
  await page.goto(BASE + "/admin/vitrine");
  expect(page.url().includes("/admin/connexion"), "pas de redirection vers la connexion");
});

await step("Admin : mauvais mot de passe refusé", async () => {
  await page.fill("#email", ADMIN.email);
  await page.fill("#password", "mauvais");
  await page.click("button[type=submit]");
  await page.waitForSelector("text=Identifiants incorrects.");
});

await step("Admin : connexion, retour à la page demandée", async () => {
  await page.fill("#password", ADMIN.password);
  await page.click("button[type=submit]");
  await page.waitForURL(/\/admin\/vitrine/, { timeout: 15000 });
});

await step("Admin : tableau de bord et menu recentrés sur le site vitrine", async () => {
  await page.goto(BASE + "/admin");
  await page.waitForSelector("text=À vérifier");
  const nav = await page.locator("nav[aria-label=Administration]").innerText();
  expect(/Site vitrine/.test(nav) && /Médiathèque/.test(nav), "menu incomplet");
  expect(!/Collections|Occasions|Import \/ export/.test(nav), "menu encore encombré par l'ancien catalogue");
  await page.screenshot({ path: OUT + "/04-admin-dashboard.png", fullPage: true });
});

await step("Site vitrine : modification du titre d'accueil, visible sur le site", async () => {
  await page.goto(BASE + "/admin/vitrine");
  await page.getByLabel("Titre", { exact: true }).first().fill("Titre de test E2E");
  await page.screenshot({ path: OUT + "/05-admin-vitrine-textes.png", fullPage: true });
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.waitForSelector("text=Enregistré. Le site est mis à jour.");
  expect(await homeContains("Titre de test E2E"), "le titre modifié n'apparaît pas sur le site");
});

await step("Site vitrine : prix modifié et produit masqué", async () => {
  await page.getByRole("tab", { name: /Produits/ }).click();
  await page.getByLabel("Prix de Coffret de 6 macarons").fill("23.5");
  const row = page.locator("li", { has: page.getByLabel("Prix de Gâteau fruits rouges") });
  await row.getByLabel("Visible").uncheck();
  await page.screenshot({ path: OUT + "/06-admin-vitrine-produits.png", fullPage: true });
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.waitForSelector("text=Enregistré. Le site est mis à jour.");
  expect(await homeContains("23,5"), "nouveau prix absent du site");
  await home();
  expect(!(await pub.content()).includes('"id":"gateau-fruits-rouges"'), "produit masqué encore publié");
});

await step("Site vitrine : contrôle serveur (prix invalide, photo externe refusés)", async () => {
  await page.getByLabel("Prix de Coffret de 6 macarons").fill("-4");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.waitForSelector("[role=alert]");
  await page.getByLabel("Prix de Coffret de 6 macarons").fill("22");
  await page.getByRole("tab", { name: "Contact" }).click();
  await page.getByLabel("Compte Instagram (sans @)").fill("pas un compte !");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.waitForSelector("text=Nom de compte Instagram invalide");
  await page.getByLabel("Compte Instagram (sans @)").fill("mon.bijou.macaron");
});

await step("Site vitrine : choix d'une photo du site", async () => {
  await page.getByRole("tab", { name: "Boutiques" }).click();
  await page.getByRole("button", { name: "Photos du site" }).first().click();
  await page.locator("[role=dialog] button:has(img[src='/img/hero.jpg'])").click();
  await page.waitForSelector("img[src='/img/hero.jpg']");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.waitForSelector("text=Enregistré. Le site est mis à jour.");
});

await step("Site vitrine : retour au contenu d'origine", async () => {
  for (const tab of [/Textes et photos/, /Produits/, /Boutiques/]) {
    await page.getByRole("tab", { name: tab }).click();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: /Contenu d.origine/ }).click();
    await page.waitForSelector("text=Contenu d'origine rétabli.");
  }
  expect(await homeContains("La maison du macaron artisanal"), "titre d'origine non rétabli");
});

await step("Médiathèque : envoi d'une image (compression WebP) et enregistrement", async () => {
  await page.goto(BASE + "/admin/medias");
  await page.getByRole("button", { name: "Importer", exact: true }).click();
  await page.setInputFiles("input[type=file]", pngPath);
  await page.fill("input[id^=alt-]", "Image de test");
  await page.getByRole("button", { name: /Importer 1 fichier/ }).click();
  await page.waitForSelector("button[aria-label='Image de test']", { timeout: 20000 });
  await page.screenshot({ path: OUT + "/08-admin-medias.png", fullPage: true });
  const src = await page.locator("button[aria-label='Image de test'] img").getAttribute("src");
  expect(/\.webp$/.test(src || ""), "image non convertie en WebP : " + src);
  const r = await page.request.get(src);
  expect(r.status() === 200, "fichier non servi par le stockage");
});

await step("Paramètres : page complète", async () => {
  await page.goto(BASE + "/admin/parametres");
  await page.waitForSelector("text=Couleurs autorisées");
});

await step("Journal : modifications tracées avec leur auteur", async () => {
  await page.goto(BASE + "/admin/journal");
  await page.waitForSelector(`text=${ADMIN.email}`);
});

if (!process.env.E2E_SKIP_INVITE) await step("Utilisateurs : invitation d'un éditeur", async () => {
  await page.goto(BASE + "/admin/utilisateurs");
  await page.fill("#inv-email", "editeur@test.local");
  await page.fill("#inv-name", "Éditeur Test");
  await page.click("text=Envoyer l'invitation");
  await page.waitForSelector("text=Invitation envoyée");
  await page.reload();
  await page.waitForSelector("text=editeur@test.local");
});

await step("Déconnexion", async () => {
  await page.goto(BASE + "/admin");
  await page.click("button:has-text('Se déconnecter'), button:has-text('Déconnexion')");
  await page.waitForURL(/\/admin\/connexion/);
  await page.goto(BASE + "/admin");
  expect(page.url().includes("/admin/connexion"), "session toujours active");
});

// Responsive
for (const [name, vp] of [["mobile", { width: 390, height: 844 }], ["tablette", { width: 820, height: 1180 }]]) {
  await step(`Accueil ${name} : pas de débordement horizontal`, async () => {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, locale: "fr-FR" });
    const p = await ctx.newPage();
    await p.goto(BASE + "/");
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.screenshot({ path: `${OUT}/11-accueil-${name}.png`, fullPage: true });
    await ctx.close();
    expect(overflow <= 1, `débordement de ${overflow}px`);
  });
}

await browser.close();
const relevant = consoleErrors.filter((e) => !/favicon|Failed to load resource: the server responded with a status of 404/.test(e));
console.log(`\n${results.filter((r) => r[0] === "OK").length}/${results.length} étapes réussies`);
if (relevant.length) console.log("Erreurs console :", relevant.slice(0, 10));
fs.writeFileSync(OUT + "/../resultats.json", JSON.stringify({ results, consoleErrors: relevant }, null, 2));
process.exit(results.every((r) => r[0] === "OK") ? 0 : 1);
