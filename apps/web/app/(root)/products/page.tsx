"use client";

import { useState, useCallback, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";
import type { Product } from "@/types/product";
import type { ActiveFlashSaleProduct } from "@/types/flash-sale";
import ProductCard from "@/components/product-card";
import ProductFilter from "@/components/product-filter";
import NoData from "@/components/no-data";
import { getActiveFlashSaleProducts } from "@/actions/flash-sale-action";
import { ChevronDown, ChevronLeft, ChevronRight, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
  { value: "oldest", label: "Oldest" },
  { value: "popularity", label: "Popularity" },
];

type GridCols = 2 | 3 | 4;

/** Small grid-layout icons for the toolbar view switcher. */
function GridIcon({ cols, className }: { cols: GridCols; className?: string }) {
  if (cols === 2) {
    return (
      <svg viewBox="0 0 18 18" className={className} fill="currentColor" aria-hidden="true">
        <rect x="1" y="1" width="7" height="7" />
        <rect x="10" y="1" width="7" height="7" />
        <rect x="1" y="10" width="7" height="7" />
        <rect x="10" y="10" width="7" height="7" />
      </svg>
    );
  }
  if (cols === 3) {
    return (
      <svg viewBox="0 0 18 18" className={className} fill="currentColor" aria-hidden="true">
        {[1, 7, 13].map((y) =>
          [1, 7, 13].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" />)
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" className={className} fill="currentColor" aria-hidden="true">
      {[0.5, 5, 9.5, 14].map((x) => (
        <rect key={x} x={x} y="1" width="3" height="16" />
      ))}
    </svg>
  );
}

export default function ProductsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const searchQuery = searchParams.get("search") || "";
  const categoryId = searchParams.get("categoryId") || "";
  const subcategoryId = searchParams.get("subcategoryId") || "";
  const brandId = searchParams.get("brandId") || "";
  const sortBy = searchParams.get("sortBy") || "newest";
  const isFeatured = searchParams.get("isFeatured") === "true";
  const [filters, setFilters] = useState({
    categoryId,
    subcategoryId,
    brandId,
    minPrice: "",
    maxPrice: "",
    minRating: "",
    inStockOnly: false,
  });
  const [page, setPage] = useState(1);
  const [flashSaleProducts, setFlashSaleProducts] = useState<ActiveFlashSaleProduct[]>([]);
  const [gridCols, setGridCols] = useState<GridCols>(4);
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const take = 20;

  // Sync filters with URL params when they change
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      categoryId,
      subcategoryId,
      brandId,
    }));
  }, [categoryId, subcategoryId, brandId]);

  const { getAllPaginated } = useCrud<Product>({
    endpoint: API_ROUTES.PRODUCT,
    queryKey: "public-products",
  });

  const { data: productsData, isLoading } = getAllPaginated({
    take,
    skip: (page - 1) * take,
    status: "active",
    ...(searchQuery && { search: searchQuery }),
    ...(filters.categoryId && { categoryId: filters.categoryId }),
    ...(filters.subcategoryId && { subcategoryId: filters.subcategoryId }),
    ...(filters.brandId && { brandId: filters.brandId }),
    ...(filters.minPrice && { minPrice: parseInt(filters.minPrice) }),
    ...(filters.maxPrice && { maxPrice: parseInt(filters.maxPrice) }),
    ...(filters.minRating && { minRating: parseInt(filters.minRating) }),
    ...(filters.inStockOnly && { stockStatus: "in_stock" }),
    ...(isFeatured && { isFeatured: true }),
    ...(sortBy && { sortBy }),
  });

  const products = productsData?.items || [];
  const total = productsData?.total || 0;
  const totalPages = Math.ceil(total / take);

  useEffect(() => {
    getActiveFlashSaleProducts().then(setFlashSaleProducts);
  }, []);

  // Lock body scroll + close on Escape while the filter drawer is open
  useEffect(() => {
    if (!filterOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFilterOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [filterOpen]);

  const handleFilterChange = useCallback((newFilters: typeof filters) => {
    setFilters(newFilters);
    setPage(1);
  }, []);

  const handleSortChange = (value: string) => {
    setSortOpen(false);
    const params = new URLSearchParams(searchParams.toString());
    if (value === "newest") {
      params.delete("sortBy");
    } else {
      params.set("sortBy", value);
    }
    params.set("page", "1");
    router.push(`/products?${params.toString()}`);
  };

  const hasActiveFilters = !!(
    filters.categoryId ||
    filters.subcategoryId ||
    filters.brandId ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.minRating ||
    filters.inStockOnly
  );

  const clearFilters = () => {
    handleFilterChange({
      categoryId: "",
      subcategoryId: "",
      brandId: "",
      minPrice: "",
      maxPrice: "",
      minRating: "",
      inStockOnly: false,
    });
  };

  const pageTitle = searchQuery ? searchQuery : isFeatured ? "Best Sellers" : "Shop All";

  const gridClass =
    gridCols === 2
      ? "grid-cols-2"
      : gridCols === 3
        ? "grid-cols-2 lg:grid-cols-3"
        : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4";

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        {/* Breadcrumb */}
        <nav className="text-[11px] uppercase tracking-[0.15em] text-gray-500 mt-10">
          <Link href="/" className="transition-colors hover:text-black">
            Home
          </Link>
          <span className="mx-2 text-gray-300">/</span>
          <Link href="/products" className="transition-colors hover:text-black">
            Shop
          </Link>
          <span className="mx-2 text-gray-300">/</span>
          <span className="text-gray-900">{pageTitle}</span>
        </nav>

        {/* Title */}
        <h1 className="font-display mt-10 text-center text-[26px] leading-none tracking-wide uppercase font-normal text-gray-900 md:text-[32px]">
          {pageTitle}
        </h1>

        {/* Toolbar */}
        <div className="mt-12 flex h-14 items-center justify-between border-y border-gray-200">
          {/* Grid view switcher (desktop) */}
          <div className="hidden items-center gap-5 lg:flex">
            {([2, 3, 4] as GridCols[]).map((cols) => (
              <button
                key={cols}
                onClick={() => setGridCols(cols)}
                aria-label={`${cols} columns`}
                className={cn(
                  "transition-colors",
                  gridCols === cols ? "text-black" : "text-gray-300 hover:text-gray-500"
                )}
              >
                <GridIcon cols={cols} className="h-[18px] w-[18px]" />
              </button>
            ))}
          </div>
          <div className="lg:hidden" />

          {/* Sort + Filter */}
          <div className="flex items-center gap-6 sm:gap-10">
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs uppercase tracking-[0.15em] text-gray-400 transition-colors hover:text-black"
              >
                Clear
              </button>
            )}

            <div className="relative">
              <button
                onClick={() => setSortOpen((o) => !o)}
                className="flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] text-gray-900"
              >
                Sort by
                <ChevronDown
                  size={14}
                  className={cn("transition-transform", sortOpen && "rotate-180")}
                />
              </button>
              {sortOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setSortOpen(false)} />
                  <div className="absolute right-0 top-full z-30 mt-3 w-60 border border-gray-200 bg-white py-2 shadow-lg">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => handleSortChange(opt.value)}
                        className={cn(
                          "flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] transition-colors hover:bg-gray-50",
                          sortBy === opt.value
                            ? "font-semibold text-gray-900"
                            : "text-gray-600"
                        )}
                      >
                        {opt.label}
                        {sortBy === opt.value && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => setFilterOpen(true)}
              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-gray-900"
            >
              Filter
              {hasActiveFilters && <span className="h-1.5 w-1.5 rounded-full bg-black" />}
            </button>
          </div>
        </div>

        {/* Grid / states */}
        <div className="mt-10">
          {isLoading ? (
            <div className={cn("grid gap-x-5 gap-y-12", gridClass)}>
              {[...Array(8)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[6/5] bg-gray-100" />
                  <div className="mx-auto mt-3 h-3 w-3/4 bg-gray-100" />
                  <div className="mx-auto mt-2 h-3 w-1/2 bg-gray-100" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <NoData title="products" />
          ) : (
            <>
              <div className={cn("grid gap-x-5 gap-y-12", gridClass)}>
                {products.map((product, index) => {
                  const productVariantIds = product.variants?.map((v: { id: string }) => v.id) || [];
                  const flashSale = flashSaleProducts.find((fp) =>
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

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-16 flex items-center justify-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    aria-label="Previous page"
                    className="flex h-10 w-10 items-center justify-center text-gray-500 transition-colors hover:text-black disabled:opacity-30 disabled:hover:text-gray-500"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => {
                      if (totalPages <= 7) return true;
                      if (p === 1 || p === totalPages) return true;
                      if (Math.abs(p - page) <= 1) return true;
                      return false;
                    })
                    .reduce<(number | string)[]>((acc, p, i, arr) => {
                      if (i > 0 && p - (arr[i - 1] as number) > 1) {
                        acc.push("...");
                      }
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, i) =>
                      typeof p === "string" ? (
                        <span key={`dots-${i}`} className="flex h-10 w-10 items-center justify-center text-sm text-gray-300">
                          ...
                        </span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={cn(
                            "flex h-10 w-10 items-center justify-center text-sm transition-colors",
                            page === p
                              ? "border border-black font-semibold text-black"
                              : "text-gray-500 hover:text-black"
                          )}
                        >
                          {p}
                        </button>
                      )
                    )}

                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    aria-label="Next page"
                    className="flex h-10 w-10 items-center justify-center text-gray-500 transition-colors hover:text-black disabled:opacity-30 disabled:hover:text-gray-500"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Filter drawer */}
      <div
        className={cn(
          "fixed inset-0 z-50 transition-opacity duration-300",
          filterOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <div className="absolute inset-0 bg-black/30" onClick={() => setFilterOpen(false)} />
        <div
          className={cn(
            "fixed inset-y-0 right-0 flex w-[min(92vw,400px)] flex-col bg-white shadow-xl transition-transform duration-300 ease-out",
            filterOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
            <span className="text-sm font-semibold uppercase tracking-[0.15em] text-gray-900">
              Filter
            </span>
            <button
              onClick={() => setFilterOpen(false)}
              aria-label="Close filters"
              className="flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] text-gray-500 transition-colors hover:text-black"
            >
              <X size={16} />
              Close
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            <ProductFilter
              onFilterChange={handleFilterChange}
              initialFilters={filters}
              presentation="drawer"
            />
          </div>

          <div className="border-t border-gray-200 p-4">
            <button
              onClick={() => setFilterOpen(false)}
              className="w-full bg-black py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-gray-900"
            >
              View results
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
