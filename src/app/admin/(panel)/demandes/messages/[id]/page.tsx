import { InquiryDetail } from "../../InquiryDetail";

export const metadata = { title: "Message de contact" };

export default async function Page({ params }: PageProps<"/admin/demandes/messages/[id]">) {
  const { id } = await params;
  return <InquiryDetail kind="messages" id={id} />;
}
