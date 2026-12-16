import { InquiryDetail } from "../../InquiryDetail";

export const metadata = { title: "Demande de devis" };

export default async function Page({ params }: PageProps<"/admin/demandes/devis/[id]">) {
  const { id } = await params;
  return <InquiryDetail kind="devis" id={id} />;
}
