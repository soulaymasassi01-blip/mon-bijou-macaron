import { describe, expect, it } from "vitest";
import { formatPrice, millimesToInput, parsePriceToMillimes, slugify, telHref, whatsappHref } from "@/lib/format";

describe("prix en millimes", () => {
  it("formate avec 3 décimales et DT", () => {
    expect(formatPrice(58000)).toBe("58,000 DT");
    expect(formatPrice(18500)).toBe("18,500 DT");
    expect(formatPrice(1250000)).toBe("1 250,000 DT");
    expect(formatPrice(5)).toBe("0,005 DT");
  });
  it("ne fabrique jamais de prix", () => {
    expect(formatPrice(null)).toBeNull();
    expect(formatPrice(undefined)).toBeNull();
  });
  it("analyse les saisies usuelles", () => {
    expect(parsePriceToMillimes("18")).toBe(18000);
    expect(parsePriceToMillimes("18,5")).toBe(18500);
    expect(parsePriceToMillimes("18.500")).toBe(18500);
    expect(parsePriceToMillimes("58,000 DT")).toBe(58000);
    expect(parsePriceToMillimes("1 250,000")).toBe(1250000);
    expect(parsePriceToMillimes("")).toBeNull();
  });
  it("refuse les formats ambigus", () => {
    expect(parsePriceToMillimes("18,5000")).toBeNaN();
    expect(parsePriceToMillimes("-3")).toBeNaN();
    expect(parsePriceToMillimes("abc")).toBeNaN();
  });
  it("aller-retour saisie", () => {
    expect(millimesToInput(43000)).toBe("43,000");
    expect(parsePriceToMillimes(millimesToInput(43250))).toBe(43250);
  });
});

describe("utilitaires", () => {
  it("slugify retire accents et ponctuation", () => {
    expect(slugify("Coffret Fin d'année — 40 pièces")).toBe("coffret-fin-d-annee-40-pieces");
    expect(slugify("  Pistache & Framboise ")).toBe("pistache-framboise");
  });
  it("liens téléphone et WhatsApp", () => {
    expect(telHref("+216 94 306 482")).toBe("tel:+21694306482");
    expect(whatsappHref("+216 94 306 482", "Bonjour")).toBe("https://wa.me/21694306482?text=Bonjour");
  });
});
