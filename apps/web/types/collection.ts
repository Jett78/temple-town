export interface Collection {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
  /** Optional banner image (URL/key) uploaded from the dashboard. */
  imageKey?: string | null;
  createdAt: string;
  updatedAt: string;
  products?: CollectionProduct[];
  productsCount?: number;
  /** Primary image of the first product — set by the public list endpoint. */
  coverImageKey?: string | null;
}

export interface CollectionProduct {
  id: string;
  productId: string;
  sortOrder: number;
  name: string;
  slug: string;
  status: string;
  imageKey?: string | null;
  /** imageKey resolved to a full URL by the API. */
  imageUrl?: string | null;
}

export type CollectionWithProducts = Omit<Collection, "products"> & {
  products: import("@/types/product").Product[];
};
