"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES } from "@/config/api-routes";
import { useCrud } from "@/hooks/useCRUD";
import { showSuccess, showError } from "@/lib/toast-helper";
import type { NewsletterCampaign } from "@/types/newsletter";

interface NewsletterFormProps {
  campaign?: NewsletterCampaign | null;
}

export function NewsletterForm({ campaign }: NewsletterFormProps) {
  const router = useRouter();
  const isEditing = !!campaign;
  const readOnly = isEditing && campaign.status !== "draft";
  const [subject, setSubject] = useState(campaign?.subject ?? "");
  const [content, setContent] = useState(campaign?.content ?? "");

  const { create, put } = useCrud({
    endpoint: API_ROUTES.NEWSLETTER_CAMPAIGNS,
    queryKey: "newsletter-campaigns",
  });
  const isLoading = create.isPending || put.isPending;

  const onSuccess = () => {
    showSuccess(isEditing ? "Newsletter updated" : "Newsletter created — send it from the list when ready");
    router.push("/dashboard/newsletter");
    router.refresh();
  };
  const onError = (err: any) => showError(err?.message || "Failed to save the newsletter");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !content.trim()) {
      showError("Subject and content are both required");
      return;
    }
    const payload = { subject: subject.trim(), content };
    if (isEditing) {
      put.mutate({ id: campaign.id, data: payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  const inputCls =
    "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none disabled:bg-slate-50";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-md border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{isEditing ? "Edit newsletter" : "New newsletter"}</h3>
          <p className="mt-1 text-xs text-slate-500">
            The newsletter is saved as a draft first. Send it to all active subscribers from the
            Newsletter page when it looks right.
          </p>
        </div>

        {readOnly && (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
            This campaign has already been {campaign.status} and can no longer be edited. Create a
            new newsletter to send another one.
          </p>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Subject *
          </label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. New Season Drop — Up to 30% Off"
            disabled={readOnly}
            className={inputCls}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Content *
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={14}
            disabled={readOnly}
            placeholder={"Write your message here.\n\nPlain text is fine — blank lines become paragraphs. You can also paste simple HTML."}
            className={`${inputCls} leading-relaxed`}
          />
          <p className="mt-1.5 text-[11px] text-slate-400">
            Every email automatically gets an unsubscribe link in its footer.
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isLoading || readOnly}
          className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {isLoading ? "Saving…" : isEditing ? "Update draft" : "Save draft"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/dashboard/newsletter")}
          className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
