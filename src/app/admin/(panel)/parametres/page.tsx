import { requireAdmin } from "@/lib/auth";
import { serverClient } from "@/lib/supabase/server";
import { SETTING_GROUPS } from "@/lib/admin/settings-schema";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import type { Media } from "@/lib/types";
import { Card, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  await requireAdmin();
  const db = await serverClient();
  const { data: rows } = await db.from("site_settings").select("key,value");
  const byKey = Object.fromEntries((rows ?? []).map((r) => [r.key, r.value as Record<string, unknown>]));
  const mediaIds = SETTING_GROUPS.flatMap((g) => g.fields.filter((f) => f.type === "media").map((f) => byKey[g.key]?.[f.name])).filter((v): v is string => typeof v === "string" && v.length > 0);
  const { data: media } = mediaIds.length ? await db.from("media").select("*").in("id", mediaIds) : { data: [] as Media[] };
  const mediaMap = Object.fromEntries(((media ?? []) as Media[]).map((m) => [m.id, m]));
  const review = byKey.data_review as { sources?: string[]; phone_candidates?: string[]; website_mentioned?: string } | undefined;

  return (
    <>
      <PageHeader title="Paramètres" description="Réglages du site. Chaque bloc s'enregistre séparément ; toute modification est journalisée." />
      <nav aria-label="Sections des paramètres" className="mb-6 flex flex-wrap gap-2 text-sm">
        {SETTING_GROUPS.map((g) => <a key={g.key} href={`#${g.anchor}`} className="rounded-sm border border-line bg-ivory px-3 py-1.5 hover:border-cocoa">{g.title}</a>)}
      </nav>
      <div className="space-y-6">
        {SETTING_GROUPS.map((g) => (
          <section key={g.key} id={g.anchor} className="scroll-mt-20">
            <Card title={g.title} description={g.description}>
              <SettingsForm group={g} value={{ ...((DEFAULT_SETTINGS as unknown as Record<string, Record<string, unknown>>)[g.key] ?? {}), ...(byKey[g.key] ?? {}) }} media={mediaMap} />
            </Card>
          </section>
        ))}
        {review ? (
          <Card title="Informations relevées à vérifier (non publiées)" description="Collectées lors de l'audit à partir de sources publiques secondaires. À confirmer par la marque avant toute publication.">
            <div className="space-y-3 text-sm">
              {review.phone_candidates?.length ? <div><p className="font-medium">Numéros cités</p><ul className="list-inside list-disc">{review.phone_candidates.map((p) => <li key={p}>{p}</li>)}</ul></div> : null}
              {review.website_mentioned ? <p><span className="font-medium">Site mentionné : </span>{review.website_mentioned}</p> : null}
              {review.sources?.length ? <div><p className="font-medium">Sources</p><ul className="list-inside list-disc text-cocoa-soft">{review.sources.map((s) => <li key={s}>{s}</li>)}</ul></div> : null}
            </div>
          </Card>
        ) : null}
      </div>
    </>
  );
}
