import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { DEFAULT_VITRINE, mergeVitrine, vitrineSchema } from "@/lib/vitrine";
import { renderVitrine } from "@/lib/vitrine-render";

const markup = (html: string) =>
  html
    .replace(/<script>[\s\S]*<\/script>/, "<script/>")
    .replace(/(src|href)="img\//g, '$1="/img/')
    .replace(/&amp;/g, "&");

describe("site vitrine", () => {
  test("le contenu par défaut est valide", () => {
    expect(vitrineSchema.safeParse(DEFAULT_VITRINE).success).toBe(true);
  });

  test("le rendu par défaut reproduit la maquette (hors script)", () => {
    const maquette = readFileSync("public/maquette.html", "utf8");
    expect(markup(renderVitrine(DEFAULT_VITRINE))).toBe(markup(maquette));
  });

  test("aucun marqueur de modèle ne subsiste", () => {
    expect(renderVitrine(DEFAULT_VITRINE)).not.toMatch(/@@[A-Z_]+@@/);
  });

  test("les textes sont échappés, y compris dans les données du script", () => {
    const v = structuredClone(DEFAULT_VITRINE);
    v.texts.hero_title = '<img src=x onerror="alert(1)">';
    v.products[0].name = "</script><script>alert(1)</script>";
    const html = renderVitrine(v);
    expect(html).not.toContain('<img src=x onerror="alert(1)">');
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).not.toContain("</script><script>alert(1)");
  });

  test("les produits masqués et l'encart Noël désactivé disparaissent", () => {
    const v = structuredClone(DEFAULT_VITRINE);
    v.products[0].visible = false;
    v.texts.noel_visible = false;
    const html = renderVitrine(v);
    expect(html).not.toContain('"id":"coffret-6"');
    expect(html).not.toContain('<section class="noel">');
  });

  test("une section invalide en base retombe sur le contenu d'origine", () => {
    const v = mergeVitrine({ sizes: [{ count: "x" }], texts: { hero_title: "Bonjour" }, contact: { phone: "javascript:alert(1)" } });
    expect(v.sizes).toEqual(DEFAULT_VITRINE.sizes);
    expect(v.texts.hero_title).toBe("Bonjour");
    expect(v.contact).toEqual(DEFAULT_VITRINE.contact);
  });

  test("une photo hors du site ou en http est refusée", () => {
    const bad = { ...DEFAULT_VITRINE.categories[0], image: "javascript:alert(1)" };
    expect(vitrineSchema.shape.categories.safeParse([bad]).success).toBe(false);
    expect(vitrineSchema.shape.categories.safeParse([{ ...bad, image: "http://exemple.com/a.jpg" }]).success).toBe(false);
  });
});
