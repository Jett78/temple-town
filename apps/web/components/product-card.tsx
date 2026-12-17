"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus, ShoppingBag } from "lucide-react";
import type { Product } from "@/types/product";
import type { ActiveFlashSaleProduct } from "@/types/flash-sale";
import * as React from "react";
import WishlistButton from "@/components/wishlist/wishlist-button";
import QuickViewModal from "@/components/product/quick-view-modal";

interface ProductCardProps {
  product?: Product;
  index?: number;
  flashSalePrice?: number;
  flashSaleOriginalPrice?: number;
  flashSaleName?: string;
  activeFlashSaleProduct?: ActiveFlashSaleProduct;
}

/** Card price format, matching the reference design: RS1,550.00 */
function formatCardPrice(value: number): string {
  return `RS ${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getCheapestVariant(product: Product) {
  if (product.variants && product.variants.length > 0) {
    const inStockVariants = product.variants.filter((v) => v.stockQuantity > 0);
    if (inStockVariants.length > 0) {
      return inStockVariants.reduce((cheapest, current) =>
        current.price < cheapest.price ? current : cheapest
      );
    }
    return product.variants.reduce((cheapest, current) =>
      current.price < cheapest.price ? current : cheapest
    );
  }
  return null;
}

function getProductPriceValue(product: Product): number {
  const variant = getCheapestVariant(product);
  return variant ? variant.price : (product.price ?? 0);
}

function getCompareAtPriceValue(product: Product): number | null {
  const variant = getCheapestVariant(product);
  if (variant?.compareAtPrice && variant.compareAtPrice > variant.price) {
    return variant.compareAtPrice;
  }
  const comparePrice = product.compareAtPrice;
  if (comparePrice && comparePrice > (product.price ?? 0)) {
    return comparePrice;
  }
  return null;
}

function isOutOfStock(product: Product) {
  if (product.variants && product.variants.length > 0) {
    return product.variants.every((v) => v.stockQuantity <= 0);
  }
  return (product.stockQuantity ?? 0) <= 0;
}

function getDiscountPercent(product: Product): number | null {
  const variant = getCheapestVariant(product);
  if (variant?.compareAtPrice && variant.price) {
    if (variant.compareAtPrice > variant.price) {
      return Math.round(
        ((variant.compareAtPrice - variant.price) / variant.compareAtPrice) * 100
      );
    }
    return null;
  }
  const comparePrice = product.compareAtPrice;
  const price = product.price ?? 0;
  if (comparePrice && comparePrice > price) {
    return Math.round(((comparePrice - price) / comparePrice) * 100);
  }
  return null;
}


const BADGE_CLASS =
  "px-2 py-1 text-[10px] font-semibold tracking-[0.12em] z-10";

export default function ProductCard({
  product,
  flashSalePrice,
  flashSaleOriginalPrice,
  activeFlashSaleProduct,
}: ProductCardProps) {
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);

  if (!product && !activeFlashSaleProduct) return null;

  const primaryImage = activeFlashSaleProduct?.imageUrl
    ? { url: activeFlashSaleProduct.imageUrl, isPrimary: true }
    : product?.images?.find((img) => img.isPrimary) || product?.images?.[0];
  // Second image shown on hover (HUBA-style swap, Step 86).
  const hoverImage = product?.images?.find(
    (img) => img.url && img.url !== primaryImage?.url
  );
  const outOfStock = product ? isOutOfStock(product) : false;
  const discountPercent = product ? getDiscountPercent(product) : null;
  const compareAtPrice = product ? getCompareAtPriceValue(product) : null;

  const salePrice = activeFlashSaleProduct?.salePrice ?? flashSalePrice;
  const originalPrice = activeFlashSaleProduct?.originalPrice ?? flashSaleOriginalPrice;
  const hasFlashSale = salePrice != null && originalPrice != null && salePrice < originalPrice;
  const flashSaleDiscount = hasFlashSale
    ? Math.round(((originalPrice! - salePrice!) / originalPrice!) * 100)
    : null;

  const displayName = activeFlashSaleProduct?.productName ?? product?.name ?? "";
  const displaySlug = activeFlashSaleProduct?.productSlug ?? product?.slug ?? "";

  // Quick view: the "+" button (bottom-right of the card, HUBA layout)
  // opens the product detail modal instead of adding to the cart
  // directly. The shopper picks a variant inside the modal, like the
  // product page.
  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewOpen(true);
  };

  const canQuickView =
    !!product && !outOfStock && (product.variants?.length ?? 0) > 0;

  return (
    <Link href={`/products/${displaySlug}`} className="group relative block bg-white">
      {/* Image area — light gray, square top corners, slightly curved
          bottom corners; hover crossfades to the second image. */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-b-[10px] bg-[#f6f6f6]">
        {primaryImage?.url ? (
          <>
            <Image
              src={primaryImage.url}
              alt={displayName}
              fill
              className={`object-contain transition-opacity duration-300 ${hoverImage ? "group-hover:opacity-0" : ""}`}
            />
            {hoverImage?.url && (
              <Image
                src={hoverImage.url}
                alt={displayName}
                fill
                className="object-contain opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-4xl font-bold text-gray-200">
            {displayName.charAt(0)}
          </div>
        )}

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70">
            <span className="border border-white px-4 py-1.5 text-[11px] font-bold tracking-widest text-white">
              OUT OF STOCK
            </span>
          </div>
        )}

        {/* Badges, top-left */}
        <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-1.5">
          {hasFlashSale && flashSaleDiscount ? (
            <span className={`${BADGE_CLASS} bg-black text-white`}>
              FLASH SALE · {flashSaleDiscount}% OFF
            </span>
          ) : (
            discountPercent && (
              <span className={`${BADGE_CLASS} bg-black text-white`}>
                SAVE {discountPercent}%
              </span>
            )
          )}
        </div>

        {product && (
          <div className="absolute right-3 top-3 z-10">
            <WishlistButton product={product} size="sm" />
          </div>
        )}

      </div>

      {/* Bottom: title + price left, "+" add button right (HUBA layout) */}
      <div className="flex items-start justify-between gap-3 pt-4">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[17px] font-normal leading-snug text-gray-900">
            {displayName}
          </h3>
          {outOfStock ? (
            <p className="mt-1 text-[15px] text-gray-400">Out of stock</p>
          ) : (
            <div className="mt-1 flex items-center gap-2">
              {hasFlashSale ? (
                <>
                  <p className="text-[15px] text-gray-900">{formatCardPrice(salePrice!)}</p>
                  <p className="text-[15px] text-gray-400 line-through">{formatCardPrice(originalPrice!)}</p>
                </>
              ) : (
                <>
                  <p className="text-[15px] text-gray-900">
                    {product ? formatCardPrice(getProductPriceValue(product)) : ""}
                  </p>
                  {compareAtPrice && (
                    <p className="text-[15px] text-gray-400 line-through">
                      {formatCardPrice(compareAtPrice)}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {canQuickView ? (
          <button
            type="button"
            onClick={handleQuickView}
            aria-label={`Add ${displayName} to cart`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-transparent text-gray-900 transition-colors hover:border-black hover:bg-black hover:text-white"
          >
            <span className="relative inline-flex">
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
              <Plus className="absolute -bottom-1 -right-1.5 h-3 w-3" strokeWidth={2} />
            </span>
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-gray-400"
          >
            <span className="relative inline-flex">
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
              <Plus className="absolute -bottom-1 -right-1.5 h-3 w-3" strokeWidth={2} />
            </span>
          </span>
        )}
      </div>

      {quickViewOpen && product && (
        <QuickViewModal
          product={product}
          activeFlashSaleProduct={activeFlashSaleProduct}
          onClose={() => setQuickViewOpen(false)}
        />
      )}
    </Link>
  );
}
