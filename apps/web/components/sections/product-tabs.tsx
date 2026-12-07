"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/types/product";
import type { ActiveFlashSaleProduct } from "@/types/flash-sale";
import ProductCard from "@/components/product-card";

export interface ProductTab {
  id: string;
  name: string;
  products: Product[];
}

interface ProductTabsProps {
  title: string;
  tabs: ProductTab[];
  flashSaleProducts: ActiveFlashSaleProduct[];
  /** Query param the View All button filters by; null = plain /products. */
  viewAllParam: "categoryId" | "brandId" | null;
  /** Shown when the active tab has no products (e.g. a brand with none yet). */
  emptyText?: string;
}

/**
 * Tabbed product section: a row of tabs (categories or brands) with the
 * products of the selected tab in a grid below. Switching is instant —
 * the products for every tab are fetched on the server and passed in.
 */
export default function ProductTabs({
  title,
  tabs,
  flashSaleProducts,
  viewAllParam,
  emptyText,
}: ProductTabsProps) {
  const sliderRef = useRef<Slider | null>(null);
  const [activeId, setActiveId] = useState(tabs[0]?.id);
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  if (!active) return null;

  const viewAllHref =
    viewAllParam && active.id !== "all"
      ? `/products?${viewAllParam}=${active.id}`
      : "/products";

  return (
    <section className="py-14 sm:py-20">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        <div className="text-center">
          <h2 className="font-display text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
            {title}
          </h2>
        </div>

        {/* Tabs */}
        <div className="mt-9 flex flex-wrap justify-start border-b border-gray-200">
          {tabs.map((tab) => {
            const isActive = tab.id === active.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveId(tab.id)}
                aria-pressed={isActive}
                className={`relative px-4 py-3 text-[12px] font-bold uppercase tracking-[0.18em] transition-colors sm:px-5 ${
                  isActive ? "text-gray-900" : "text-gray-400 hover:text-gray-900"
                }`}
              >
                {tab.name}
                {isActive && (
                  <span className="absolute inset-x-4 -bottom-px h-[2px] bg-black" />
                )}
              </button>
            );
          })}
        </div>

        {/* Products of the active tab: 4 in a grid; more than 4 becomes a slider */}
        {active.products.length > 0 ? (
          active.products.length > 4 ? (
            <div key={active.id} className="relative mt-10">
              <Slider
                ref={sliderRef}
                dots
                infinite
                slidesToShow={4}
                slidesToScroll={1}
                speed={500}
                arrows={false}
                responsive={[
                  { breakpoint: 1280, settings: { slidesToShow: 3 } },
                  { breakpoint: 1023, settings: { slidesToShow: 2 } },
                  { breakpoint: 640, settings: { slidesToShow: 2 } },
                ]}
              >
                {active.products.map((product, index) => {
                  const productVariantIds = product.variants?.map((v) => v.id) || [];
                  const flashSale =
                    flashSaleProducts.find((fp) =>
                      productVariantIds.includes(fp.variantId)
                    ) || null;
                  return (
                    <div key={product.id} className="px-2">
                      <ProductCard
                        product={product}
                        index={index}
                        flashSalePrice={flashSale?.salePrice}
                        flashSaleOriginalPrice={flashSale?.originalPrice}
                        flashSaleName={flashSale?.flashSaleName}
                      />
                    </div>
                  );
                })}
              </Slider>
              <button
                type="button"
                onClick={() => sliderRef.current?.slickPrev()}
                aria-label="Previous products"
                className="absolute -left-3 top-[40%] z-10 -translate-y-1/2 border border-gray-200 bg-white p-2 transition-colors hover:border-gray-900 hover:bg-gray-50"
              >
                <ChevronLeft className="h-4 w-4 text-gray-900" />
              </button>
              <button
                type="button"
                onClick={() => sliderRef.current?.slickNext()}
                aria-label="Next products"
                className="absolute -right-3 top-[40%] z-10 -translate-y-1/2 border border-gray-200 bg-white p-2 transition-colors hover:border-gray-900 hover:bg-gray-50"
              >
                <ChevronRight className="h-4 w-4 text-gray-900" />
              </button>
            </div>
          ) : (
            <div
              key={active.id}
              className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-3 xl:grid-cols-4"
            >
              {active.products.map((product, index) => {
                const productVariantIds = product.variants?.map((v) => v.id) || [];
                const flashSale =
                  flashSaleProducts.find((fp) =>
                    productVariantIds.includes(fp.variantId)
                  ) || null;
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    flashSalePrice={flashSale?.salePrice}
                    flashSaleOriginalPrice={flashSale?.originalPrice}
                    flashSaleName={flashSale?.flashSaleName}
                  />
                );
              })}
            </div>
          )
        ) : (
          <p className="py-14 text-center text-sm text-gray-400">
            {emptyText || "No products here yet."}
          </p>
        )}

        <div className="mt-12 text-center">
          <Link
            href={viewAllHref}
            className="inline-block bg-black px-12 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-gray-800"
          >
            View All
          </Link>
        </div>
      </div>
    </section>
  );
}
