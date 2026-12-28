import { getCampaignById } from "@/actions/newsletter-action";
import BreadCrumbs from "@/components/ui/bread-crumbs";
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
      <div className="mb-8 flex flex-wrap justify-between gap-x-8 gap-y-6">
        <h2 className="text-base font-black tracking-tight text-primarymain">Edit Newsletter</h2>
        <BreadCrumbs path="newsletter" page="Edit" />
      </div>
      {campaign ? (
        <NewsletterForm campaign={campaign} />
      ) : (
        <NoData title="Newsletter" />
      )}
    </div>
  );
}
