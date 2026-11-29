"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";
import { X, SlidersHorizontal, Tag, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface FilterOption {
  id: string;
  name: string;
}

interface FilterState {
  categoryId: string;
  subcategoryId: string;
  brandId: string;
  minPrice: string;
  maxPrice: string;
  minRating: string;
  inStockOnly: boolean;
}

interface ProductFilterProps {
  onFilterChange: (filters: FilterState) => void;
  initialFilters?: Partial<FilterState>;
  /**
   * "sidebar" (default) renders the full widget: active-filter chips,
   * a mobile toggle button with its own slide-over, and the filter
   * groups for a desktop sidebar. "drawer" renders the groups as
   * collapsible accordions (all closed at first, Atelio-style) for
   * embedding inside a page-owned drawer — same filters, same behaviour.
   */
  presentation?: "sidebar" | "drawer";
}

const DEFAULT_FILTERS: FilterState = {
  categoryId: "",
  subcategoryId: "",
  brandId: "",
  minPrice: "",
  maxPrice: "",
  minRating: "",
  inStockOnly: false,
};

/** Top of the price slider's range (NPR). Typing a bigger max still works. */
const PRICE_CAP = 100000;
const PRICE_STEP = 500;

const rangeThumbClasses =
  "pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent " +
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-[18px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-black [&::-webkit-slider-thumb]:cursor-pointer " +
  "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-[18px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-black [&::-moz-range-thumb]:border-none [&::-moz-range-thumb]:cursor-pointer";

/**
 * Atelio-style price filter: a dual-thumb range slider plus NPR
 * min/max inputs, committed with the APPLY button (not live).
 */
function PriceFilter({
  minPrice,
  maxPrice,
  onApply,
}: {
  minPrice: string;
  maxPrice: string;
  onApply: (min: string, max: string) => void;
}) {
  const [minVal, setMinVal] = useState(() => parseInt(minPrice) || 0);
  const [maxVal, setMaxVal] = useState(() =>
    maxPrice === "" ? PRICE_CAP : parseInt(maxPrice) || PRICE_CAP
  );

  // Re-sync when the committed filter changes from outside (e.g. Clear)
  useEffect(() => {
    setMinVal(parseInt(minPrice) || 0);
  }, [minPrice]);
  useEffect(() => {
    setMaxVal(maxPrice === "" ? PRICE_CAP : parseInt(maxPrice) || PRICE_CAP);
  }, [maxPrice]);

  const lo = Math.min(minVal, maxVal);
  const hi = Math.max(minVal, maxVal);
  const sliderLo = Math.min(lo, PRICE_CAP);
  const sliderHi = Math.min(hi, PRICE_CAP);

  const apply = () => {
    onApply(
      lo > 0 ? String(lo) : "",
      maxVal === PRICE_CAP ? "" : String(hi)
    );
  };

  return (
    <div>
      {/* Dual-thumb slider */}
      <div className="relative h-[18px]">
        <div className="absolute top-1/2 h-[2px] w-full -translate-y-1/2 bg-gray-300" />
        <div
          className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-black"
          style={{
            left: `${(sliderLo / PRICE_CAP) * 100}%`,
            right: `${100 - (sliderHi / PRICE_CAP) * 100}%`,
          }}
        />
        <input
          type="range"
          min={0}
          max={PRICE_CAP}
          step={PRICE_STEP}
          value={sliderLo}
          onChange={(e) => setMinVal(Math.min(parseInt(e.target.value), maxVal))}
          aria-label="Minimum price"
          className={cn(rangeThumbClasses, lo >= hi - PRICE_CAP * 0.05 ? "z-30" : "z-10")}
        />
        <input
          type="range"
          min={0}
          max={PRICE_CAP}
          step={PRICE_STEP}
          value={sliderHi}
          onChange={(e) => setMaxVal(Math.max(parseInt(e.target.value), minVal))}
          aria-label="Maximum price"
          className={cn(rangeThumbClasses, "z-20")}
        />
      </div>

      {/* NPR inputs + Apply */}
      <div className="mt-5 flex items-center gap-2">
        <div className="flex flex-1 items-center border border-gray-300 px-3 focus-within:border-black">
          <span className="mr-2 text-sm text-gray-400">NPR</span>
          <input
            type="number"
            min={0}
            value={minVal === 0 ? "" : minVal}
            placeholder="0"
            onChange={(e) => setMinVal(Math.max(0, parseInt(e.target.value) || 0))}
            aria-label="Minimum price in NPR"
            className="w-full py-2.5 text-right text-sm focus:outline-none"
          />
        </div>
        <span className="text-sm text-gray-400">to</span>
        <div className="flex flex-1 items-center border border-gray-300 px-3 focus-within:border-black">
          <span className="mr-2 text-sm text-gray-400">NPR</span>
          <input
            type="number"
            min={0}
            value={maxVal}
            onChange={(e) => setMaxVal(Math.max(0, parseInt(e.target.value) || 0))}
            aria-label="Maximum price in NPR"
            className="w-full py-2.5 text-right text-sm focus:outline-none"
          />
        </div>
        <button
          onClick={apply}
          className="bg-black px-5 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-gray-900"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

/** One collapsible group in the drawer presentation. */
function FilterAccordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-gray-200">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-5 text-left"
      >
        <span className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-900">
          {title}
        </span>
        <ChevronDown
          size={16}
          className={cn("text-gray-500 transition-transform duration-300", open && "rotate-180")}
        />
      </button>
      {open && <div className="pb-6">{children}</div>}
    </div>
  );
}

export default function ProductFilter({ onFilterChange, initialFilters = {}, presentation = "sidebar" }: ProductFilterProps) {
  const [filters, setFilters] = useState<FilterState>({
    categoryId: initialFilters.categoryId || "",
    subcategoryId: initialFilters.subcategoryId || "",
    brandId: initialFilters.brandId || "",
    minPrice: initialFilters.minPrice || "",
    maxPrice: initialFilters.maxPrice || "",
    minRating: initialFilters.minRating || "",
    inStockOnly: initialFilters.inStockOnly || false,
  });
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const { getAll: getCategories } = useCrud<FilterOption>({
    endpoint: API_ROUTES.CATEGORY,
    queryKey: "public-categories",
  });

  const { getAll: getSubcategories } = useCrud<FilterOption & { categoryId: string }>({
    endpoint: API_ROUTES.SUBCATEGORY,
    queryKey: "public-subcategories",
  });

  const { getAll: getBrands } = useCrud<FilterOption>({
    endpoint: API_ROUTES.BRAND,
    queryKey: "public-brands",
  });

  const { data: categoriesData } = getCategories({ take: 100, skip: 0, isActive: true });
  const { data: subcategoriesData } = getSubcategories({ take: 100, skip: 0, isActive: true });
  const { data: brandsData } = getBrands({ take: 100, skip: 0 });

  const categories = categoriesData || [];
  const allSubcategories = subcategoriesData || [];
  const brands = brandsData || [];

  const filteredSubcategories = filters.categoryId
    ? allSubcategories.filter((sub: FilterOption & { categoryId: string }) => sub.categoryId === filters.categoryId)
    : allSubcategories;

  const hasActiveFilters =
    filters.categoryId || filters.subcategoryId || filters.brandId || filters.minPrice || filters.maxPrice || filters.minRating || filters.inStockOnly;

  // Active filter chips for mobile display
  const activeFilters = useMemo(() => {
    const active: Array<{ key: string; label: string; value: string; onRemove: () => void }> = [];
    if (filters.inStockOnly) {
      active.push({ key: "inStockOnly", label: "Availability", value: "In stock only", onRemove: () => updateFilter("inStockOnly", false) });
    }
    if (filters.categoryId) {
      const cat = categories.find((c: FilterOption) => c.id === filters.categoryId);
      active.push({ key: "categoryId", label: "Category", value: cat?.name || filters.categoryId, onRemove: () => updateFilter("categoryId", "") });
    }
    if (filters.subcategoryId) {
      const sub = allSubcategories.find((s: FilterOption & { categoryId: string }) => s.id === filters.subcategoryId);
      active.push({ key: "subcategoryId", label: "Subcategory", value: sub?.name || filters.subcategoryId, onRemove: () => updateFilter("subcategoryId", "") });
    }
    if (filters.brandId) {
      const brand = brands.find((b: FilterOption) => b.id === filters.brandId);
      active.push({ key: "brandId", label: "Brand", value: brand?.name || filters.brandId, onRemove: () => updateFilter("brandId", "") });
    }
    if (filters.minPrice) {
      active.push({ key: "minPrice", label: "Min Price", value: `Rs. ${filters.minPrice}`, onRemove: () => updateFilter("minPrice", "") });
    }
    if (filters.maxPrice) {
      active.push({ key: "maxPrice", label: "Max Price", value: `Rs. ${filters.maxPrice}`, onRemove: () => updateFilter("maxPrice", "") });
    }
    if (filters.minRating) {
      active.push({ key: "minRating", label: "Rating", value: `${filters.minRating}★ & up`, onRemove: () => updateFilter("minRating", "") });
    }
    return active;
  }, [filters, categories, allSubcategories, brands]);

  // Sync internal state with initialFilters prop changes (bail out when unchanged to avoid render loops)
  useEffect(() => {
    setFilters((prev) => {
      const next: FilterState = {
        ...prev,
        categoryId: initialFilters.categoryId || "",
        subcategoryId: initialFilters.subcategoryId || "",
        brandId: initialFilters.brandId || "",
        minPrice: initialFilters.minPrice || "",
        maxPrice: initialFilters.maxPrice || "",
        minRating: initialFilters.minRating || "",
        inStockOnly: initialFilters.inStockOnly || false,
      };
      const unchanged = (Object.keys(next) as (keyof FilterState)[]).every(
        (key) => prev[key] === next[key]
      );
      return unchanged ? prev : next;
    });
  }, [initialFilters]);

  useEffect(() => {
    onFilterChange(filters);
  }, [filters, onFilterChange]);

  const updateFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => {
        const next = { ...prev, [key]: value };
        if (key === "categoryId") next.subcategoryId = "";
        return next;
      });
    },
    []
  );

  const clearFilters = () => setFilters({ ...DEFAULT_FILTERS });

  const handleCloseMobile = () => setMobileFilterOpen(false);

  const applyPrice = useCallback(
    (min: string, max: string) => {
      setFilters((prev) => ({ ...prev, minPrice: min, maxPrice: max }));
    },
    []
  );

  const radioRow = (
    selected: boolean,
    label: string,
    onSelect: () => void,
    name: string
  ) => (
    <label className="flex items-center gap-2.5 cursor-pointer group">
      <div className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${
        selected
          ? "border-primarymain bg-primarymain"
          : "border-gray-300 group-hover:border-gray-500"
      }`}>
        {selected && <div className="w-1.5 h-1.5 bg-white" />}
      </div>
      <input type="radio" name={name} checked={selected} onChange={onSelect} className="sr-only" />
      <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{label}</span>
    </label>
  );

  // ---- Group bodies (shared by the sidebar and drawer presentations) ----

  const availabilityBody = (
    <div className="flex items-center gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={filters.inStockOnly}
        aria-label="In stock only"
        onClick={() => updateFilter("inStockOnly", !filters.inStockOnly)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          filters.inStockOnly ? "bg-black" : "bg-gray-300"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            filters.inStockOnly ? "left-[22px]" : "left-0.5"
          )}
        />
      </button>
      <span
        className="cursor-pointer text-sm text-gray-600"
        onClick={() => updateFilter("inStockOnly", !filters.inStockOnly)}
      >
        In stock only
      </span>
    </div>
  );

  const categoryBody = (
    <div className="space-y-1.5">
      {categories.map((cat: FilterOption) => (
        <div key={cat.id}>
          {radioRow(filters.categoryId === cat.id, cat.name, () => updateFilter("categoryId", cat.id), "category")}
        </div>
      ))}
    </div>
  );

  const subcategoryBody = (
    <div className="space-y-1.5">
      {filteredSubcategories.map((sub: FilterOption) => (
        <div key={sub.id}>
          {radioRow(filters.subcategoryId === sub.id, sub.name, () => updateFilter("subcategoryId", sub.id), "subcategory")}
        </div>
      ))}
    </div>
  );

  const brandBody = (
    <div className="space-y-1.5">
      {brands.map((brand: FilterOption) => (
        <div key={brand.id}>
          {radioRow(filters.brandId === brand.id, brand.name, () => updateFilter("brandId", brand.id), "brand")}
        </div>
      ))}
    </div>
  );

  const priceBody = (
    <PriceFilter minPrice={filters.minPrice} maxPrice={filters.maxPrice} onApply={applyPrice} />
  );

  const ratingBody = (
    <div className="space-y-1.5">
      {[5, 4, 3, 2, 1].map((rating) => (
        <div key={rating}>
          {radioRow(
            filters.minRating === rating.toString(),
            `${rating} ★ & up`,
            () => updateFilter("minRating", rating.toString()),
            "rating"
          )}
        </div>
      ))}
      {filters.minRating && (
        <button
          onClick={() => updateFilter("minRating", "")}
          className="text-xs text-gray-400 hover:text-gray-900 transition-colors mt-1"
        >
          Clear rating
        </button>
      )}
    </div>
  );

  const showSubcategories = !!(filters.categoryId && filteredSubcategories.length > 0);

  // ---- Drawer presentation: Atelio-style accordions, all closed at first ----
  if (presentation === "drawer") {
    return (
      <div>
        <FilterAccordion title="Availability" open={!!openSections.availability} onToggle={() => toggleSection("availability")}>
          {availabilityBody}
        </FilterAccordion>
        <FilterAccordion title="Category" open={!!openSections.category} onToggle={() => toggleSection("category")}>
          {categoryBody}
        </FilterAccordion>
        {showSubcategories && (
          <FilterAccordion title="Subcategory" open={!!openSections.subcategory} onToggle={() => toggleSection("subcategory")}>
            {subcategoryBody}
          </FilterAccordion>
        )}
        <FilterAccordion title="Brand" open={!!openSections.brand} onToggle={() => toggleSection("brand")}>
          {brandBody}
        </FilterAccordion>
        <FilterAccordion title="Price" open={!!openSections.price} onToggle={() => toggleSection("price")}>
          {priceBody}
        </FilterAccordion>
        <FilterAccordion title="Rating" open={!!openSections.rating} onToggle={() => toggleSection("rating")}>
          {ratingBody}
        </FilterAccordion>
        {hasActiveFilters && (
          <div className="pt-5">
            <button
              onClick={clearFilters}
              className="text-sm font-medium text-gray-500 transition-colors hover:text-black"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>
    );
  }

  // ---- Sidebar presentation (original stacked layout) ----
  const groupSection = (title: string, body: React.ReactNode) => (
    <div className="border-t border-gray-100 pt-5">
      <h3 className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">{title}</h3>
      {body}
    </div>
  );

  const filterContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-gray-900">Filters</h2>
      </div>
      {groupSection("Availability", availabilityBody)}
      {groupSection("Category", categoryBody)}
      {showSubcategories && groupSection("Subcategory", subcategoryBody)}
      {groupSection("Brand", brandBody)}
      {groupSection("Price", priceBody)}
      {groupSection("Rating", ratingBody)}
      {hasActiveFilters && (
        <div className="md:hidden border-t border-gray-100 pt-5">
          <button
            onClick={clearFilters}
            className="w-full px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 transition-colors"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Active filter chips */}
      {hasActiveFilters && (
        <div className="mb-4 flex flex-wrap gap-2">
          {activeFilters.map((filter) => (
            <button
              key={filter.key}
              onClick={filter.onRemove}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primarymain/10 text-primarymain text-sm rounded-full border border-primarymain/20 hover:bg-primarymain/20 transition-colors"
            >
              <Tag size={10} className="flex-shrink-0" />
              <span className="font-medium">{filter.value}</span>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); filter.onRemove(); }}
                className="ml-1 p-0.5 hover:bg-primarymain/30 rounded-full"
                aria-label={`Remove ${filter.label} filter`}
              >
                <X size={10} />
              </button>
            </button>
          ))}
          <button
            onClick={clearFilters}
            className="md:hidden flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 text-sm rounded-full border border-red-200 hover:bg-red-100 transition-colors"
          >
            <X size={10} className="flex-shrink-0" />
            <span className="font-medium">Clear all</span>
          </button>
        </div>
      )}

      {/* Mobile toggle button */}
      <button
        onClick={() => setMobileFilterOpen(true)}
        className="md:hidden flex items-center gap-2 px-4 py-2 border border-gray-200 text-sm font-medium text-gray-700 hover:border-primarymain transition-colors"
      >
        <SlidersHorizontal size={14} />
        Filters
        {hasActiveFilters && (
          <span className="flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-primarymain rounded-full">
            {activeFilters.length}
          </span>
        )}
      </button>

      {/* Desktop filter (no wrapper, used in sticky container) */}
      <div className="hidden md:block">
        {filterContent}
      </div>

      {/* Mobile filter overlay with slide animation */}
      <div className={cn("fixed inset-0 z-50 md:hidden transition-opacity duration-300", mobileFilterOpen ? "opacity-100" : "pointer-events-none opacity-0")}>
        <div
          className="absolute inset-0 bg-black/30 transition-opacity duration-300"
          onClick={handleCloseMobile}
          style={{ opacity: mobileFilterOpen ? 1 : 0 }}
        />
        <div
          className={cn(
            "fixed inset-y-0 left-0 z-[70] w-80 max-w-full bg-white shadow-xl transition-transform duration-300 ease-out flex flex-col border-r border-gray-100",
            mobileFilterOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-bold text-gray-900">Filters</span>
              {hasActiveFilters && (
                <span className="flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-primarymain rounded-full">
                  {activeFilters.length}
                </span>
              )}
            </div>
            <button
              onClick={handleCloseMobile}
              className="p-1.5 text-gray-400 hover:text-gray-900 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Filter Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {filterContent}
          </div>
        </div>
      </div>
    </>
  );
}
