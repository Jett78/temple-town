"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import PrimaryButton from "@/components/ui/primary-button";
import FileUpload from "@/components/ui/file-upload";
import FileUploadMultiple from "@/components/ui/file-upload-multiple";
import FormField from "@/components/forms/form-field";
import { useCrud } from "@/hooks/useCRUD";
import { useForm } from "@/hooks/useForm";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { API_ROUTES } from "@/config/api-routes";
import { revalidateProduct, revalidateProducts } from "@/actions/revalidate-action";
import SubmittingLoader from "@/components/dashboard/submitting-loader";
import { TiptapEditor } from "@/components/ui/tiptap-editor";
import type { ProductFormProps } from "@/types/components";
import type { ProductVariant } from "@/types/product";

interface GuideRowState {
  size: string;
  chestMin: string;
  chestMax: string;
  heightMin: string;
  heightMax: string;
  weightMin: string;
  weightMax: string;
}

const emptyGuideRow = (size = ""): GuideRowState => ({
  size,
  chestMin: "",
  chestMax: "",
  heightMin: "",
  heightMax: "",
  weightMin: "",
  weightMax: "",
});

// Standard chest ranges (inches) used to prefill the size guide editor.
const STANDARD_GUIDE_CHEST: Record<string, [string, string]> = {
  XS: ["32", "35"],
  S: ["35", "38"],
  M: ["38", "40"],
  L: ["40", "42"],
  XL: ["42", "44"],
  "2XL": ["44", "46"],
  XXL: ["44", "46"],
  "3XL": ["46", "48"],
};

interface VariantRow {
  sku: string;
  price: string;
  compareAtPrice: string;
  costPrice: string;
  stockQuantity: string;
  allowBackorder: boolean;
  lowStockThreshold: string;
  weight: string;
  barcode: string;
  attributes: { attributeName: string; attributeValue: string }[];
}

function createEmptyVariant(): VariantRow {
  return {
    sku: "",
    price: "",
    compareAtPrice: "",
    costPrice: "",
    stockQuantity: "",
    allowBackorder: false,
    lowStockThreshold: "5",
    weight: "",
    barcode: "",
    attributes: [],
  };
}

function variantFromExisting(v: ProductVariant): VariantRow {
  return {
    sku: v.sku || "",
    price: v.price?.toString() || "",
    compareAtPrice: v.compareAtPrice?.toString() || "",
    costPrice: v.costPrice?.toString() || "",
    stockQuantity: v.stockQuantity?.toString() || "",
    allowBackorder: v.allowBackorder ?? false,
    lowStockThreshold: v.lowStockThreshold?.toString() || "5",
    weight: v.weight?.toString() || "",
    barcode: v.barcode || "",
    attributes: v.attributes?.map((a) => ({ attributeName: a.attributeName, attributeValue: a.attributeValue })) || [],
  };
}

const SIZE_PRESETS = ["S", "M", "L", "XL", "2XL", "3XL"];
const isSizeAttr = (name: string) => /size/i.test(name);
const isColorAttr = (name: string) => /colou?r/i.test(name);

function comboKey(color: string, size: string) {
  return `${color}::${size}`;
}

function slugPart(value: string) {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mostCommon(values: string[]): string {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) || 0) + 1);
  let best = "";
  let bestCount = 0;
  for (const [v, c] of counts) if (c > bestCount) { best = v; bestCount = c; }
  return best;
}

// "options" mode = the clothing flow (fixed Size + Color axes, one base
// price, generated combinations). "legacy" mode keeps the old free-form
// rows for products whose variants use other attributes.
function detectVariantMode(product: ProductFormProps["product"]): "simple" | "options" | "legacy" {
  const vars = product?.variants;
  if (!vars || vars.length === 0) return "simple";
  const ok = vars.every(
    (v) =>
      (v.attributes?.length ?? 0) > 0 &&
      v.attributes!.every((a) => isSizeAttr(a.attributeName) || isColorAttr(a.attributeName)),
  );
  return ok ? "options" : "legacy";
}

const selectClass = "flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50";

export function ProductForm({ product }: ProductFormProps) {
  const isEditing = !!product;

  const { create, put } = useCrud<Record<string, any>>({
    endpoint: API_ROUTES.PRODUCT,
    queryKey: "products",
    isAuthenticated: true,
  });

  const { getAll: getCategories } = useCrud<{ id: string; name: string }>({
    endpoint: API_ROUTES.CATEGORY,
    queryKey: "categories",
  });
  const { getAll: getSubcategories } = useCrud<{ id: string; name: string; categoryId: string }>({
    endpoint: API_ROUTES.SUBCATEGORY,
    queryKey: "subcategories",
  });
  const { getAll: getBrands } = useCrud<{ id: string; name: string }>({
    endpoint: API_ROUTES.BRAND,
    queryKey: "brands",
  });

  const { data: categoriesData } = getCategories({ take: 100, skip: 0 });
  const { data: subcategoriesData } = getSubcategories({ take: 100, skip: 0 });
  const { data: brandsData } = getBrands({ take: 100, skip: 0 });
  const categories: { id: string; name: string }[] = categoriesData || [];
  const allSubcategories: { id: string; name: string; categoryId: string }[] = subcategoriesData || [];
  const brands: { id: string; name: string }[] = brandsData || [];

  const { values, errors, setField } = useForm({
    name: product?.name || "",
    slug: product?.slug || "",
    description: product?.description || "",
    categoryId: product?.categoryId || "",
    subcategoryId: product?.subcategoryId || "",
    brandId: product?.brandId || "",
    sku: product?.sku || "",
    status: product?.status || "active",
    isFeatured: product?.isFeatured ?? false,
    tags: product?.tags?.join(", ") || "",
    isActive: product?.isActive ?? true,
    images: product?.images?.map((img) => ({ key: img.imageKey, url: img.url, isPrimary: img.isPrimary })) || [],
  });

  const subcategories = values.categoryId
    ? allSubcategories.filter((sub) => sub.categoryId === values.categoryId)
    : [];

  // Initialize variants from product data
  // If product has variants array with items, use those
  // Otherwise, create a single variant row from product-level fields
  const [variants, setVariants] = useState<VariantRow[]>(() => {
    if (product?.variants && product.variants.length > 0) {
      return product.variants.map(variantFromExisting);
    }
    // No variants — create a row from product-level fields
    if (product?.price !== undefined || product?.stockQuantity !== undefined) {
      return [{
        sku: product?.sku || "",
        name: "",
        price: product?.price?.toString() || "",
        compareAtPrice: product?.compareAtPrice?.toString() || "",
        costPrice: product?.costPrice?.toString() || "",
        stockQuantity: product?.stockQuantity?.toString() || "",
        allowBackorder: product?.allowBackorder ?? false,
        lowStockThreshold: product?.lowStockThreshold?.toString() || "5",
        weight: product?.weight?.toString() || "",
        barcode: product?.barcode || "",
        attributes: [],
      }];
    }
    return [];
  });
  const [useVariants, setUseVariants] = useState((product?.variants?.length ?? 0) > 0);

  // ----- Options mode (Size + Color generator) -----
  const [variantMode, setVariantMode] = useState<"simple" | "options" | "legacy">(() =>
    detectVariantMode(product),
  );
  const [optSizes, setOptSizes] = useState<string[]>(() => {
    if (detectVariantMode(product) !== "options") return [];
    const seen: string[] = [];
    for (const v of product!.variants!) {
      const size = v.attributes?.find((a) => isSizeAttr(a.attributeName))?.attributeValue;
      if (size && !seen.includes(size)) seen.push(size);
    }
    return seen;
  });
  const [optColors, setOptColors] = useState<string[]>(() => {
    if (detectVariantMode(product) !== "options") return [];
    const seen: string[] = [];
    for (const v of product!.variants!) {
      const color = v.attributes?.find((a) => isColorAttr(a.attributeName))?.attributeValue;
      if (color && !seen.includes(color)) seen.push(color);
    }
    return seen;
  });
  const [basePrice, setBasePrice] = useState<string>(() => {
    if (product?.price) return product.price.toString();
    if (product?.variants?.length) return mostCommon(product.variants.map((v) => v.price?.toString() || ""));
    return "";
  });
  const [baseCompareAt, setBaseCompareAt] = useState<string>(() => {
    if (product?.compareAtPrice) return product.compareAtPrice.toString();
    if (product?.variants?.length) return mostCommon(product.variants.map((v) => v.compareAtPrice?.toString() || ""));
    return "";
  });
  const [optGrid, setOptGrid] = useState<Record<string, VariantRow>>(() => {
    if (detectVariantMode(product) !== "options") return {};
    const grid: Record<string, VariantRow> = {};
    for (const v of product!.variants!) {
      const color = v.attributes?.find((a) => isColorAttr(a.attributeName))?.attributeValue || "";
      const size = v.attributes?.find((a) => isSizeAttr(a.attributeName))?.attributeValue || "";
      grid[comboKey(color, size)] = variantFromExisting(v);
    }
    return grid;
  });
  const [removedCombos, setRemovedCombos] = useState<string[]>([]);
  const [expandedCombo, setExpandedCombo] = useState<string | null>(null);
  const [bulkPrice, setBulkPrice] = useState("");
  // Quantity price breaks (Step 60): pooled per product across variants.
  const [tiers, setTiers] = useState<{ minQty: string; price: string }[]>(() =>
    (product?.quantityTiers ?? []).map((t) => ({ minQty: String(t.minQty), price: String(t.price) })),
  );
  // Know-Your-Size guide (Step 63): admin-defined measurement ranges.
  const [sizeGuide, setSizeGuide] = useState<GuideRowState[]>(() =>
    (product?.sizeGuide ?? []).map((r) => ({
      size: r.size,
      chestMin: r.chestMin?.toString() ?? "",
      chestMax: r.chestMax?.toString() ?? "",
      heightMin: r.heightMin?.toString() ?? "",
      heightMax: r.heightMax?.toString() ?? "",
      weightMin: r.weightMin?.toString() ?? "",
      weightMax: r.weightMax?.toString() ?? "",
    })),
  );
  const [guideOpen, setGuideOpen] = useState(false);
  // Sizes this product currently sells (for guide prefill).
  const productSizes = (() => {
    if (variantMode === "options") return optSizes;
    const found = new Set<string>();
    variants.forEach((r) =>
      r.attributes.forEach((a) => {
        if (a.attributeName.toLowerCase() === "size" && a.attributeValue) found.add(a.attributeValue);
      }),
    );
    return [...found];
  })();
  const fillStandardGuide = () => {
    const sizes = productSizes.length > 0 ? productSizes : ["S", "M", "L", "XL", "2XL"];
    setSizeGuide(
      sizes.map((sz) => {
        const row = emptyGuideRow(sz);
        const std = STANDARD_GUIDE_CHEST[sz.toUpperCase()];
        if (std) {
          row.chestMin = std[0];
          row.chestMax = std[1];
        }
        return row;
      }),
    );
  };

  // Highest price any variant of this product actually sells at — a bulk
  // tier at or above it can never apply (customers always pay the lower
  // price), so the form warns about such dead tiers.
  const maxSellingPrice = (() => {
    const nums: number[] = [];
    if (variantMode === "options") {
      const base = parseInt(basePrice, 10);
      if (Number.isFinite(base) && base > 0) nums.push(base);
      Object.values(optGrid).forEach((r) => {
        const n = parseInt(r.price, 10);
        if (Number.isFinite(n) && n > 0) nums.push(n);
      });
    } else {
      variants.forEach((r) => {
        const n = parseInt(r.price, 10);
        if (Number.isFinite(n) && n > 0) nums.push(n);
      });
    }
    return nums.length > 0 ? Math.max(...nums) : null;
  })();
  const [bulkCompareAt, setBulkCompareAt] = useState("");
  const [bulkStock, setBulkStock] = useState("");
  const [customSize, setCustomSize] = useState("");
  const [customColor, setCustomColor] = useState("");

  const autoSkuFor = (color: string, size: string) => {
    const prefix = slugPart(values.name || product?.name || "PRODUCT");
    const parts = [prefix, slugPart(color), slugPart(size)].filter(Boolean);
    return parts.join("-");
  };

  // Rebuild the combination grid for the given axes, keeping rows that
  // already exist (their price/stock/SKU survive) and creating inherited
  // rows for new combinations.
  const syncGrid = (colors: string[], sizes: string[], price: string, compareAt: string) => {
    setOptGrid((prev) => {
      const next: Record<string, VariantRow> = {};
      const colorList = colors.length > 0 ? colors : [""];
      const sizeList = sizes.length > 0 ? sizes : [""];
      for (const color of colorList) {
        for (const size of sizeList) {
          if (colors.length === 0 && sizes.length === 0) continue;
          const key = comboKey(color, size);
          if (removedCombos.includes(key)) continue;
          if (prev[key]) {
            next[key] = prev[key];
          } else {
            const row = createEmptyVariant();
            row.price = price;
            row.compareAtPrice = compareAt;
            row.sku = autoSkuFor(color, size);
            next[key] = row;
          }
        }
      }
      return next;
    });
  };

  const toggleAxisValue = (axis: "size" | "color", value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (axis === "size") {
      const next = optSizes.includes(trimmed) ? optSizes.filter((v) => v !== trimmed) : [...optSizes, trimmed];
      setOptSizes(next);
      syncGrid(optColors, next, basePrice, baseCompareAt);
    } else {
      const next = optColors.includes(trimmed) ? optColors.filter((v) => v !== trimmed) : [...optColors, trimmed];
      setOptColors(next);
      syncGrid(next, optSizes, basePrice, baseCompareAt);
    }
  };

  const handleBasePrice = (value: string) => {
    setOptGrid((prev) => {
      const next: Record<string, VariantRow> = {};
      for (const [key, row] of Object.entries(prev)) {
        next[key] = row.price === basePrice || row.price === "" ? { ...row, price: value } : row;
      }
      return next;
    });
    setBasePrice(value);
  };

  const handleBaseCompareAt = (value: string) => {
    setOptGrid((prev) => {
      const next: Record<string, VariantRow> = {};
      for (const [key, row] of Object.entries(prev)) {
        next[key] = row.compareAtPrice === baseCompareAt || row.compareAtPrice === "" ? { ...row, compareAtPrice: value } : row;
      }
      return next;
    });
    setBaseCompareAt(value);
  };

  const updateGridRow = (key: string, field: keyof VariantRow, value: any) => {
    setOptGrid((prev) => {
      const current = prev[key];
      if (!current) return prev;
      const row = { ...current };
      (row as any)[field] = value;
      return { ...prev, [key]: row };
    });
  };

  const removeCombo = (key: string) => {
    setRemovedCombos((prev) => [...prev, key]);
    setOptGrid((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const applyBulk = () => {
    setOptGrid((prev) => {
      const next: Record<string, VariantRow> = {};
      for (const [key, row] of Object.entries(prev)) {
        next[key] = {
          ...row,
          price: bulkPrice !== "" ? bulkPrice : row.price,
          compareAtPrice: bulkCompareAt !== "" ? bulkCompareAt : row.compareAtPrice,
          stockQuantity: bulkStock !== "" ? bulkStock : row.stockQuantity,
        };
      }
      return next;
    });
    setBulkPrice("");
    setBulkCompareAt("");
    setBulkStock("");
  };

  const startOptionsMode = () => {
    const seedPrice = variants[0]?.price || basePrice;
    const seedCompare = variants[0]?.compareAtPrice || baseCompareAt;
    if (seedPrice) setBasePrice(seedPrice);
    if (seedCompare) setBaseCompareAt(seedCompare);
    setVariantMode("options");
    setUseVariants(true);
  };

  const orderedCombos = () => {
    const colorList = optColors.length > 0 ? optColors : [""];
    const sizeList = optSizes.length > 0 ? optSizes : [""];
    const list: { key: string; color: string; size: string }[] = [];
    for (const color of colorList) {
      for (const size of sizeList) {
        if (optColors.length === 0 && optSizes.length === 0) continue;
        const key = comboKey(color, size);
        if (optGrid[key]) list.push({ key, color, size });
      }
    }
    return list;
  };

  const isPending = isEditing ? put.isPending : create.isPending;

  const { onSuccess, onError } = useFormSubmit({
    entityName: "Product",
    redirectPath: "/dashboard/products",
    entityId: product?.id,
    revalidateAction: async (payload?: Record<string, any>) => {
      if (isEditing && product?.slug) {
        // If slug changed, revalidate both old and new slug
        const newSlug = payload?.slug;
        if (newSlug && newSlug !== product.slug) {
          await revalidateProduct(product.slug);
          await revalidateProduct(newSlug);
        } else {
          await revalidateProduct(product.slug);
        }
      } else {
        // Product creation - revalidate products list
        await revalidateProducts();
      }
    },
  });

  const addVariant = () => {
    setVariants([...variants, createEmptyVariant()]);
    setUseVariants(true);
  };

  const removeVariant = (index: number) => {
    const next = variants.filter((_, i) => i !== index);
    setVariants(next);
    if (next.length === 0) setUseVariants(false);
  };

  const updateVariant = (index: number, field: keyof VariantRow, value: any) => {
    setVariants(variants.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
  };

  const addAttribute = (variantIndex: number) => {
    setVariants(variants.map((v, i) =>
      i === variantIndex
        ? { ...v, attributes: [...v.attributes, { attributeName: "", attributeValue: "" }] }
        : v
    ));
  };

  const removeAttribute = (variantIndex: number, attrIndex: number) => {
    setVariants(variants.map((v, i) =>
      i === variantIndex
        ? { ...v, attributes: v.attributes.filter((_, ai) => ai !== attrIndex) }
        : v
    ));
  };

  const updateAttribute = (variantIndex: number, attrIndex: number, field: "attributeName" | "attributeValue", value: string) => {
    setVariants(variants.map((v, i) =>
      i === variantIndex
        ? {
            ...v,
            attributes: v.attributes.map((a, ai) =>
              ai === attrIndex ? { ...a, [field]: value } : a
            ),
          }
        : v
    ));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const slug =
      values.slug ||
      values.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const payload: Record<string, any> = {
      name: values.name,
      slug,
      description: values.description,
      categoryId: values.categoryId || undefined,
      subcategoryId: values.subcategoryId || undefined,
      brandId: values.brandId || undefined,
      sku: values.sku || undefined,
      status: values.status,
      isFeatured: values.isFeatured,
      isActive: values.isActive,
      tags: values.tags
        ? values.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
        : undefined,
      images: values.images.map((img) => img.key),
      quantityTiers: tiers
        .map((t) => ({ minQty: parseInt(t.minQty, 10), price: parseInt(t.price, 10) }))
        .filter((t) => Number.isFinite(t.minQty) && Number.isFinite(t.price) && t.minQty >= 2 && t.price > 0)
        .sort((a, b) => a.minQty - b.minQty),
      sizeGuide: sizeGuide
        .map((r) => {
          const n = (v: string) => {
            const x = parseFloat(v);
            return Number.isFinite(x) && x > 0 ? x : undefined;
          };
          return {
            size: r.size.trim(),
            chestMin: n(r.chestMin),
            chestMax: n(r.chestMax),
            heightMin: n(r.heightMin),
            heightMax: n(r.heightMax),
            weightMin: n(r.weightMin),
            weightMax: n(r.weightMax),
          };
        })
        .filter(
          (r) =>
            r.size &&
            [r.chestMin, r.chestMax, r.heightMin, r.heightMax, r.weightMin, r.weightMax].some(
              (v) => v !== undefined,
            ),
        ),
    };

    const rowToPayload = (v: VariantRow, i: number) => {
      const variantPayload: Record<string, any> = {
        sku: v.sku,
        price: parseInt(v.price, 10) || 0,
        stockQuantity: parseInt(v.stockQuantity, 10) || 0,
        sortOrder: i,
      };
      if (v.compareAtPrice) variantPayload.compareAtPrice = parseInt(v.compareAtPrice, 10);
      if (v.costPrice) variantPayload.costPrice = parseInt(v.costPrice, 10);
      if (v.allowBackorder) variantPayload.allowBackorder = true;
      if (v.lowStockThreshold) variantPayload.lowStockThreshold = parseInt(v.lowStockThreshold, 10);
      if (v.weight) variantPayload.weight = parseInt(v.weight, 10);
      if (v.barcode) variantPayload.barcode = v.barcode;
      if (v.attributes.length > 0) {
        variantPayload.attributes = v.attributes
          .filter((a) => a.attributeName && a.attributeValue)
          .map((a, ai) => ({
            attributeName: a.attributeName,
            attributeValue: a.attributeValue,
            sortOrder: ai,
          }));
      }
      return variantPayload;
    };

    if (variantMode === "options") {
      // The product keeps the base price; variants inherit it unless a
      // row was given its own price.
      if (basePrice) payload.price = parseInt(basePrice, 10);
      if (baseCompareAt) payload.compareAtPrice = parseInt(baseCompareAt, 10);
      payload.variants = orderedCombos().map(({ key, color, size }, i) => {
        const variantPayload = rowToPayload(optGrid[key] as VariantRow, i);
        const attrs: Record<string, any>[] = [];
        if (color) attrs.push({ attributeName: "Color", attributeValue: color, sortOrder: 0 });
        if (size) attrs.push({ attributeName: "Size", attributeValue: size, sortOrder: attrs.length });
        if (attrs.length > 0) variantPayload.attributes = attrs;
        return variantPayload;
      });
    } else if (useVariants && variants.length > 0) {
      payload.variants = variants.map((v, i) => rowToPayload(v, i));
    } else {
      const firstVariant = variants[0];
      if (firstVariant) {
        if (firstVariant.price) {
          payload.price = parseInt(firstVariant.price, 10);
        }
        if (firstVariant.compareAtPrice) {
          payload.compareAtPrice = parseInt(firstVariant.compareAtPrice, 10);
        }
        if (firstVariant.costPrice) {
          payload.costPrice = parseInt(firstVariant.costPrice, 10);
        }
        if (firstVariant.stockQuantity) {
          payload.stockQuantity = parseInt(firstVariant.stockQuantity, 10);
        }
        if (firstVariant.weight) {
          payload.weight = parseInt(firstVariant.weight, 10);
        }
      }
    }

    if (isEditing) {
      put.mutate({ id: product.id, data: payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {isPending && <SubmittingLoader status={isEditing ? "Updating product" : "Creating product"} />}

      {/* Product Information */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-6 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Product Information</h3>
          <p className="text-xs text-slate-500 mt-1">Basic product details.</p>
        </div>

        <FormField
          label="Name *"
          name="name"
          value={values.name}
          onChange={(e) => setField("name", e.target.value)}
          placeholder="Product name"
          errors={errors.name}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Category</label>
            <select
              name="categoryId"
              value={values.categoryId}
              onChange={(e) => {
                setField("categoryId", e.target.value);
                setField("subcategoryId", "");
              }}
              className={selectClass}
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Subcategory</label>
            <select
              name="subcategoryId"
              value={values.subcategoryId}
              onChange={(e) => setField("subcategoryId", e.target.value)}
              className={selectClass}
              disabled={!values.categoryId}
            >
              <option value="">Select a subcategory</option>
              {subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Brand</label>
            <select
              name="brandId"
              value={values.brandId}
              onChange={(e) => setField("brandId", e.target.value)}
              className={selectClass}
            >
              <option value="">Select a brand</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>{brand.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Description</label>
          <TiptapEditor
            content={values.description}
            onChange={(content) => setField("description", content)}
            placeholder="Product description"
            className="min-h-[200px] max-h-[300px]"
          />
        </div>

        <FormField
          label="Tags (comma-separated)"
          name="tags"
          value={values.tags}
          onChange={(e) => setField("tags", e.target.value)}
          placeholder="tag1, tag2, tag3"
          errors={errors.tags}
        />
      </div>

      {/* Variants */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-6 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Pricing & Variants</h3>
            <p className="text-xs text-slate-500 mt-1">
              {variantMode === "options"
                ? "Pick the colors and sizes — every combination is created for you at the base price. Change a row only when that variant differs."
                : variantMode === "legacy"
                  ? "This product uses custom attributes, so its variants are edited row by row."
                  : "Set one price for a simple product, or add sizes and colors to sell it as variants."}
            </p>
          </div>
          {variantMode === "legacy" && (
            <Button type="button" variant="default" size="sm" onClick={addVariant}>
              + Add Variant
            </Button>
          )}
        </div>

        {variantMode === "simple" && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              No variants. Price and stock below create a default variant automatically.
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Price (Rs)*"
                name="defaultPrice"
                type="number"
                value={variants[0]?.price || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setVariants((prev) => {
                    if (prev.length === 0) {
                      const v = createEmptyVariant();
                      v.price = val;
                      return [v];
                    }
                    return prev.map((v, i) => (i === 0 ? { ...v, price: val } : v));
                  });
                }}
                placeholder="2999"
                hint="Enter the price in rupees, e.g. 2999"
              />
              <FormField
                label="Compare At Price"
                name="defaultCompareAtPrice"
                type="number"
                value={variants[0]?.compareAtPrice || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setVariants((prev) => {
                    if (prev.length === 0) {
                      const v = createEmptyVariant();
                      v.compareAtPrice = val;
                      return [v];
                    }
                    return prev.map((v, i) => (i === 0 ? { ...v, compareAtPrice: val } : v));
                  });
                }}
                placeholder="3499"
              />
              <FormField
                label="Cost Price"
                name="defaultCostPrice"
                type="number"
                value={variants[0]?.costPrice || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setVariants((prev) => {
                    if (prev.length === 0) {
                      const v = createEmptyVariant();
                      v.costPrice = val;
                      return [v];
                    }
                    return prev.map((v, i) => (i === 0 ? { ...v, costPrice: val } : v));
                  });
                }}
                placeholder="1500"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Stock Quantity"
                name="defaultStockQuantity"
                type="number"
                value={variants[0]?.stockQuantity || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setVariants((prev) => {
                    if (prev.length === 0) {
                      const v = createEmptyVariant();
                      v.stockQuantity = val;
                      return [v];
                    }
                    return prev.map((v, i) => (i === 0 ? { ...v, stockQuantity: val } : v));
                  });
                }}
                placeholder="0"
              />
              <FormField
                label="SKU"
                name="defaultSku"
                value={variants[0]?.sku || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setVariants((prev) => {
                    if (prev.length === 0) {
                      const v = createEmptyVariant();
                      v.sku = val;
                      return [v];
                    }
                    return prev.map((v, i) => (i === 0 ? { ...v, sku: val } : v));
                  });
                }}
                placeholder="PROD-001"
              />
              <FormField
                label="Weight (g)"
                name="defaultWeight"
                type="number"
                value={variants[0]?.weight || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setVariants((prev) => {
                    if (prev.length === 0) {
                      const v = createEmptyVariant();
                      v.weight = val;
                      return [v];
                    }
                    return prev.map((v, i) => (i === 0 ? { ...v, weight: val } : v));
                  });
                }}
                placeholder="200"
              />
            </div>
            <div className="border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={startOptionsMode}
                className="inline-flex h-9 items-center rounded-md bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
              >
                + Add sizes / colors
              </button>
              <p className="mt-2 text-xs text-slate-500">
                For clothing: pick sizes and colors and every combination is generated at one price.
              </p>
            </div>
          </div>
        )}

        {variantMode === "legacy" && variants.map((variant, vi) => (
          <div key={vi} className="rounded-md border border-slate-200 bg-slate-50/50 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Variant {vi + 1}
              </h4>
              <button
                type="button"
                onClick={() => removeVariant(vi)}
                className="text-xs text-rose-600 hover:text-rose-700 font-medium"
              >
                Remove
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="SKU"
                name={`variant-sku-${vi}`}
                value={variant.sku}
                onChange={(e) => updateVariant(vi, "sku", e.target.value)}
                placeholder="PROD-001-BLU"
              />
              <FormField
                label="Price (Rs) *"
                name={`variant-price-${vi}`}
                type="number"
                value={variant.price}
                onChange={(e) => updateVariant(vi, "price", e.target.value)}
                placeholder="2999"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Compare At Price"
                name={`variant-compare-${vi}`}
                type="number"
                value={variant.compareAtPrice}
                onChange={(e) => updateVariant(vi, "compareAtPrice", e.target.value)}
                placeholder="3499"
              />
              <FormField
                label="Cost Price"
                name={`variant-cost-${vi}`}
                type="number"
                value={variant.costPrice}
                onChange={(e) => updateVariant(vi, "costPrice", e.target.value)}
                placeholder="1500"
              />
              <FormField
                label="Stock Quantity"
                name={`variant-stock-${vi}`}
                type="number"
                value={variant.stockQuantity}
                onChange={(e) => updateVariant(vi, "stockQuantity", e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Weight (g)"
                name={`variant-weight-${vi}`}
                type="number"
                value={variant.weight}
                onChange={(e) => updateVariant(vi, "weight", e.target.value)}
                placeholder="200"
              />
              <FormField
                label="Barcode"
                name={`variant-barcode-${vi}`}
                value={variant.barcode}
                onChange={(e) => updateVariant(vi, "barcode", e.target.value)}
                placeholder="123456789"
              />
              <FormField
                label="Low Stock Threshold"
                name={`variant-threshold-${vi}`}
                type="number"
                value={variant.lowStockThreshold}
                onChange={(e) => updateVariant(vi, "lowStockThreshold", e.target.value)}
                placeholder="5"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id={`allowBackorder-${vi}`}
                checked={variant.allowBackorder}
                onChange={(e) => updateVariant(vi, "allowBackorder", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/20"
              />
              <label htmlFor={`allowBackorder-${vi}`} className="text-sm text-slate-700">
                Allow backorder
              </label>
            </div>

            {/* Attributes */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Attributes</span>
                <button
                  type="button"
                  onClick={() => addAttribute(vi)}
                  className="text-xs text-primary hover:text-primary/80 font-medium"
                >
                  + Add Attribute
                </button>
              </div>

              {variant.attributes.length === 0 && (
                <p className="text-xs text-slate-400">No attributes yet. Add attributes like Color, Size, etc.</p>
              )}

              {variant.attributes.map((attr, ai) => (
                <div key={ai} className="flex items-end gap-2">
                  <div className="flex-1">
                    <FormField
                      label=""
                      name={`attr-name-${vi}-${ai}`}
                      value={attr.attributeName}
                      onChange={(e) => updateAttribute(vi, ai, "attributeName", e.target.value)}
                      placeholder="Name (e.g. Color)"
                    />
                  </div>
                  <div className="flex-1">
                    <FormField
                      label=""
                      name={`attr-value-${vi}-${ai}`}
                      value={attr.attributeValue}
                      onChange={(e) => updateAttribute(vi, ai, "attributeValue", e.target.value)}
                      placeholder="Value (e.g. Blue)"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttribute(vi, ai)}
                    className="h-10 px-2 text-rose-600 hover:text-rose-700 text-sm shrink-0"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}

        {variantMode === "options" && (
          <div className="space-y-6">
            {/* Base price band */}
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Price (Rs) * — same for every variant"
                  name="basePrice"
                  type="number"
                  value={basePrice}
                  onChange={(e) => handleBasePrice(e.target.value)}
                  placeholder="2999"
                  hint="New variants start at this price. Edit a row only when that variant's price differs."
                />
                <FormField
                  label="Compare At Price (Rs)"
                  name="baseCompareAt"
                  type="number"
                  value={baseCompareAt}
                  onChange={(e) => handleBaseCompareAt(e.target.value)}
                  placeholder="3499"
                />
              </div>
            </div>

            {/* Axes */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-baseline justify-between">
                  <label className="text-sm font-semibold text-slate-800">Colors</label>
                  <span className="text-xs text-slate-400">{optColors.length} selected</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {optColors.map((color) => (
                    <span key={color} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 py-1.5 pl-3.5 pr-2.5 text-xs font-medium text-white">
                      {color}
                      <button type="button" onClick={() => toggleAxisValue("color", color)} className="text-white/60 transition-colors hover:text-white" aria-label={`Remove color ${color}`}>✕</button>
                    </span>
                  ))}
                  <input
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        toggleAxisValue("color", customColor);
                        setCustomColor("");
                      }
                    }}
                    placeholder="Type a color + Enter"
                    className="h-9 w-48 rounded-full border border-dashed border-slate-300 bg-white px-3.5 text-xs placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                  />
                </div>
                {optColors.length === 0 && (
                  <p className="mt-3 text-xs text-slate-400">e.g. Black, Cream, Navy — press Enter after each one.</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-baseline justify-between">
                  <label className="text-sm font-semibold text-slate-800">Sizes</label>
                  <span className="text-xs text-slate-400">{optSizes.length} selected</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {SIZE_PRESETS.map((size) => {
                    const active = optSizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => toggleAxisValue("size", size)}
                        className={`h-9 min-w-11 rounded-lg px-3 text-[13px] font-medium transition-all ${active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800"}`}
                      >
                        {size}
                      </button>
                    );
                  })}
                  {optSizes.filter((size) => !SIZE_PRESETS.includes(size)).map((size) => (
                    <span key={size} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 py-1.5 pl-3.5 pr-2.5 text-xs font-medium text-white">
                      {size}
                      <button type="button" onClick={() => toggleAxisValue("size", size)} className="text-white/60 transition-colors hover:text-white" aria-label={`Remove size ${size}`}>✕</button>
                    </span>
                  ))}
                  <input
                    value={customSize}
                    onChange={(e) => setCustomSize(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        toggleAxisValue("size", customSize);
                        setCustomSize("");
                      }
                    }}
                    placeholder="Custom + Enter"
                    className="h-9 w-36 rounded-full border border-dashed border-slate-300 bg-white px-3.5 text-xs placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                  />
                </div>
                {optSizes.length === 0 && (
                  <p className="mt-3 text-xs text-slate-400">Tap the sizes you sell, or add your own.</p>
                )}
              </div>
            </div>

            {/* Combination grid */}
            {orderedCombos().length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center">
                <p className="text-sm font-medium text-slate-600">No variants yet</p>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
                  Pick at least one color or size above and every combination appears here, already priced.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                {/* Bulk toolbar */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Apply to all</span>
                  <input value={bulkPrice} onChange={(e) => setBulkPrice(e.target.value)} type="number" placeholder="Price" className="h-8 w-24 rounded-md border border-slate-200 bg-white px-2.5 text-[13px]" />
                  <input value={bulkCompareAt} onChange={(e) => setBulkCompareAt(e.target.value)} type="number" placeholder="Compare at" className="h-8 w-28 rounded-md border border-slate-200 bg-white px-2.5 text-[13px]" />
                  <input value={bulkStock} onChange={(e) => setBulkStock(e.target.value)} type="number" placeholder="Stock" className="h-8 w-24 rounded-md border border-slate-200 bg-white px-2.5 text-[13px]" />
                  <button type="button" onClick={applyBulk} className="h-8 rounded-md bg-slate-900 px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-slate-700">
                    Apply
                  </button>
                  <span className="ml-auto hidden text-xs text-slate-400 sm:block">
                    {orderedCombos().length} variants · Total stock {orderedCombos().reduce((sum, { key }) => sum + (parseInt(optGrid[key]?.stockQuantity || "0", 10) || 0), 0)}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[720px]">
                    <div className="grid grid-cols-[minmax(130px,1fr)_100px_100px_76px_minmax(170px,1.15fr)_60px] gap-3 border-b border-slate-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <span>Variant</span>
                      <span className="text-right">Price (Rs)</span>
                      <span className="text-right">Compare at</span>
                      <span className="text-right">Stock</span>
                      <span>SKU</span>
                      <span></span>
                    </div>
                    {orderedCombos().map(({ key, color, size }) => {
                      const row = optGrid[key] as VariantRow;
                      const expanded = expandedCombo === key;
                      return (
                        <div key={key} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/70">
                          <div className="grid grid-cols-[minmax(130px,1fr)_100px_100px_76px_minmax(170px,1.15fr)_60px] items-center gap-3 px-4 py-2.5">
                            <span className="truncate text-sm text-slate-800" title={[color, size].filter(Boolean).join(" · ")}>
                              {color && <span className="font-medium">{color}</span>}
                              {color && size && <span className="text-slate-300"> · </span>}
                              {size && <span className="text-slate-500">{size}</span>}
                            </span>
                            <input type="number" value={row.price} onChange={(e) => updateGridRow(key, "price", e.target.value)} className="h-9 w-full rounded-md border border-slate-200 px-2.5 text-right text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary" />
                            <input type="number" value={row.compareAtPrice} onChange={(e) => updateGridRow(key, "compareAtPrice", e.target.value)} className="h-9 w-full rounded-md border border-slate-200 px-2.5 text-right text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary" />
                            <input type="number" value={row.stockQuantity} onChange={(e) => updateGridRow(key, "stockQuantity", e.target.value)} className="h-9 w-full rounded-md border border-slate-200 px-2.5 text-right text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary" />
                            <input value={row.sku} onChange={(e) => updateGridRow(key, "sku", e.target.value)} className="h-9 w-full rounded-md border border-slate-200 px-2.5 text-[13px] text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary" />
                            <span className="flex items-center justify-end gap-0.5">
                              <button type="button" onClick={() => setExpandedCombo(expanded ? null : key)} className={`rounded px-1.5 py-1 text-xs font-medium transition-colors ${expanded ? "text-slate-900" : "text-slate-400 hover:text-slate-800"}`}>
                                {expanded ? "Less" : "More"}
                              </button>
                              <button type="button" onClick={() => removeCombo(key)} className="rounded px-1.5 py-1 text-slate-300 transition-colors hover:text-rose-600" aria-label={`Remove variant ${[color, size].filter(Boolean).join(" ")}`}>✕</button>
                            </span>
                          </div>
                          {expanded && (
                            <div className="grid gap-3 bg-slate-50/70 px-4 py-3 sm:grid-cols-4">
                              <FormField label="Cost Price" name={`opt-cost-${key}`} type="number" value={row.costPrice} onChange={(e) => updateGridRow(key, "costPrice", e.target.value)} placeholder="1500" />
                              <FormField label="Weight (g)" name={`opt-weight-${key}`} type="number" value={row.weight} onChange={(e) => updateGridRow(key, "weight", e.target.value)} placeholder="200" />
                              <FormField label="Barcode" name={`opt-barcode-${key}`} value={row.barcode} onChange={(e) => updateGridRow(key, "barcode", e.target.value)} placeholder="123456789" />
                              <FormField label="Low Stock Threshold" name={`opt-threshold-${key}`} type="number" value={row.lowStockThreshold} onChange={(e) => updateGridRow(key, "lowStockThreshold", e.target.value)} placeholder="5" />
                              <label className="flex items-center gap-2 text-sm text-slate-700">
                                <input type="checkbox" checked={row.allowBackorder} onChange={(e) => updateGridRow(key, "allowBackorder", e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                                Allow backorder
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                  <span>
                    {(() => {
                      const prices = new Set(orderedCombos().map(({ key }) => (optGrid[key] as VariantRow).price));
                      return prices.size === 1 && basePrice
                        ? `All ${orderedCombos().length} variants at Rs ${Number(basePrice).toLocaleString()}`
                        : `${orderedCombos().length} variants · prices vary by variant`;
                    })()}
                  </span>
                  <span>SKUs are generated for you — edit any row to change it.</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Settings */}
      {isEditing && (
        <div className="bg-white rounded-md border border-slate-200 shadow-xs p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Settings</h3>
            <p className="text-xs text-slate-500 mt-1">Control visibility and status.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Status</label>
              <select
                name="status"
                value={values.status}
                onChange={(e) => setField("status", e.target.value)}
                className={selectClass}
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Visibility</label>
              <select
                name="isActive"
                value={values.isActive ? "true" : "false"}
                onChange={(e) => setField("isActive", e.target.value === "true")}
                className={selectClass}
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          <div
            onClick={() => setField("isFeatured", !values.isFeatured)}
            className={`flex items-center gap-4 rounded-lg border-2 p-4 cursor-pointer transition-all ${
              values.isFeatured
                ? 'border-amber-400 bg-amber-50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              values.isFeatured ? 'bg-amber-400 text-white' : 'bg-slate-100 text-slate-400'
            }`}>
              <svg className="h-5 w-5" fill={values.isFeatured ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className={`text-sm font-semibold ${values.isFeatured ? 'text-amber-900' : 'text-slate-700'}`}>
                Best Seller
              </p>
              <p className="text-xs text-slate-500">
                Show this product in the Best Sellers section on the homepage
              </p>
            </div>
            <div className={`relative h-6 w-11 rounded-full transition-colors ${values.isFeatured ? 'bg-amber-400' : 'bg-slate-200'}`}>
              <div className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${values.isFeatured ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
          </div>
        </div>
      )}

      {!isEditing && (
        <div
          onClick={() => setField("isFeatured", !values.isFeatured)}
          className={`flex items-center gap-4 rounded-lg border-2 p-4 cursor-pointer transition-all ${
            values.isFeatured
              ? 'border-amber-400 bg-amber-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
            values.isFeatured ? 'bg-amber-400 text-white' : 'bg-slate-100 text-slate-400'
          }`}>
            <svg className="h-5 w-5" fill={values.isFeatured ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </div>
          <div className="flex-1">
            <p className={`text-sm font-semibold ${values.isFeatured ? 'text-amber-900' : 'text-slate-700'}`}>
              Best Seller
            </p>
            <p className="text-xs text-slate-500">
              Show this product in the Best Sellers section on the homepage
            </p>
          </div>
          <div className={`relative h-6 w-11 rounded-full transition-colors ${values.isFeatured ? 'bg-amber-400' : 'bg-slate-200'}`}>
            <div className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${values.isFeatured ? 'translate-x-5' : 'translate-x-0'}`} />
          </div>
        </div>
      )}

      {/* Bulk pricing — quantity price breaks */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-6 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Bulk Pricing (optional)</h3>
          <p className="text-xs text-slate-500 mt-1">
            Give a lower per-piece price when a customer buys more of this product in one order.
            Quantities are pooled across all sizes and colours — e.g. 6 pcs of size M + 4 pcs of
            size L counts as 10 pcs. Leave empty for no bulk pricing.
          </p>
        </div>

        {tiers.length === 0 ? (
          <p className="text-xs text-slate-400 border border-dashed border-slate-200 rounded-md px-4 py-3">
            No bulk tiers yet. Add one — for example: 10 pcs or more → Rs 1,000 per piece.
          </p>
        ) : (
          <div className="space-y-2">
            {tiers.map((tier, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Buy</span>
                <input
                  type="number"
                  min={2}
                  value={tier.minQty}
                  onChange={(e) =>
                    setTiers((prev) => prev.map((t, ti) => (ti === i ? { ...t, minQty: e.target.value } : t)))
                  }
                  placeholder="10"
                  className="w-24 rounded-md border border-slate-300 px-3 py-2 text-sm text-right focus:border-slate-500 focus:outline-none"
                />
                <span className="text-xs text-slate-500">or more pcs → price per piece (Rs)</span>
                <input
                  type="number"
                  min={1}
                  value={tier.price}
                  onChange={(e) =>
                    setTiers((prev) => prev.map((t, ti) => (ti === i ? { ...t, price: e.target.value } : t)))
                  }
                  placeholder="1000"
                  className="w-32 rounded-md border border-slate-300 px-3 py-2 text-sm text-right focus:border-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setTiers((prev) => prev.filter((_, ti) => ti !== i))}
                  className="text-xs font-medium text-red-500 hover:text-red-700 px-2"
                >
                  Remove
                </button>
                {maxSellingPrice !== null &&
                  tier.price !== "" &&
                  parseInt(tier.price, 10) >= maxSellingPrice && (
                    <p className="w-full text-[11px] leading-relaxed text-amber-600">
                      This tier will never apply — Rs {parseInt(tier.price, 10).toLocaleString()} is not
                      lower than your selling price (Rs {maxSellingPrice.toLocaleString()}). Customers
                      always pay the lower price, so set the tier below Rs{" "}
                      {maxSellingPrice.toLocaleString()} to make it work.
                    </p>
                  )}
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setTiers((prev) => [...prev, { minQty: "", price: "" }])}
          className="text-xs font-semibold text-slate-700 border border-slate-300 rounded-md px-3 py-2 hover:bg-slate-50"
        >
          + Add tier
        </button>
      </div>

      {/* Size guide — Know Your Size */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Size Guide — Know Your Size (optional)</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">
              Set the body measurements for each size and the product page's "Know your size" finder
              will recommend from <span className="font-medium text-slate-700">your chart</span> instead
              of the standard one — e.g. chest 40–42 and height 165–180 → size L. Leave empty to use
              the standard chart.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="text-xs font-semibold text-slate-700 border border-slate-300 rounded-md px-3 py-2 hover:bg-slate-50"
          >
            {sizeGuide.length > 0 ? "Edit size guide" : "Set size guide"}
          </button>
        </div>
        {sizeGuide.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {sizeGuide.map((r, i) => (
              <span key={i} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {r.size}
                {r.chestMin || r.chestMax ? ` · chest ${r.chestMin || "…"}–${r.chestMax || "…"}"` : ""}
                {r.heightMin || r.heightMax ? ` · ${r.heightMin || "…"}–${r.heightMax || "…"} cm` : ""}
                {r.weightMin || r.weightMax ? ` · ${r.weightMin || "…"}–${r.weightMax || "…"} kg` : ""}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 border border-dashed border-slate-200 rounded-md px-4 py-3">
            No custom size guide — shoppers currently get recommendations from the standard size chart.
          </p>
        )}
      </div>

      {/* Product Images */}
      <div className="bg-white rounded-md border border-slate-200 shadow-xs p-6 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Product Images</h3>
          <p className="text-xs text-slate-500 mt-1">Upload one or more product images.</p>
        </div>

        <FileUploadMultiple
          defaultImages={values.images}
          onSuccess={(newImages) =>
            setField("images", newImages.map((img, i) => ({
              ...img,
              isPrimary: i === 0,
            })))
          }
          folder="products"
          maxFiles={10}
          showPreview={false}
        />

        {values.images.length > 0 && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {values.images.map((img, index) => (
              <div
                key={`${img.key}-${index}`}
                className={`relative h-24 w-full overflow-hidden rounded-md border-2 ${img.isPrimary ? 'border-primary' : 'border-slate-200'}`}
              >
                <img
                  src={img.url}
                  alt={`Product image ${index + 1}`}
                  className="h-full w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() =>
                    setField(
                      "images",
                      values.images.map((item, i) => ({ ...item, isPrimary: i === index })),
                    )
                  }
                  className={`absolute left-1 top-1 rounded px-1.5 py-0.5 text-xs ${img.isPrimary ? 'bg-primary text-white' : 'bg-black/60 text-white hover:bg-black/80'}`}
                >
                  {img.isPrimary ? '★' : '☆'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setField(
                      "images",
                      values.images.filter((_, i) => i !== index),
                    )
                  }
                  className="absolute right-1 top-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white hover:bg-black/80"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Size guide</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-lg">
                  One row per size. A shopper is recommended the size whose ranges fit ALL their
                  measurements; a range left blank doesn't matter. Chest in{" "}
                  <span className="font-medium">inches</span>, height in{" "}
                  <span className="font-medium">cm</span>, weight in{" "}
                  <span className="font-medium">kg</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg leading-none px-2"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-2">
              {sizeGuide.length === 0 && (
                <p className="text-xs text-slate-400 border border-dashed border-slate-200 rounded-md px-4 py-3">
                  No rows yet. Add a row per size, or fill the standard chart and adjust it.
                </p>
              )}
              {sizeGuide.map((row, i) => {
                const set = (field: keyof GuideRowState) => (e: React.ChangeEvent<HTMLInputElement>) =>
                  setSizeGuide((prev) => prev.map((r, ri) => (ri === i ? { ...r, [field]: e.target.value } : r)));
                const numCls =
                  "w-16 rounded-md border border-slate-300 px-2 py-1.5 text-sm text-right focus:border-slate-500 focus:outline-none";
                return (
                  <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-slate-200 px-3 py-2.5">
                    <input
                      value={row.size}
                      onChange={set("size")}
                      placeholder="L"
                      className="w-16 rounded-md border border-slate-300 px-2 py-1.5 text-sm font-semibold uppercase focus:border-slate-500 focus:outline-none"
                    />
                    <label className="flex items-center gap-1 text-xs text-slate-500">
                      Chest
                      <input type="number" value={row.chestMin} onChange={set("chestMin")} placeholder="40" className={numCls} />
                      –
                      <input type="number" value={row.chestMax} onChange={set("chestMax")} placeholder="42" className={numCls} />
                      in
                    </label>
                    <label className="flex items-center gap-1 text-xs text-slate-500">
                      Height
                      <input type="number" value={row.heightMin} onChange={set("heightMin")} placeholder="165" className={numCls} />
                      –
                      <input type="number" value={row.heightMax} onChange={set("heightMax")} placeholder="180" className={numCls} />
                      cm
                    </label>
                    <label className="flex items-center gap-1 text-xs text-slate-500">
                      Weight
                      <input type="number" value={row.weightMin} onChange={set("weightMin")} placeholder="60" className={numCls} />
                      –
                      <input type="number" value={row.weightMax} onChange={set("weightMax")} placeholder="75" className={numCls} />
                      kg
                    </label>
                    <button
                      type="button"
                      onClick={() => setSizeGuide((prev) => prev.filter((_, ri) => ri !== i))}
                      className="text-xs font-medium text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSizeGuide((prev) => [...prev, emptyGuideRow()])}
                className="text-xs font-semibold text-slate-700 border border-slate-300 rounded-md px-3 py-2 hover:bg-slate-50"
              >
                + Add size row
              </button>
              <button
                type="button"
                onClick={fillStandardGuide}
                className="text-xs font-semibold text-slate-700 border border-slate-300 rounded-md px-3 py-2 hover:bg-slate-50"
              >
                Fill standard chart
              </button>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="ml-auto rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Done
              </button>
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              The guide is saved together with the product when you press{" "}
              {isEditing ? "Update Product" : "Create Product"} below.
            </p>
          </div>
        </div>
      )}

      <div className="flex gap-4">
        <PrimaryButton
          type="submit"
          text={isEditing ? "Update Product" : "Create Product"}
          disabled={isPending}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => window.history.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
