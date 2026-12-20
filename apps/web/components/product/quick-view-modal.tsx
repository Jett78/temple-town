"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import type { Product, ProductVariant } from "@/types/product";
import type { ActiveFlashSaleProduct } from "@/types/flash-sale";
import ProductInfo from "@/components/product-info";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import type { SizeGuideRow } from "@/lib/size-guide";

interface QuickViewModalProps {
  product: Product;
  activeFlashSaleProduct?: ActiveFlashSaleProduct;
  onClose: () => void;
}

/**
 * Quick-view modal opened from the product card's "+" button (Atelio
 * pattern): image gallery on the left, the exact product-page info
 * column (variants, quantity, add to cart) on the right. Rendered in a
 * portal so it escapes the card's <Link> wrapper.
 */
export default function QuickViewModal({
  product,
  activeFlashSaleProduct,
  onClose,
}: QuickViewModalProps) {
  const images = product.images ?? [];
  // Store-wide size guide for the Know Your Size finder (Step 65).
  const { data: sizeGuideData } = useQuery({
    queryKey: ["company-profile-size-guide"],
    queryFn: async () => {
      const res = await apiClient<any>(API_ROUTES.COMPANY_PROFILE);
      const profile = (res as any)?.data ?? res;
      return {
        guide: (profile?.sizeGuide ?? null) as SizeGuideRow[] | null,
        imageUrl: (profile?.sizeGuideImageUrl ?? null) as string | null,
      };
    },
    staleTime: 5 * 60 * 1000,
  });
  const [activeImage, setActiveImage] = React.useState(0);

  // Default selection mirrors the card: the flash-sale variant when the
  // card is a flash-sale card, otherwise the cheapest in-stock variant.
  const [selectedVariant, setSelectedVariant] =
    React.useState<ProductVariant | null>(() => {
      const variants = product.variants ?? [];
      if (activeFlashSaleProduct?.variantId) {
        const flashVariant = variants.find(
          (v) => v.id === activeFlashSaleProduct.variantId,
        );
        if (flashVariant) return flashVariant;
      }
      const inStock = variants.filter((v) => v.stockQuantity > 0);
      if (inStock.length > 0) {
        return inStock.reduce((cheapest, current) =>
          current.price < cheapest.price ? current : cheapest,
        );
      }
      return variants[0] ?? null;
    });

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const currentImage = images[activeImage] ?? images[0];

  return createPortal(
    // Clicks inside the portal still bubble up the React tree to the
    // card's <Link> (portals keep React-tree hierarchy), which would
    // navigate to the product page — stop them at the modal root. The
    // modal's own buttons sit below this root, so they still fire.
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label="Close quick view"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
      />
      <div role="dialog" aria-modal="true" aria-label="Quick view" className="animate-in fade-in zoom-in-95 relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-y-auto bg-white shadow-2xl duration-200 sm:grid sm:grid-cols-2 sm:grid-rows-[minmax(0,1fr)] sm:overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center bg-white/90 text-gray-900 transition-colors hover:bg-black hover:text-white"
        >
          <X className="h-5 w-5" strokeWidth={1.5} />
        </button>

        {/* Gallery */}
        <div className="relative h-72 w-full shrink-0 bg-[#f6f6f6] sm:h-auto sm:min-h-0">
          {currentImage?.url ? (
            <Image
              src={currentImage.url}
              alt={product.name}
              fill
              className="object-contain p-8"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-5xl font-bold text-gray-200">
              {product.name.charAt(0)}
            </div>
          )}
          {images.length > 1 && (
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
              {images.map((image, i) => (
                <button
                  key={`${image.url}-${i}`}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  aria-label={`View image ${i + 1}`}
                  className={cn(
                    "relative h-12 w-12 overflow-hidden bg-white",
                    i === activeImage
                      ? "ring-2 ring-black"
                      : "opacity-70 ring-1 ring-gray-200 hover:opacity-100",
                  )}
                >
                  <Image
                    src={image.url}
                    alt=""
                    fill
                    className="object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info — the product page's own column, behaviour included */}
        <div className="p-6 sm:min-h-0 sm:overflow-y-auto sm:p-8">
          <ProductInfo
            sizeGuide={sizeGuideData?.guide ?? null}
            sizeGuideImageUrl={sizeGuideData?.imageUrl ?? null}
            product={product}
            selectedVariant={selectedVariant}
            onSelectVariant={setSelectedVariant}
            flashSale={activeFlashSaleProduct ?? null}
            onAddToCart={onClose}
          />
          <Link
            href={`/products/${product.slug}`}
            onClick={onClose}
            className="mt-6 inline-block text-[11px] font-medium uppercase tracking-[0.2em] text-gray-900 underline underline-offset-4 transition-colors hover:text-gray-500"
          >
            View full details
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
