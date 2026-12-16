import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { MediaImage } from "@/components/ui/MediaImage";
import { getMediaById, getSettings } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({ title: "Notre histoire", description: "L'univers et le savoir-faire de Mon Bijou Macaron.", path: "/notre-histoire" });

export default async function StoryPage() {
  const s = await getSettings();
  // Aucun récit n'est inventé : la page n'existe que si les propriétaires l'ont rédigée et publiée.
  if (!s.features.story_page || !s.story.published || !s.story.body) notFound();
  const media = await getMediaById(s.story.media_id);
  return (
    <article className="container-page py-10 md:py-14">
      <Breadcrumbs items={[{ label: s.story.title }]} />
      <div className="mt-10 grid gap-14 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="eyebrow">La maison</p>
          <h1 className="display-xl mt-4">{s.story.title}</h1>
          {s.story.intro ? <p className="lead mt-8">{s.story.intro}</p> : null}
          <div className="facet-rule my-10 w-40"><span className="facet" /></div>
          <p className="prose-mbm text-cocoa-soft">{s.story.body}</p>
        </div>
        {media ? <div className="relative aspect-[4/5] overflow-hidden md:col-span-5 md:col-start-8"><MediaImage media={media} sizes="40vw" priority /></div> : null}
      </div>
    </article>
  );
}
