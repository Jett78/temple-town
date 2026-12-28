"use client";

import { Button } from "@/components/ui/button";
import PrimaryButton from "@/components/ui/primary-button";
import FileUpload from "@/components/ui/file-upload";
import FormField from "@/components/forms/form-field";
import { useCrud } from "@/hooks/useCRUD";
import { useForm } from "@/hooks/useForm";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { API_ROUTES } from "@/config/api-routes";
import { revalidateCategories } from "@/actions/revalidate-action";
import SubmittingLoader from "@/components/dashboard/submitting-loader";
import type { CategoryFormProps } from "@/types/components";

export function CategoryForm({ category }: CategoryFormProps) {
  const isEditing = !!category;

  const { create, put, getAll } = useCrud<Record<string, any>>({
    endpoint: API_ROUTES.CATEGORY,
    queryKey: "categories",
    isAuthenticated: true,
  });

  const { values, errors, setField } = useForm({
    name: category?.name || "",
    slug: category?.slug || "",
    imageKey: category?.imageKey || "",
    sortOrder: category?.sortOrder?.toString() || "",
    isActive: category?.isActive ?? true,
  });

  const isPending = isEditing ? put.isPending : create.isPending;
  const { data: existingItems } = getAll(undefined, { enabled: !isEditing });
  const nextSortOrder = Array.isArray(existingItems)
    ? Math.max(0, ...existingItems.map((item: any) => Number(item?.sortOrder) || 0)) + 1
    : "";

  const { onSuccess, onError } = useFormSubmit({
    entityName: "Category",
    redirectPath: "/dashboard/categories",
    entityId: category?.id,
    revalidateAction: async () => {
      await revalidateCategories();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const slug =
      values.slug ||
      values.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const payload: Record<string, any> = {
      name: values.name,
      slug,
      imageKey: values.imageKey,
      isActive: values.isActive,
    };

    if (isEditing && values.sortOrder !== "") {
      payload.sortOrder = parseInt(values.sortOrder, 10);
    }

    if (isEditing) {
      put.mutate({ id: category.id, data: payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
      {isPending && <SubmittingLoader status={isEditing ? "Updating category" : "Creating category"} />}
      <div className="min-w-0 space-y-6">

      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-4 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Category Information</h3>
          <p className="text-xs text-slate-500 mt-1">Basic category details.</p>
        </div>

        <FormField
          label="Name *"
          name="name"
          value={values.name}
          onChange={(e) => setField("name", e.target.value)}
          placeholder="Category name"
          errors={errors.name}
        />
      </div>

      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-4 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Category Image</h3>
          <p className="text-xs text-slate-500 mt-1">Upload a category image.</p>
        </div>

        <FileUpload
          defaultImage={values.imageKey}
          onSuccess={({ url }) => setField("imageKey", url)}
          returnType="url"
          folder="categories"
        />
      </div>

      </div>

      <aside className="space-y-6 lg:sticky lg:top-6">
        <div className="bg-white rounded-md border border-slate-200 shadow-xs p-4 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Settings</h3>
            <p className="text-xs text-slate-500 mt-1">Control display order and visibility.</p>
          </div>

          <div className="space-y-4">
            <FormField
              label="Sort Order"
              name="sortOrder"
              type="number"
              value={isEditing ? values.sortOrder : nextSortOrder}
              onChange={(e) => setField("sortOrder", e.target.value)}
              placeholder="Auto-calculated"
              disabled={!isEditing}
            />

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Status</label>
              <select
                name="isActive"
                value={values.isActive ? "true" : "false"}
                onChange={(e) => setField("isActive", e.target.value === "true")}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
        </div>

      <div className="flex flex-col gap-3">
        <PrimaryButton
          type="submit"
          text={isEditing ? "Update Category" : "Create Category"}
          disabled={isPending}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => window.history.back()}
        >
          Cancel
        </Button>
      </div>
      </aside>
    </form>
  );
}
