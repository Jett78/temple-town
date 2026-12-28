"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import PrimaryButton from "@/components/ui/primary-button";
import FileUpload from "@/components/ui/file-upload";
import { useCrud } from "@/hooks/useCRUD";
import { useForm } from "@/hooks/useForm";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useDebounce } from "@/hooks/useDebounce";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { revalidateCollections } from "@/actions/revalidate-action";
import SubmittingLoader from "@/components/dashboard/submitting-loader";
import { showError } from "@/lib/toast-helper";
import { formatPrice, generateSlug, getImageUrl } from "@/lib/utils";
import { X, Plus, Search, Layers } from "lucide-react";
import type { Collection } from "@/types/collection";
import type { Product } from "@/types/product";

const inputClass = "flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50";

interface SelectedProduct {
  productId: string;
  name: string;
  image?: string | null;
  price?: number;
}

export default function CollectionForm({ collection }: { collection?: Collection }) {
  const router = useRouter();
  const isEditing = !!collection;

  const { create, put, getAll } = useCrud<Record<string, any>>({
    endpoint: API_ROUTES.COLLECTION,
    queryKey: "collections",
    isAuthenticated: true,
  });

  const { values, errors, handleChange, setField } = useForm({
    name: collection?.name || "",
    slug: collection?.slug || "",
    isActive: collection?.isActive ?? true,
    sortOrder: collection?.sortOrder ?? 0,
    imageKey: collection?.imageKey || "",
  });

  const [selected, setSelected] = React.useState<SelectedProduct[]>(
    collection?.products?.map((p) => ({
      productId: p.productId,
      name: p.name,
      image: p.imageUrl || p.imageKey,
    })) || []
  );

  const [productSearch, setProductSearch] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<Product[]>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [latestProducts, setLatestProducts] = React.useState<Product[]>([]);
  const debouncedSearch = useDebounce(productSearch, 300);

  const isPending = isEditing ? put.isPending : create.isPending;
  const { data: existingItems } = getAll(undefined, { enabled: !isEditing });
  const nextSortOrder = Array.isArray(existingItems)
    ? Math.max(0, ...existingItems.map((item: any) => Number(item?.sortOrder) || 0)) + 1
    : "";

  const { onSuccess, onError } = useFormSubmit({
    entityName: "Collection",
    redirectPath: "/dashboard/collections",
    entityId: collection?.id,
    revalidateAction: async () => {
      await revalidateCollections();
    },
  });

  const handleSearchProducts = React.useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }
    setIsSearching(true);
    setHasSearched(true);
    try {
      const response = await apiClient<any>(
        `${API_ROUTES.PRODUCT}?take=10&skip=0&search=${encodeURIComponent(query)}`
      );
      setSearchResults(response?.data || []);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  React.useEffect(() => {
    handleSearchProducts(debouncedSearch);
  }, [debouncedSearch, handleSearchProducts]);

  React.useEffect(() => {
    const fetchLatestProducts = async () => {
      try {
        const response = await apiClient<any>(
          `${API_ROUTES.PRODUCT}?take=10&skip=0`
        );
        setLatestProducts(response?.data || []);
      } catch (err) {
        console.error("Error fetching latest products:", err);
        setLatestProducts([]);
      }
    };
    fetchLatestProducts();
  }, []);

  const addProduct = (product: Product) => {
    if (selected.some((p) => p.productId === product.id)) {
      showError(`"${product.name}" is already in this collection`);
      return;
    }
    const image = product.images?.find((img) => img.isPrimary) || product.images?.[0];
    setSelected((prev) => [
      ...prev,
      {
        productId: product.id,
        name: product.name,
        image: image?.url || image?.imageKey,
        price: product.variants?.[0]?.price,
      },
    ]);
  };

  const removeProduct = (productId: string) => {
    setSelected((prev) => prev.filter((p) => p.productId !== productId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload: Record<string, any> = {
      name: values.name,
      slug: values.slug || generateSlug(values.name),
      isActive: values.isActive,
      imageKey: values.imageKey || null,
      productIds: selected.map((p) => p.productId),
    };

    // Sort order is assigned automatically on create; it is only sent when
    // editing, where changing it swaps with the collection at that position.
    if (isEditing) {
      payload.sortOrder = Number(values.sortOrder) || 0;
    }

    if (isEditing && collection) {
      put.mutate({ id: collection.id, data: payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  const renderProductRow = (product: Product) => {
    const productImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];
    const productImageSrc = productImage?.url || (productImage?.imageKey ? getImageUrl(productImage.imageKey) : "");
    return (
      <button
        key={product.id}
        type="button"
        onClick={() => addProduct(product)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
      >
        <div className="w-10 h-10 bg-slate-100 rounded overflow-hidden flex-shrink-0">
          {productImageSrc ? (
            <img src={productImageSrc} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-lg font-bold text-slate-300">
              {product.name.charAt(0)}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate">{product.name}</p>
          <p className="text-xs text-slate-500">
            {product.variants?.[0]?.price ? formatPrice(product.variants[0].price) : "No price"}
            {product.variants?.[0]?.sku && ` · SKU: ${product.variants[0].sku}`}
          </p>
        </div>
        <Plus className="h-4 w-4 text-slate-400 flex-shrink-0" />
      </button>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in duration-500">
      {isPending && (
        <SubmittingLoader status={isEditing ? "Updating collection" : "Creating collection"} />
      )}

      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 bg-amber-100 rounded-lg">
          <Layers className="h-5 w-5 text-amber-700" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditing ? "Edit Collection" : "New Collection"}
          </h1>
          <p className="text-sm text-slate-500">
            {isEditing ? "Update collection details" : "Group products into a collection, e.g. Winter Collection"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        {/* Main Form */}
        <div className="min-w-0 space-y-6">
          <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Basic Info</h2>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Name *</label>
              <input
                type="text"
                name="name"
                className={inputClass}
                value={values.name}
                onChange={(e) => {
                  handleChange(e);
                  if (!isEditing) {
                    setField("slug", generateSlug(e.target.value));
                  }
                }}
                placeholder="e.g., Winter Collection"
              />
              {errors.name && <p className="text-xs text-rose-600">{errors.name}</p>}
              {values.slug && (
                <p className="text-xs text-slate-400">
                  Page: /collections/{values.slug}
                </p>
              )}
            </div>
          </div>

          {/* Products */}
          <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Products ({selected.length})
            </h2>

            {/* Product Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              {isSearching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="h-4 w-4 border-2 border-slate-300 border-t-primarymain rounded-full animate-spin" />
                </div>
              )}
              <input
                type="text"
                className={`${inputClass} pl-10 ${isSearching ? "pr-10" : ""}`}
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name..."
              />
              {hasSearched && !isSearching && searchResults.length === 0 && productSearch.length >= 2 && (
                <div className="absolute z-10 top-full mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg px-4 py-6 text-center">
                  <p className="text-sm text-slate-500">No products found for &quot;{productSearch}&quot;</p>
                </div>
              )}
              {searchResults.filter((prod) => !selected.some((s) => s.productId === prod.id)).length > 0 && (
                <div className="absolute z-10 top-full mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {searchResults
                    .filter((prod) => !selected.some((s) => s.productId === prod.id))
                    .map((product) => renderProductRow(product))}
                </div>
              )}
            </div>

            {/* Selected Products */}
            {selected.length > 0 ? (
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 overflow-hidden">
                {selected.map((item) => (
                  <div key={item.productId} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                    <div className="w-10 h-10 bg-slate-100 rounded overflow-hidden flex-shrink-0">
                      {item.image ? (
                        <img src={getImageUrl(item.image)} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-lg font-bold text-slate-300">
                          {item.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                      {item.price ? (
                        <p className="text-xs text-slate-500">{formatPrice(item.price)}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeProduct(item.productId)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400 border border-dashed border-slate-200 rounded-lg">
                <Layers className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No products added yet. Search above or select from latest products below.</p>
              </div>
            )}

            {/* Latest Products — always visible so products can be added one
                after another; ones already in the collection drop off the list. */}
            {latestProducts.filter((prod) => !selected.some((s) => s.productId === prod.id)).length > 0 && (
              <div>
                <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-3">Latest Products</h3>
                <div className="grid grid-cols-1 gap-2">
                  {latestProducts
                    .filter((prod) => !selected.some((s) => s.productId === prod.id))
                    .map((product) => (
                      <div key={product.id} className="border border-slate-200 rounded-lg overflow-hidden">
                        {renderProductRow(product)}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-6">
          <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Settings</h2>

            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Active</label>
              <button
                type="button"
                onClick={() => setField("isActive", !values.isActive)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  values.isActive ? "bg-emerald-600" : "bg-slate-200"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    values.isActive ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Sort Order</label>
              <input
                type="number"
                name="sortOrder"
                className={inputClass}
                value={isEditing ? values.sortOrder : nextSortOrder}
                onChange={handleChange}
                min={0}
                disabled={!isEditing}
              />
              <p className="text-xs text-slate-400">Lower numbers show first. Changing this swaps places with the collection currently at that position.</p>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Banner Image</h2>
            <FileUpload
              defaultImage={values.imageKey}
              onSuccess={({ url }) => setField("imageKey", url)}
              returnType="url"
              folder="collections"
            />
            <p className="text-xs text-slate-400">Shown on the homepage tile and at the top of the collection page. Leave empty to use the first product&apos;s photo.</p>
          </div>

          <div className="flex flex-col gap-3">
            <PrimaryButton
              type="submit"
              text={isEditing ? "Update Collection" : "Create Collection"}
              disabled={isPending}
              className="flex-1"
            />
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </aside>
      </div>
    </form>
  );
}
