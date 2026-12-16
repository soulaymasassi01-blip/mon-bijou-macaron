import Link from "next/link";
import { MacaronArt } from "@/components/ui/MacaronArt";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60svh] flex-col items-center justify-center py-20 text-center">
      <MacaronArt className="w-28" shell="#B9C24A" />
      <p className="eyebrow mt-8">Page introuvable</p>
      <h1 className="display-md mt-4">Ce bijou s&apos;est égaré.</h1>
      <p className="lead mt-4 max-w-md">La page demandée n&apos;existe pas ou n&apos;est plus disponible.</p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
        <Link href="/catalogue" className="btn btn-outline">Voir le catalogue</Link>
      </div>
    </div>
  );
}
