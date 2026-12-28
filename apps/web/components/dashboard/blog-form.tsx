"use client";

import { Button } from "@/components/ui/button";
import PrimaryButton from "@/components/ui/primary-button";
import FileUpload from "@/components/ui/file-upload";
import FormField from "@/components/forms/form-field";
import { useCrud } from "@/hooks/useCRUD";
import { useForm } from "@/hooks/useForm";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { API_ROUTES } from "@/config/api-routes";
import { revalidateBlogs, revalidateBlog } from "@/actions/revalidate-action";
import { generateSlug } from "@/lib/utils";
import { TiptapEditor } from "@/components/ui/tiptap-editor";
import SubmittingLoader from "@/components/dashboard/submitting-loader";
import type { BlogFormProps } from "@/types/components";

export function BlogForm({ blog }: BlogFormProps) {
  const isEditing = !!blog;

  const { create, put } = useCrud<Record<string, any>>({
    endpoint: API_ROUTES.BLOG,
    queryKey: "blogs",
    isAuthenticated: true,
  });

  const { values, errors, handleChange, setField } = useForm({
    title: blog?.title || "",
    description: blog?.description || "",
    imageKey: blog?.imageKey || "",
    seoMeta: {
      metaTitle: blog?.seoMeta?.metaTitle || "",
      metaDescription: blog?.seoMeta?.metaDescription || "",
      ogTitle: blog?.seoMeta?.ogTitle || "",
      ogDescription: blog?.seoMeta?.ogDescription || "",
      ogImageKey: blog?.seoMeta?.ogImageKey || "",
      metaRobots: blog?.seoMeta?.metaRobots || "index, follow",
      canonicalUrl: blog?.seoMeta?.canonicalUrl || "",
    },
  });

  const isPending = isEditing ? put.isPending : create.isPending;

  const { onSuccess, onError } = useFormSubmit({
    entityName: "Blog",
    redirectPath: "/dashboard/blogs",
    entityId: blog?.id,
    revalidateAction: async () => {
      await revalidateBlogs();
      await revalidateBlog(generateSlug(values.title));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const slug = generateSlug(values.title);
    const baseUrl = typeof window !== 'undefined' 
      ? window.location.origin 
      : (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000");

    const payload = {
      title: values.title,
      slug,
      description: values.description,
      imageKey: values.imageKey,
      seoMeta: {
        metaTitle: values.seoMeta.metaTitle || values.title,
        metaDescription: values.seoMeta.metaDescription || values.description,
        ogTitle: values.seoMeta.ogTitle || values.seoMeta.metaTitle || values.title,
        ogDescription: values.seoMeta.ogDescription || values.seoMeta.metaDescription || values.description,
        ogImageKey: values.seoMeta.ogImageKey || values.imageKey,
        metaRobots: "index, follow",
        canonicalUrl: `${baseUrl}/blog/${slug}`,
      },
    };

    if (isEditing) {
      put.mutate({ id: blog.id, data: payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
      {isPending && <SubmittingLoader status={isEditing ? "Updating blog" : "Creating blog"} />}
      <div className="min-w-0 space-y-6">
      {/* Basic Info */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-4 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Blog Information</h3>
          <p className="text-xs text-slate-500 mt-1">Basic blog post details.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Title *"
            name="title"
            value={values.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="Blog post title"
            errors={errors.title}
          />
          <FormField
            label="Slug"
            value={generateSlug(values.title)}
            disabled
            placeholder="blog-post-slug"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">Description</label>
          <TiptapEditor
            content={values.description}
            onChange={(content) => setField("description", content)}
            placeholder="Brief description of the blog post"
          />
        </div>
      </div>

      {/* Image */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-4 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Blog Image</h3>
          <p className="text-xs text-slate-500 mt-1">Upload a featured image.</p>
        </div>

        <FileUpload
          defaultImage={values.imageKey}
          onSuccess={({ url }) => setField("imageKey", url)}
          returnType="url"
          folder="blogs"
        />
      </div>

      </div>

      <aside className="space-y-6 lg:sticky lg:top-6">
      {/* SEO */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-4 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">SEO Settings</h3>
          <p className="text-xs text-slate-500 mt-1">Optimize for search engines.</p>
        </div>

        <div className="space-y-4">
          <FormField
            label="Meta Title"
            name="seoMeta.metaTitle"
            value={values.seoMeta.metaTitle}
            onChange={handleChange}
            placeholder={ "SEO title"}
          />
        </div>

        <FormField
          label="Meta Description"
          name="seoMeta.metaDescription"
          textarea
          rows={6}
          value={values.seoMeta.metaDescription}
          onChange={handleChange}
          placeholder={ "SEO description"}
        />
      </div>

      <div className="flex flex-col gap-3">
        <PrimaryButton
          type="submit"
          text={isEditing ? "Update Blog" : "Create Blog"}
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
