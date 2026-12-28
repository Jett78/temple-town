import { CategoryForm } from "@/components/dashboard/category-form";
import BreadCrumbs from "@/components/ui/bread-crumbs";

export const metadata = {
  title: "New Category | Dashboard",
};

export default function NewCategoryPage() {
  return (
    <div className="space-y-6">
      <div className="mb-8 flex flex-wrap justify-between gap-x-8 gap-y-6">
        <h2 className="text-base font-black tracking-tight text-primarymain">Create New Category</h2>
        <BreadCrumbs path="categories" page="Add" />
      </div>
      <CategoryForm />
    </div>
  );
}
