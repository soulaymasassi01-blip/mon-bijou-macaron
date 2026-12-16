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

await step("Accueil (desktop) se charge sans produit inventé", async () => {
  await page.goto(BASE + "/");
  await page.screenshot({ path: OUT + "/01-accueil-desktop.png", fullPage: true });
  const text = await page.locator("body").innerText();
  expect(!/meilleure vente|best[- ]?seller|★/i.test(text), "mention non vérifiée détectée");
  expect(!/\d+,\d{3} DT/.test(text), "un prix est affiché alors qu'aucun n'est vérifié");
});

await step("Catalogue : état vide honnête", async () => {
  await page.goto(BASE + "/catalogue");
  await page.screenshot({ path: OUT + "/02-catalogue-vide.png" });
});

await step("Contact : validation côté serveur puis envoi", async () => {
  await page.goto(BASE + "/contact");
  await page.fill("[name=full_name]", "Client Test");
  await page.fill("[name=message]", "Bonjour, je souhaite des informations.");
  await page.waitForTimeout(2700);
  await page.click("form button[type=submit]");
  await page.waitForSelector("[role=alert], [aria-invalid=true]", { timeout: 8000 });
  await page.fill("[name=phone]", "+216 20 000 000");
  await page.check("[name=consent]");
  await page.click("form button[type=submit]");
  await page.waitForSelector("text=Demande envoyée", { timeout: 10000 });
  await page.screenshot({ path: OUT + "/03-contact-envoye.png" });
});

await step("Admin : accès refusé sans session", async () => {
  await page.goto(BASE + "/admin/produits");
  expect(page.url().includes("/admin/connexion"), "pas de redirection vers la connexion");
});

await step("Admin : mauvais mot de passe refusé", async () => {
  await page.fill("#email", ADMIN.email);
  await page.fill("#password", "mauvais");
  await page.click("button[type=submit]");
  await page.waitForSelector("text=Identifiants incorrects.");
});

await step("Admin : connexion et tableau de bord", async () => {
  await page.fill("#password", ADMIN.password);
  await page.click("button[type=submit]");
  await page.waitForURL(/\/admin\/produits/, { timeout: 15000 });
  await page.goto(BASE + "/admin");
  await page.waitForSelector("text=Avant la mise en ligne");
  await page.screenshot({ path: OUT + "/04-admin-dashboard.png", fullPage: true });
});

await step("Demandes : le message reçu est listé, statut et note enregistrés", async () => {
  await page.goto(BASE + "/admin/demandes?onglet=messages");
  await page.click("text=Client Test");
  await page.selectOption("#status", "en_cours");
  await page.fill("#internal_notes", "Rappeler demain matin.");
  await page.click("text=Enregistrer le suivi");
  await page.waitForSelector("text=Demande mise à jour.");
  await page.reload();
  expect((await page.inputValue("#internal_notes")) === "Rappeler demain matin.", "note non persistée");
  await page.screenshot({ path: OUT + "/05-admin-demande.png", fullPage: true });
});

await step("Demandes : export CSV", async () => {
  const r = await page.request.get(BASE + "/admin/demandes/export?type=messages");
  expect(r.status() === 200 && (await r.text()).includes("Client Test"), "export incorrect");
});

await step("Produits : liste des brouillons importés (à valider)", async () => {
  await page.goto(BASE + "/admin/produits");
  await page.waitForSelector("text=Coffret");
  await page.screenshot({ path: OUT + "/06-admin-produits.png", fullPage: true });
});

let createdUrl = "";
await step("Produits : édition d'un brouillon existant (panneaux galerie, variantes, liens)", async () => {
  await page.goto(BASE + "/admin/produits?q=coffret");
  const href = await page.locator("table a[href^='/admin/produits/']").first().getAttribute("href");
  await page.goto(BASE + href);
  await page.waitForSelector("[name=name]");
  const body = await page.locator("body").innerText();
  expect(!/couldn.t load|Application error/i.test(body), "page d'édition en erreur");
  expect(/Variantes|Galerie|Photos/i.test(body), "panneaux produit absents");
  await page.screenshot({ path: OUT + "/06b-admin-produit-edition.png", fullPage: true });
  await page.goto(BASE + "/admin/apercu/produits/" + href.split("/").pop());
  await page.waitForSelector("text=Cette page n'est pas publique");
});

await step("Paramètres : page complète", async () => {
  await page.goto(BASE + "/admin/parametres");
  await page.waitForSelector("text=Couleurs autorisées");
  await page.screenshot({ path: OUT + "/06c-admin-parametres.png" });
});

await step("Produits : publication refusée sans vérification", async () => {
  await page.goto(BASE + "/admin/produits/nouveau");
  await page.fill("[name=name]", "Produit de test E2E");
  await page.selectOption("[name=status]", "published");
  await page.click("button[type=submit]:has-text('Enregistrer')");
  await page.waitForSelector("text=Pour publier", { timeout: 10000 });
});

await step("Produits : création vérifiée + publiée, visible sur le site", async () => {
  await page.selectOption("[name=verification]", "verifie");
  await page.fill("[name=price_millimes]", "12,500");
  await page.click("button[type=submit]:has-text('Enregistrer')");
  await page.waitForURL(/\/admin\/produits\/[0-9a-f-]{36}/, { timeout: 15000 });
  createdUrl = page.url().split("?")[0];
  const pub = await page.context().newPage();
  await pub.goto(BASE + "/produits/produit-de-test-e2e");
  await pub.waitForSelector("text=12,500 DT");
  await pub.screenshot({ path: OUT + "/07-fiche-produit-test.png", fullPage: true });
  await pub.goto(BASE + "/catalogue");
  await pub.waitForSelector("text=Produit de test E2E");
  await pub.close();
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

await step("Paramètres : activation du service Événements", async () => {
  await page.goto(BASE + "/admin/parametres#fonctionnalites");
  const form = page.locator("form:has(input[name=_group][value=features])");
  await form.locator("[name=events]").check();
  await form.getByRole("button", { name: /Enregistrer/ }).click();
  await form.locator("text=Paramètres enregistrés.").waitFor();
  const r = await page.request.get(BASE + "/evenements");
  expect(r.status() === 200, "page Événements toujours masquée (" + r.status() + ")");
});

await step("Devis : envoi avec image d'inspiration (stockage privé)", async () => {
  const p2 = await page.context().newPage();
  await p2.goto(BASE + "/evenements#devis");
  await p2.fill("[name=full_name]", "Entreprise Test");
  await p2.fill("[name=phone]", "+216 21 000 000");
  const file = p2.locator("input[type=file][name=inspiration]");
  if (await file.count()) await file.setInputFiles(pngPath);
  await p2.check("[name=consent]");
  await p2.waitForTimeout(2700);
  await p2.click("form button[type=submit]");
  await p2.waitForSelector("text=Demande envoyée", { timeout: 15000 });
  await p2.close();
  await page.goto(BASE + "/admin/demandes?onglet=devis");
  await page.click("text=Entreprise Test");
  await page.waitForSelector("img[alt*='inspiration']", { timeout: 10000 });
  await page.screenshot({ path: OUT + "/09-admin-devis.png", fullPage: true });
});

await step("Import : aperçu avec détection d'erreurs", async () => {
  const csv = "slug;name;category_slug;price_dt;verification\ncoffret-test-import;Coffret import;;20,000;a_valider\ncoffret-test-import;Doublon;;;\n;;inconnue;;\n";
  fs.writeFileSync(OUT + "/import.csv", csv);
  await page.goto(BASE + "/admin/import-export");
  await page.setInputFiles("#imp-file", OUT + "/import.csv");
  await page.click("text=Prévisualiser");
  await page.waitForSelector("text=erreur(s)");
  await page.screenshot({ path: OUT + "/10-admin-import.png", fullPage: true });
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

await step("Suppression du produit de test (admin)", async () => {
  await page.goto(createdUrl);
  page.once("dialog", (d) => d.accept());
  await page.click("button:has-text('Supprimer')");
  await page.waitForURL(/\/admin\/produits(\?|$)/, { timeout: 10000 });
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
    if (name === "mobile") {
      await p.click("button[aria-label*='menu' i]");
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${OUT}/12-menu-mobile.png` });
    }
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
