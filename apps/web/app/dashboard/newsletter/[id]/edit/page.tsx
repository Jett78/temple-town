"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { NewsletterForm } from "@/components/dashboard/newsletter-form";
import type { NewsletterCampaign } from "@/types/newsletter";

export default function EditNewsletterPage() {
  const params = useParams();
  const id = params.id as string;
  const [campaign, setCampaign] = useState<NewsletterCampaign | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient<any>(`${API_ROUTES.NEWSLETTER_CAMPAIGNS}/${id}`);
        setCampaign((res as any)?.data ?? res);
      } catch (e: any) {
        setError(e?.message || "Failed to load the newsletter");
      }
    })();
  }, [id]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Edit Newsletter</h1>
      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      ) : !campaign ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : (
        <NewsletterForm campaign={campaign} />
      )}
    </div>
  );
}
