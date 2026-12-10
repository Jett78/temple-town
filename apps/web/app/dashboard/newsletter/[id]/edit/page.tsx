import { getCampaignById } from "@/actions/newsletter-action";
import { NewsletterForm } from "@/components/dashboard/newsletter-form";
import NoData from "@/components/no-data";

export const metadata = {
  title: "Edit Newsletter | Dashboard",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditNewsletterPage({ params }: PageProps) {
  const { id } = await params;
  const campaign = await getCampaignById(id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Edit Newsletter</h1>
      {campaign ? (
        <NewsletterForm campaign={campaign} />
      ) : (
        <NoData title="Newsletter" />
      )}
    </div>
  );
}
