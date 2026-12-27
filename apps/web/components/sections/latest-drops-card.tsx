"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Product } from "@/types/product";
import QuickViewModal from "@/components/product/quick-view-modal";

function priceOf(product: Product): number {
  if (product.variants?.length) {
    const inStock = product.variants.filter((v) => v.stockQuantity > 0);
    const pool = inStock.length ? inStock : product.variants;
    return Math.min(...pool.map((v) => v.price));
  }
  return product.price ?? 0;
}

export default function LatestDropsCard({ product }: { product: Product }) {
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);
  const primaryImage =
    product.images?.find((img) => img.isPrimary) || product.images?.[0];
  const hoverImage = product.images?.find(
    (img) => img.url && img.url !== primaryImage?.url
  );

  return (
    <div className="group relative">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative mx-auto aspect-square w-[65%]">
          {primaryImage?.url && (
            <Image
              src={primaryImage.url}
              alt={product.name}
              fill
              className={`object-contain transition-opacity duration-500 ${hoverImage ? "group-hover:opacity-0" : ""}`}
              sizes="(max-width: 1024px) 50vw, 25vw"
            />
          )}
          {hoverImage?.url && (
            <Image
              src={hoverImage.url}
              alt={product.name}
              fill
              className="object-contain opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              sizes="(max-width: 1024px) 50vw, 25vw"
            />
          )}
        </div>
        <div className="mt-10 text-center">
          <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-gray-900">
            {product.name}
          </p>
          <p className="mt-1 text-xs font-light text-gray-700">
            NPR {priceOf(product).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
      </Link>
      <button
        type="button"
        aria-label={`Quick view ${product.name}`}
        onClick={() => setQuickViewOpen(true)}
        className="absolute bottom-10 right-0 p-1 text-gray-900 transition-opacity hover:opacity-60"
      >
        <Plus className="h-5 w-5" strokeWidth={1.5} />
      </button>
      {quickViewOpen && (
        <QuickViewModal product={product} onClose={() => setQuickViewOpen(false)} />
      )}
    </div>
  );
}
