"use server";

import { cookies } from "next/headers";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import type { NewsletterCampaign } from "@/types/newsletter";

export async function getCampaignById(id: string): Promise<NewsletterCampaign | null> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
    const response = await apiClient<{ success: boolean; data: NewsletterCampaign }>(
      `${API_ROUTES.NEWSLETTER_CAMPAIGNS}/${id}`,
      cookieHeader ? { headers: { Cookie: cookieHeader } } : {},
    );
    return response.data || null;
  } catch (error) {
    console.error("Error fetching newsletter campaign:", error);
    return null;
  }
}
