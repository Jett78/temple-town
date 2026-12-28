import { getCategoryById } from "@/actions/category-action";
import { CategoryForm } from "@/components/dashboard/category-form";
import NoData from "@/components/no-data";
import BreadCrumbs from "@/components/ui/bread-crumbs";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const category = await getCategoryById(id);

  return (
    <div className="space-y-6">
      <div className="mb-8 flex flex-wrap justify-between gap-x-8 gap-y-6">
        <h2 className="text-base font-black tracking-tight text-primarymain">Edit Category</h2>
        <BreadCrumbs path="categories" page="Edit" />
      </div>
      {category ? <CategoryForm category={category} /> : <NoData title="Category" />}
    </div>
  );
}
