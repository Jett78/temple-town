"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Product, ProductVariant } from "@/types/product";
import type { ActiveFlashSaleProduct } from "@/types/flash-sale";
import { ChevronLeft, Plus } from "lucide-react";
import ProductImages from "@/components/product-images";
import ProductInfo from "@/components/product-info";
import type { SizeGuideRow } from "@/lib/size-guide";
// Reviews section commented out (2026-12-09) — imports kept for re-enable:
// import RatingSummary from "@/components/rating-summary";
// import ReviewList from "@/components/review-list";
// import ReviewForm from "@/components/review-form";
interface ProductDetailClientProps {
  product: Product;
  /** Store-wide size guide from the company profile (Step 65). */
  sizeGuide?: SizeGuideRow[] | null;
  sizeGuideImageUrl?: string | null;
  /** Server-rendered related-products section, streamed in behind Suspense. */
  relatedSlot?: React.ReactNode;
  flashSale?: ActiveFlashSaleProduct | null;
}

export default function ProductDetailClient({ product, relatedSlot, flashSale, sizeGuide, sizeGuideImageUrl }: ProductDetailClientProps) {
  // Draft 1: first available size pre-selected
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.variants?.find((v) => v.stockQuantity > 0 || v.allowBackorder) ??
      product.variants?.[0] ??
      null
  );
  const [descOpen, setDescOpen] = useState(false);
  // const [ratingFilter, setRatingFilter] = useState<number | null>(null); // reviews commented out

  // Always land at the very top of the product page (Step 113) —
  // client navigation was keeping part of the previous scroll.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    // Recently viewed for the search modal (Step 120)
    try {
      const key = "tt-recently-viewed-v1";
      const prev = JSON.parse(localStorage.getItem(key) || "[]") as any[];
      const entry = {
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: product.variants?.[0]?.price ?? product.price ?? null,
        imageUrl:
          product.images?.find((i: any) => i.isPrimary)?.url ||
          product.images?.[0]?.url ||
          null,
      };
      const next = [entry, ...prev.filter((x) => x.id !== product.id)].slice(0, 8);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }, [product.id]);

  const displayImages = product.images || [];
  const currentStock = selectedVariant?.stockQuantity ?? product.stockQuantity ?? 0;
  const isInStock = currentStock > 0;

  const matchingFlashSale = flashSale && selectedVariant && flashSale.variantId === selectedVariant.id
    ? flashSale
    : null;

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12 md:my-16 my-8 ">
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 mb-8 text-[13px] font-medium text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ChevronLeft size={14} />
          Back to shop
        </Link>

        {/* Draft 1: name + description left, gallery centre, buy panel right */}
        <div className="grid max-w-350 mx-auto gap-8 lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-12">
          <div className="order-2 min-w-0 lg:order-1 lg:sticky lg:top-24 lg:self-start">
            <h1 className="text-xl font-medium uppercase leading-snug tracking-[0.12em] text-gray-900 md:text-[22px]">
              {product.name}
            </h1>
            {product.description && (
              <div className="mt-8 border-y border-gray-200">
                <button
                  onClick={() => setDescOpen((o) => !o)}
                  aria-expanded={descOpen}
                  className="flex w-full items-center justify-between py-6 text-left"
                >
                  <span className="text-xs font-medium uppercase tracking-[0.2em] text-gray-900">
                    Description
                  </span>
                  <Plus
                    size={16}
                    className={`text-gray-500 transition-transform duration-300 ${descOpen ? "rotate-45" : ""}`}
                  />
                </button>
                {descOpen && (
                  <div
                    className="prose prose-sm max-w-none pb-7 text-sm leading-relaxed text-gray-600"
                    dangerouslySetInnerHTML={{ __html: product.description }}
                  />
                )}
              </div>
            )}
          </div>

          <div className="order-1 min-w-0 lg:order-2">
            <ProductImages
              images={displayImages}
              productName={product.name}
              isInStock={isInStock}
            />
          </div>

          <div className="order-3 min-w-0 lg:sticky lg:top-24 lg:self-start">
            <ProductInfo
              sizeGuide={sizeGuide ?? null}
              sizeGuideImageUrl={sizeGuideImageUrl ?? null}
              product={product}
              selectedVariant={selectedVariant}
              onSelectVariant={setSelectedVariant}
              flashSale={matchingFlashSale}
              showStickyBar
              pageLayout
            />
          </div>
        </div>

        {/* Reviews Section — commented out 2026-12-09 per Jeet
        
        <div className="mt-16 max-w-350 mx-auto pt-12 border-t border-gray-200">
          
          <div className="mb-10">
            <p className="text-[11px] font-bold tracking-widest text-gray-400 uppercase mb-2">
              Reviews
            </p>
            <div className="flex items-end justify-between gap-6 flex-wrap">
              <h2 className="font-display font-normal uppercase tracking-wider text-[22px] leading-none text-gray-900 md:text-[26px]">
                Customer Reviews
              </h2>
              <p className="text-sm text-gray-500 max-w-md">
                Honest feedback from customers who bought and used this product.
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-10">
            
            <div className="lg:col-span-1 space-y-6">
              <RatingSummary
                productId={product.id}
                selectedRating={ratingFilter}
                onSelectRating={setRatingFilter}
              />
              <ReviewForm productId={product.id} />
            </div>

            
            <div className="lg:col-span-2">
              <ReviewList
                productId={product.id}
                ratingFilter={ratingFilter}
                onRatingFilter={setRatingFilter}
              />
            </div>
          </div>
        </div>

        */}

        {relatedSlot}
      </div>
    </div>
  );
}
