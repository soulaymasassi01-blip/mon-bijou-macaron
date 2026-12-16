import { describe, expect, it } from "vitest";
import { contactSchema, quoteSchema } from "@/lib/validation";
import { parseResourceForm } from "@/lib/admin/parse";
import { RESOURCES, allFields } from "@/lib/admin/resources";

describe("formulaires publics", () => {
  it("contact : e-mail ou téléphone + consentement obligatoires", () => {
    expect(contactSchema.safeParse({ full_name: "Sana", message: "Bonjour, une question", consent: "on" }).success).toBe(false);
    expect(contactSchema.safeParse({ full_name: "Sana", phone: "+216 20 000 000", message: "Bonjour, une question" }).success).toBe(false);
    expect(contactSchema.safeParse({ full_name: "Sana", phone: "+216 20 000 000", message: "Bonjour, une question", consent: "on" }).success).toBe(true);
  });
  it("devis : téléphone requis, e-mail valide", () => {
    expect(quoteSchema.safeParse({ full_name: "Sana", phone: "abc", consent: "on" }).success).toBe(false);
    expect(quoteSchema.safeParse({ full_name: "Sana", phone: "+216 20 000 000", email: "pas-un-mail", consent: "on" }).success).toBe(false);
  });
});

function productForm(overrides: Record<string, string>) {
  const fd = new FormData();
  for (const f of allFields(RESOURCES.produits)) {
    if (!f.required) continue;
    fd.set(f.name, f.type === "select" ? f.options![0].value : f.type === "slug" ? "coffret-test" : "Coffret test");
  }
  for (const [k, v] of Object.entries(overrides)) fd.set(k, v);
  return fd;
}

describe("validation serveur du back-office", () => {
  it("bloque la publication d'un produit non vérifié", () => {
    const { errors } = parseResourceForm(RESOURCES.produits, productForm({ status: "published", verification: "a_valider" }), { isEdit: false, isAdmin: true });
    expect(errors.status).toMatch(/vérification/);
  });
  it("accepte un produit vérifié et convertit le prix en millimes", () => {
    const { row, errors } = parseResourceForm(RESOURCES.produits, productForm({ status: "published", verification: "verifie", price_millimes: "58,000" }), { isEdit: false, isAdmin: true });
    expect(errors).toEqual({});
    expect(row.price_millimes).toBe(58000);
  });
  it("refuse un slug ou un prix invalide", () => {
    const { errors } = parseResourceForm(RESOURCES.produits, productForm({ slug: "Mauvais Slug", price_millimes: "12,34567" }), { isEdit: false, isAdmin: true });
    expect(errors.slug).toBeDefined();
    expect(errors.price_millimes).toBeDefined();
  });
  it("interprète les dates locales à l'heure de Tunis", () => {
    const { row } = parseResourceForm(RESOURCES.produits, productForm({ publish_at: "2027-01-10T09:00" }), { isEdit: false, isAdmin: true });
    expect(row.publish_at).toBe("2027-01-10T08:00:00.000Z");
  });
});

describe("valeurs par défaut", () => {
  it("un ordre vide reprend la valeur par défaut au lieu de null", () => {
    const { row } = parseResourceForm(RESOURCES.produits, productForm({ featured_order: "" }), { isEdit: false, isAdmin: true });
    expect(row.featured_order).toBe(0);
    expect(row.piece_count).toBeNull();
  });
});
