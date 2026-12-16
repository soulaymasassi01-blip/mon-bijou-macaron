import { describe, expect, it } from "vitest";
import { cleanEnvValue, normalizeEnvUrl } from "@/lib/env-normalize";

describe("variables d'environnement saisies à la main", () => {
  it("corrige les erreurs de copie courantes sur une adresse", () => {
    expect(normalizeEnvUrl("https://abc.supabase.co")).toBe("https://abc.supabase.co");
    expect(normalizeEnvUrl("abc.supabase.co")).toBe("https://abc.supabase.co");
    expect(normalizeEnvUrl("  https://abc.supabase.co/ ")).toBe("https://abc.supabase.co");
    expect(normalizeEnvUrl('"https://abc.supabase.co"')).toBe("https://abc.supabase.co");
    expect(normalizeEnvUrl("http://localhost:54321")).toBe("http://localhost:54321");
  });
  it("rejette les valeurs inutilisables sans lever d'erreur", () => {
    expect(normalizeEnvUrl(undefined)).toBe("");
    expect(normalizeEnvUrl("")).toBe("");
    expect(normalizeEnvUrl("https://exa mple.co")).toBe("");
    expect(normalizeEnvUrl("ftp://abc.supabase.co")).toBe("");
  });
  it("nettoie une clé entourée d'espaces ou de guillemets", () => {
    expect(cleanEnvValue("  'cle'  ")).toBe("cle");
    expect(cleanEnvValue(" cle\n")).toBe("cle");
  });
});

import { isPlausiblePublicKey, isPlausibleSecretKey } from "@/lib/env-normalize";

describe("validité du format des clés", () => {
  it("refuse une clé contenant un caractère parasite", () => {
    expect(isPlausiblePublicKey("eyJhbGciOi.eyJyb2xlIjoi›YW5vbiJ9.sig")).toBe(false);
    expect(isPlausiblePublicKey("")).toBe(false);
    expect(isPlausiblePublicKey("Project Settings › API")).toBe(false);
  });
  it("accepte un jeton JWT ou une clé publishable", () => {
    expect(isPlausiblePublicKey("eyJhbGciOi.eyJyb2xlIjoiYW5vbiJ9.c2ln")).toBe(true);
    expect(isPlausiblePublicKey("sb_publishable_abc123")).toBe(true);
    expect(isPlausibleSecretKey("sb_secret_abc123")).toBe(true);
    expect(isPlausibleSecretKey("sb_secret_abc 123")).toBe(false);
  });
});
