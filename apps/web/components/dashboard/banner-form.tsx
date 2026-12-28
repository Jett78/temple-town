"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import PrimaryButton from "@/components/ui/primary-button";
import FormField from "@/components/forms/form-field";
import FileUpload from "@/components/ui/file-upload";
import { useCrud } from "@/hooks/useCRUD";
import { useForm } from "@/hooks/useForm";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { API_ROUTES } from "@/config/api-routes";
import { revalidateBanners } from "@/actions/revalidate-action";
import SubmittingLoader from "@/components/dashboard/submitting-loader";
import type { BannerFormProps } from "@/types/components";

export function BannerForm({ banner }: BannerFormProps) {
  const isEditing = !!banner;
  const [imageUrl, setImageUrl] = useState(banner?.imageUrl || "");

  const { create, put, getAll } = useCrud<Record<string, any>>({
    endpoint: API_ROUTES.BANNER,
    queryKey: "banners",
    isAuthenticated: true,
  });

  const { values, handleChange } = useForm({
    title: banner?.title || "",
    videoUrl: banner?.videoUrl || "",
    type: banner?.type || "hero",
    link: banner?.link || "",
    buttonText: banner?.buttonText || "",
    sortOrder: banner?.sortOrder?.toString() || "",
    isActive: banner?.isActive?.toString() || "true",
  });

  const isPending = isEditing ? put.isPending : create.isPending;
  const { data: existingItems } = getAll(undefined, { enabled: !isEditing });
  const nextSortOrder = Array.isArray(existingItems)
    ? Math.max(0, ...existingItems.map((item: any) => Number(item?.sortOrder) || 0)) + 1
    : "";

  const { onSuccess, onError } = useFormSubmit({
    entityName: "Banner",
    redirectPath: "/dashboard/banners",
    entityId: banner?.id,
    revalidateAction: revalidateBanners,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageUrl && !values.videoUrl?.trim()) {
      return;
    }

    const payload: Record<string, any> = {
      title: values.title?.trim() || null,
      imageUrl: imageUrl || null,
      videoUrl: values.videoUrl?.trim() || null,
      type: values.type,
      link: values.link?.trim() || null,
      buttonText: values.buttonText?.trim() || null,
      isActive: values.isActive === "true",
    };

    if (isEditing && values.sortOrder !== "") {
      payload.sortOrder = parseInt(values.sortOrder, 10);
    }

    if (isEditing) {
      put.mutate({ id: banner.id, data: payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
      {isPending && <SubmittingLoader status={isEditing ? "Updating Banner" : "Creating Banner"} />}
      <div className="min-w-0 space-y-6">

      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-4 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Banner Information</h3>
          <p className="text-xs text-slate-500 mt-1">Title, image, and type details.</p>
        </div>

        <FormField
          label="Title (optional)"
          name="title"
          value={values.title}
          onChange={handleChange}
          placeholder="Enter banner title"
        />

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Banner Image</label>
          <FileUpload
            onSuccess={(file) => setImageUrl(file.url)}
            defaultImage={banner?.imageUrl}
            folder="banners"
          />
          {!imageUrl && !values.videoUrl && (
            <p className="text-xs text-red-500">Banner image or video is required</p>
          )}
        </div>

        <div className="space-y-2">
          <FormField
            label="Banner Video (optional)"
            name="videoUrl"
            value={values.videoUrl}
            onChange={handleChange}
            placeholder="Paste the video link from Media (S3)"
          />
          <p className="text-xs text-slate-500">
            Upload the video in Dashboard → Media first, copy its link and paste it here. If a
            video is set, it plays in the banner at the same size — the image becomes its
            poster/fallback.
          </p>
          {values.videoUrl?.trim() && (
            <video
              src={values.videoUrl}
              controls
              muted
              playsInline
              className="max-h-44 w-full rounded-md border border-slate-200 object-cover"
            />
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Type *</label>
            <select
              name="type"
              value={values.type}
              onChange={handleChange}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="hero">Hero</option>
              <option value="mid">Mid</option>
            </select>
          </div>

          <FormField
            label="Button Text"
            name="buttonText"
            value={values.buttonText}
            onChange={handleChange}
            placeholder="Shop Now"
          />
        </div>

        <div className="space-y-2">
          <FormField
            label="Redirect Link"
            name="link"
            value={values.link}
            onChange={handleChange}
            placeholder="/products or https://example.com/page"
          />
          <p className="text-xs text-slate-500">
            The title shows on the banner when filled; leave it empty for image-only. The button appears when both Button Text and
            Redirect Link are filled, and clicking it opens the link. With no button text,
            clicking the banner itself opens the link.
          </p>
        </div>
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
              value={values.sortOrder}
              onChange={handleChange}
              placeholder="Auto-calculated"
            />

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Status</label>
              <select
                name="isActive"
                value={values.isActive}
                onChange={handleChange}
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
          text={isEditing ? "Update Banner" : "Create Banner"}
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
