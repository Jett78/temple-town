"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import type { Product } from "@/types/product";
import type { Category } from "@/types/category";
import type { DiscoverItem } from "./types";

interface UseProductSearchOptions {
  /** Called whenever a search action should also close the search panel. */
  onClose: () => void;
  /** Whether the search panel is open; product suggestions load lazily. */
  open: boolean;
  /** Live categories from the API, shown as Discover cards. */
  sortedCategories: Category[];
}

/**
 * All search behaviour for the navbar search panel: the debounced live
 * product lookup, real product-name suggestions, submitting a search,
 * and the "Discover similar…" cards derived from the live categories.
 */
export function useProductSearch({
  onClose,
  open,
  sortedCategories,
}: UseProductSearchOptions) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<Product[]>([]);
  const [suggestedProducts, setSuggestedProducts] = React.useState<Product[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  const fetchResults = React.useCallback(async (value: string) => {
    if (value.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    try {
      const response = await apiClient<{ data: Product[] }>(
        `${API_ROUTES.PRODUCT}?take=10&skip=0&search=${encodeURIComponent(value)}`,
      );
      setResults(response?.data || []);
    } catch {
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  React.useEffect(() => {
    fetchResults(debouncedQuery);
  }, [debouncedQuery, fetchResults]);

  // Suggestions are real product names from the API — Featured Products
  // first, topped up with the latest active products. Loaded once,
  // the first time the panel opens.
  React.useEffect(() => {
    if (!open || suggestedProducts.length > 0) return;
    let cancelled = false;
    (async () => {
      try {
        const featured = await apiClient<{ data: Product[] }>(
          `${API_ROUTES.PRODUCT}?isFeatured=true&status=active&take=8&skip=0`,
        );
        let products = featured?.data || [];
        if (products.length < 4) {
          const latest = await apiClient<{ data: Product[] }>(
            `${API_ROUTES.PRODUCT}?status=active&take=8&skip=0`,
          );
          const seen = new Set(products.map((p) => p.id));
          products = [
            ...products,
            ...(latest?.data || []).filter((p) => !seen.has(p.id)),
          ];
        }
        if (!cancelled) setSuggestedProducts(products.slice(0, 4));
      } catch {
        // No suggestions when the API is unreachable; search still works.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, suggestedProducts.length]);

  const submitSearch = React.useCallback(() => {
    if (query.trim()) {
      router.push(`/products?search=${encodeURIComponent(query.trim())}`);
      onClose();
    }
  }, [router, query, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch();
  };

  const openProduct = (product: Product) => {
    router.push(`/products/${product.slug}`);
    setQuery("");
    onClose();
  };

  const discoverItems: DiscoverItem[] = React.useMemo(() => {
    const all = sortedCategories.map((c) => ({
      key: c.id,
      title: c.name,
      subtitle: "Category",
      href: `/products?categoryId=${c.id}`,
    }));
    const q = query.trim().toLowerCase();
    if (q.length >= 2) {
      const matching = all.filter((item) =>
        item.title.toLowerCase().includes(q),
      );
      if (matching.length > 0) return matching.slice(0, 4);
    }
    return all.slice(0, 4);
  }, [sortedCategories, query]);

  return {
    query,
    setQuery,
    results,
    suggestedProducts,
    isSearching,
    inputRef,
    submitSearch,
    handleSubmit,
    openProduct,
    discoverItems,
  };
}

export type ProductSearch = ReturnType<typeof useProductSearch>;
