"use client";

import * as React from "react";
import Link from "next/link";
import { X, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { PanelBackdrop } from "./panel-backdrop";
import type { ProductSearch } from "./use-product-search";
import type { Product } from "@/types/product";

interface SearchPanelProps {
  open: boolean;
  onClose: () => void;
  search: ProductSearch;
}

function formatPrice(product: Product) {
  const price = product.variants?.[0]?.price ?? product.price;
  return price != null
    ? `NPR ${Number(price).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : "";
}

/**
 * Search modal — Brocade/Shopify style (Step 117): centred rounded
 * panel, search row on top, "Products" grid below (live results while
 * typing, suggested products otherwise).
 */
export function SearchPanel({ open, onClose, search }: SearchPanelProps) {
  const {
    query,
    results,
    suggestedProducts,
    isSearching,
    inputRef,
    handleSubmit,
    openProduct,
    discoverItems,
  } = search;

  React.useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open, inputRef]);

  const products = query.trim() ? results : suggestedProducts;

  const [recentlyViewed, setRecentlyViewed] = React.useState<any[]>([]);
  React.useEffect(() => {
    if (!open) return;
    try {
      setRecentlyViewed(
        JSON.parse(localStorage.getItem("tt-recently-viewed-v1") || "[]"),
      );
    } catch {
      setRecentlyViewed([]);
    }
  }, [open]);

  const clearRecentlyViewed = () => {
    try {
      localStorage.removeItem("tt-recently-viewed-v1");
    } catch {}
    setRecentlyViewed([]);
  };

  return (
    <>
      <PanelBackdrop open={open} onClose={onClose} />

      <aside
        className={cn(
          "fixed left-1/2 top-[6%] z-[80] flex max-h-[86vh] w-[min(94vw,880px)] -translate-x-1/2 flex-col overflow-hidden rounded-3xl border border-white/60 bg-white/75 shadow-2xl backdrop-blur-2xl transition-all duration-300",
          open
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0",
        )}
        aria-hidden={!open}
      >
        {/* Search row */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-b border-gray-200 px-5 py-4 md:px-7"
        >
          <Search className="h-5 w-5 shrink-0 text-gray-500" strokeWidth={1.5} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => search.setQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-lg text-gray-900 placeholder-gray-500 focus:outline-none"
          />
          {isSearching && (
            <div className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="shrink-0 text-gray-800 transition-colors hover:text-black"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </form>

        <div className="flex-1 overflow-y-auto px-5 pb-8 pt-5 md:px-7">
          {!query.trim() && recentlyViewed.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between">
                <p className="text-base text-gray-900">Recently viewed</p>
                <button
                  type="button"
                  onClick={clearRecentlyViewed}
                  className="text-sm text-gray-500 transition-colors hover:text-black"
                >
                  Clear
                </button>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
                {recentlyViewed.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    onClick={onClose}
                    className="text-left"
                  >
                    <span className="block aspect-square overflow-hidden bg-transparent">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-gray-300">
                          {item.name?.charAt(0)}
                        </span>
                      )}
                    </span>
                    <span className="mt-3 block text-[15px] font-light uppercase leading-snug text-gray-900">
                      {item.name}
                    </span>
                    {item.price != null && (
                      <span className="mt-0.5 block text-[15px] font-light text-gray-900">
                        NPR{" "}
                        {Number(item.price).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <p className="text-base text-gray-900">Products</p>

          {(isSearching && query.trim()) || (!query.trim() && products.length === 0) ? (
            <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4" aria-label="Searching products">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <span className="block aspect-square bg-black/10" />
                  <span className="mt-3 block h-4 w-3/4 bg-black/10" />
                  <span className="mt-2 block h-4 w-1/3 bg-black/10" />
                </div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
              {products.slice(0, 8).map((product) => {
                const productImage =
                  product.images?.find((img) => img.isPrimary) ||
                  product.images?.[0];
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => openProduct(product)}
                    className="text-left"
                  >
                    <span className="block aspect-square overflow-hidden bg-transparent">
                      {productImage?.url ? (
                        <img
                          src={productImage.url}
                          alt={product.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-gray-300">
                          {product.name.charAt(0)}
                        </span>
                      )}
                    </span>
                    <span className="mt-3 block text-[15px] font-light uppercase leading-snug text-gray-900">
                      {product.name}
                    </span>
                    <span className="mt-0.5 block text-[15px] font-light text-gray-900">
                      {formatPrice(product)}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-6 text-sm text-gray-500">
              {query.trim()
                ? `No products found for "${query.trim()}"`
                : "Start typing to search products."}
            </p>
          )}

          {discoverItems.length > 0 && (
            <>
              <div className="my-8 h-px bg-gray-200" />
              <p className="text-base text-gray-900">Discover</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {discoverItems.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={onClose}
                    className="rounded-full border border-gray-300 px-4 py-2 text-sm text-gray-800 transition-colors hover:border-gray-900"
                  >
                    {item.title}
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
