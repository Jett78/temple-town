import { BaseEntity, PaginatedResponse, CommonResponse } from "./base-entity";

export interface Banner extends BaseEntity {
  title?: string | null;
  imageUrl: string;
  videoUrl?: string;
  type: "hero" | "mid";
  link?: string | null;
  buttonText?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export type BannerListResponse = CommonResponse<PaginatedResponse<Banner>>;
export type BannerResponse = CommonResponse<Banner>;
