import { FlavorPalette } from "@/components/site/home/FlavorPalette";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";
import { MacaronArt } from "@/components/ui/MacaronArt";
import { MediaImage } from "@/components/ui/MediaImage";
import Link from "next/link";
import { getFlavors } from "@/lib/data/public";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;
export const metadata = pageMetadata({
  title: "Nos saveurs",
  description: "La palette des saveurs de macarons Mon Bijou Macaron.",
  path: "/saveurs",
});

export default async function FlavorsPage() {
  const flavors = await getFlavors();
  return (
    <>
      <div className="container-page py-10 md:py-14">
        <Breadcrumbs items={[{ label: "Nos saveurs" }]} />
        <header className="mt-8 max-w-3xl">
          <p className="eyebrow">Le nuancier</p>
          <h1 className="display-lg mt-4">Nos saveurs</h1>
        </header>
      </div>
      {flavors.length ? (
        <>
          <FlavorPalette flavors={flavors} title="La palette des saveurs" />
          <section className="container-page py-20">
            <ul className="grid grid-cols-2 gap-x-6 gap-y-14 md:grid-cols-3 lg:grid-cols-4">
              {flavors.map((f) => (
                <li key={f.id} id={f.slug} className="scroll-mt-28">
                  <div className="relative mx-auto aspect-square w-full max-w-56">
                    {f.media ? <div className="relative size-full overflow-hidden rounded-full"><MediaImage media={f.media} sizes="224px" /></div> : <MacaronArt shell={f.color_hex ?? "#E9C4C4"} className="size-full" />}
                  </div>
                  <h2 className="mt-5 text-center text-[1.8rem] italic">{f.name}</h2>
                  {f.description ? <p className="mt-2 text-center text-sm text-cocoa-soft">{f.description}</p> : null}
                  <p className="mt-3 text-center"><Link href={`/catalogue?saveur=${f.slug}`} className="link-underline text-[0.7rem] uppercase tracking-[0.18em]">Voir les créations</Link></p>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <div className="container-page pb-20">
          <EmptyState title="Le nuancier arrive" text="Nos saveurs seront présentées ici très prochainement." action={{ label: "Nous contacter", href: "/contact" }} />
        </div>
      )}
    </>
  );
}
