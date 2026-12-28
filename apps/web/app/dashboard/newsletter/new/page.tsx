import { NewsletterForm } from "@/components/dashboard/newsletter-form";

export default function NewNewsletterPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-lg font-bold text-slate-900">Create Newsletter</h1>
      <NewsletterForm />
    </div>
  );
}
