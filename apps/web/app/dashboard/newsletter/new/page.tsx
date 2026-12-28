import BreadCrumbs from "@/components/ui/bread-crumbs";
import { NewsletterForm } from "@/components/dashboard/newsletter-form";

export default function NewNewsletterPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="mb-8 flex flex-wrap justify-between gap-x-8 gap-y-6">
        <h2 className="text-base font-black tracking-tight text-primarymain">Create New Newsletter</h2>
        <BreadCrumbs path="newsletter" page="Add" />
      </div>
      <NewsletterForm />
    </div>
  );
}
