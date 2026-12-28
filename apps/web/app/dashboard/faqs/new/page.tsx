import { FaqForm } from "@/components/dashboard/faq-form";
import BreadCrumbs from "@/components/ui/bread-crumbs";

export default function NewFaqPage() {
  return (
    <div className="space-y-6">
      <div className="mb-8 flex flex-wrap justify-between gap-x-8 gap-y-6">
        <h2 className="text-base font-black tracking-tight text-primarymain">Create New FAQ</h2>
        <BreadCrumbs path="faqs" page="Add" />
      </div>
      <FaqForm />
    </div>
  );
}
