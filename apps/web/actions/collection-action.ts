"use server";

import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import type { Collection, CollectionWithProducts } from "@/types/collection";

export async function getActiveCollections(): Promise<Collection[]> {
  try {
    const response = await apiClient<{ success: boolean; data: Collection[] }>(
      API_ROUTES.COLLECTION_ACTIVE,
      { next: { revalidate: 60, tags: ["collections"] } }
    );
    return response.data || [];
  } catch (error) {
    console.error("Error fetching active collections:", error);
    return [];
  }
}

export async function getCollectionBySlug(
  slug: string
): Promise<CollectionWithProducts | null> {
  try {
    const response = await apiClient<{
      success: boolean;
      data: CollectionWithProducts;
    }>(`${API_ROUTES.COLLECTION_ACTIVE}/${slug}`, {
      next: { revalidate: 60, tags: ["collections"] },
    });
    return response.data || null;
  } catch (error) {
    console.error("Error fetching collection:", error);
    return null;
  }
}

export async function getCollectionById(id: string): Promise<Collection | null> {
  try {
    const response = await apiClient<{ success: boolean; data: Collection }>(
      `${API_ROUTES.COLLECTION}/${id}`
    );
    return response.data || null;
  } catch (error) {
    console.error("Error fetching collection:", error);
    return null;
  }
}
