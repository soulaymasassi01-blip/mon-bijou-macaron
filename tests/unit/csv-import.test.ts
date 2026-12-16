import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";
import { planPriceUpdate, planProductImport } from "@/lib/admin/import";

describe("CSV", () => {
  it("échappe et relit (guillemets, ; et retours à la ligne)", () => {
    const csv = toCsv(["slug", "name", "description"], [{ slug: "a", name: 'Coffret "luxe"; 12', description: "ligne 1\nligne 2" }]);
    const { columns, rows } = parseCsv(csv);
    expect(columns).toEqual(["slug", "name", "description"]);
    expect(rows[0]).toEqual({ slug: "a", name: 'Coffret "luxe"; 12', description: "ligne 1\nligne 2" });
  });
  it("neutralise les formules de tableur", () => {
    const csv = toCsv(["x"], [{ x: "=HYPERLINK(\"http://x\")" }]);
    expect(csv.split("\r\n")[1].startsWith("\"'=")).toBe(true);
    expect(parseCsv(csv).rows[0].x.startsWith("=")).toBe(true);
  });
  it("détecte la virgule comme séparateur et le BOM", () => {
    const { rows } = parseCsv("﻿slug,price_dt\ncoffret-6,\"18,500\"\n");
    expect(rows).toEqual([{ slug: "coffret-6", price_dt: "18,500" }]);
  });
});

const ctx = { existingSlugs: new Set(["coffret-6"]), categorySlugs: new Map([["coffrets", "11111111-1111-1111-1111-111111111111"]]), mode: "create_update" as const };

describe("import produits", () => {
  it("crée en brouillon, met à jour l'existant", () => {
    const plan = planProductImport([{ name: "Coffret 12 pièces", category_slug: "coffrets", piece_count: "12" }, { slug: "coffret-6", name: "Coffret 6" }], ctx);
    expect(plan.errors).toEqual([]);
    expect(plan.items[0]).toMatchObject({ slug: "coffret-12-pieces", action: "create", data: { status: "draft", verification: "a_valider", piece_count: 12 } });
    expect(plan.items[1].action).toBe("update");
    expect(plan.items[1].data.status).toBeUndefined();
  });
  it("refuse un prix non vérifié et ne publie jamais", () => {
    const plan = planProductImport([{ name: "Coffret 9", price_dt: "43,000", status: "published" }], ctx);
    expect(plan.items[0].data.price_millimes).toBeUndefined();
    expect(plan.items[0].data.status).toBe("draft");
    expect(plan.items[0].warnings.join(" ")).toMatch(/prix ignoré/);
    const ok = planProductImport([{ name: "Coffret 9", price_dt: "43,000", verification: "verifie" }], ctx);
    expect(ok.items[0].data.price_millimes).toBe(43000);
  });
  it("signale doublons, catégories inconnues et valeurs invalides", () => {
    const plan = planProductImport([
      { slug: "x", name: "X" }, { slug: "x", name: "X bis" },
      { name: "Y", category_slug: "inconnue" }, { name: "Z", availability: "bientot" }, { name: "" },
    ], ctx);
    expect(plan.items).toHaveLength(1);
    expect(plan.errors.map((e) => e.line)).toEqual([3, 4, 5, 6]);
  });
  it("mode création seule ignore l'existant", () => {
    const plan = planProductImport([{ slug: "coffret-6", name: "Coffret 6" }], { ...ctx, mode: "create_only" });
    expect(plan.items[0].action).toBe("skip");
  });
  it("prix groupés", () => {
    const p = planPriceUpdate([{ slug: "coffret-6", price_dt: "18,500" }, { slug: "coffret-9", price_dt: "" }, { slug: "Bad Slug", price_dt: "x" }]);
    expect(p.items).toEqual([{ line: 2, slug: "coffret-6", price_millimes: 18500, variant: undefined }, { line: 3, slug: "coffret-9", price_millimes: null, variant: undefined }]);
    expect(p.errors[0].messages).toHaveLength(2);
  });
});
