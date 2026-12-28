"use client";

import * as React from "react";
import type { Product, ProductVariant } from "@/types/product";
import type { ActiveFlashSaleProduct } from "@/types/flash-sale";
import { Plus, Minus, X, Ruler } from "lucide-react";
import { useRouter } from "next/navigation";
import { API_ROUTES } from "@/config/api-routes";
import { flyToCart } from "@/components/cart/cart-icon";
import { useCartStore } from "@/stores/cart-store";
import { showSuccess, showError } from "@/lib/toast-helper";
import CountdownTimer from "@/components/countdown-timer";
import { SizeFinderModal } from "@/components/size-finder-modal";
import { normalizeAttributeName, getAttributeDisplayName, cn } from "@/lib/utils";
import type { SizeGuideRow } from "@/lib/size-guide";

interface ProductInfoProps {
  product: Product;
  selectedVariant: ProductVariant | null;
  onSelectVariant: (variant: ProductVariant) => void;
  flashSale?: ActiveFlashSaleProduct | null;
  onAddToCart?: () => void;
  /** Show a sticky bottom add-to-cart bar on small screens once the
      main button has scrolled out of view (product page only). */
  showStickyBar?: boolean;
  /** Store-wide size guide from the company profile (Step 65). */
  sizeGuide?: SizeGuideRow[] | null;
  /** Uploaded size-chart image URL; falls back to the built-in chart. */
  sizeGuideImageUrl?: string | null;
  /** Draft 1 product page: title/description live in the left column,
      size chart + notify-me are frosted pop-ups, Buy It Now shown. */
  pageLayout?: boolean;
}

/** Atelio-style price: "NPR 1,550.00" (same format as the product card). */
function formatDetailPrice(price: number): string {
  return `NPR ${price.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function ProductInfo({ product, selectedVariant, onSelectVariant, flashSale, onAddToCart, showStickyBar, sizeGuide, sizeGuideImageUrl, pageLayout }: ProductInfoProps) {
  const router = useRouter();
  const [chartPopupOpen, setChartPopupOpen] = React.useState(false);
  const [notifyOpen, setNotifyOpen] = React.useState(false);
  const [notifyEmail, setNotifyEmail] = React.useState("");
  const [notifyPhone, setNotifyPhone] = React.useState("");
  const [notifySubmitting, setNotifySubmitting] = React.useState(false);
  const hasVariants = product.variants && product.variants.length > 0;
  const [quantity, setQuantity] = React.useState(1);
  const [sizeFinderOpen, setSizeFinderOpen] = React.useState(false);
  const [descOpen, setDescOpen] = React.useState(false);
  const [chartOpen, setChartOpen] = React.useState(false);
  const atcButtonRef = React.useRef<HTMLButtonElement>(null);
  const [atcInView, setAtcInView] = React.useState(true);

  React.useEffect(() => {
    if (!showStickyBar || !atcButtonRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setAtcInView(entry?.isIntersecting ?? true),
      { threshold: 0 }
    );
    observer.observe(atcButtonRef.current);
    return () => observer.disconnect();
  }, [showStickyBar]);
  const cartItems = useCartStore((s) => s.items);

  const currentPrice = selectedVariant?.price ?? product.price ?? 0;
  const currentComparePrice = selectedVariant?.compareAtPrice ?? product.compareAtPrice;
  const currentStock = selectedVariant?.stockQuantity ?? product.stockQuantity ?? 0;
  const currentVariantId = selectedVariant?.id || product.variants?.[0]?.id;
  const alreadyInCart = cartItems.find((i) => i.variantId === currentVariantId)?.quantity ?? 0;
  const remainingStock = Math.max(0, currentStock - alreadyInCart);
  const isInStock = currentStock > 0;
  const canAdd = isInStock && remainingStock > 0;

  const hasFlashSale = flashSale != null && flashSale.variantId === currentVariantId;
  const displayPrice = hasFlashSale ? flashSale.salePrice : currentPrice;
  const displayOriginalPrice = hasFlashSale ? flashSale.originalPrice : currentComparePrice;
  const flashSaleDiscount = hasFlashSale && flashSale.originalPrice > flashSale.salePrice
    ? Math.round(((flashSale.originalPrice - flashSale.salePrice) / flashSale.originalPrice) * 100)
    : null;

  const attributeGroups: Record<string, { displayName: string; values: Set<string> }> = hasVariants
    ? product.variants!.reduce((acc, variant) => {
        variant.attributes?.forEach((attr) => {
          const normalizedName = normalizeAttributeName(attr.attributeName);
          if (!acc[normalizedName]) {
            acc[normalizedName] = { displayName: getAttributeDisplayName(attr.attributeName), values: new Set() };
          }
          acc[normalizedName]!.values.add(attr.attributeValue);
        });
        return acc;
      }, {} as Record<string, { displayName: string; values: Set<string> }>)
    : {};

  // Each attribute axis (Color, Size, ...) is an INDEPENDENT selection.
  // The variant is resolved from the combination of all axes — previously
  // a click selected the first variant carrying that one value, which
  // silently reset every other axis to its default.
  const attrsOf = (variant: ProductVariant | null): Record<string, string> => {
    const map: Record<string, string> = {};
    variant?.attributes?.forEach((a) => {
      map[normalizeAttributeName(a.attributeName)] = a.attributeValue;
    });
    return map;
  };
  const attrsKey = (map: Record<string, string>) =>
    Object.keys(map).sort().map((k) => `${k}=${map[k]}`).join("|");

  const [selectedAttrs, setSelectedAttrs] = React.useState<Record<string, string>>(() =>
    attrsOf(selectedVariant)
  );

  // Keep the axes in sync when the parent swaps the variant from outside
  // (e.g. the quick-view modal moving to another product).
  React.useEffect(() => {
    const next = attrsOf(selectedVariant);
    if (attrsKey(next) !== attrsKey(selectedAttrs)) {
      setSelectedAttrs(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVariant?.id]);

  const sizeGroupKey = Object.keys(attributeGroups).find((k) => k.toLowerCase() === "size");
  const sizeGroup = sizeGroupKey ? attributeGroups[sizeGroupKey] : undefined;

  const handleSelectValue = (attrName: string, value: string) => {
    if (!hasVariants) return;
    const variants = product.variants!;
    const next = { ...selectedAttrs, [attrName]: value };
    const matches = (v: ProductVariant, map: Record<string, string>) => {
      const vMap = attrsOf(v);
      return Object.entries(map).every(([k, val]) => vMap[k] === val);
    };
    // Exact combination first; if that combination does not exist, fall
    // back to the first variant carrying the clicked value and adopt its
    // other axes, so the shopper always lands on a real variant.
    const exact = variants.find((v) => matches(v, next));
    const fallback = exact ?? variants.find((v) => attrsOf(v)[attrName] === value);
    if (!fallback) return;
    setSelectedAttrs(attrsOf(fallback));
    onSelectVariant(fallback);
  };

  React.useEffect(() => {
    setQuantity((q) => Math.min(Math.max(1, q), remainingStock || 1));
  }, [remainingStock]);

  const handleAddToCart = (e?: React.MouseEvent<HTMLElement>) => {
    if (!canAdd) return;
    if (!currentVariantId) {
      showError("This product is not available for purchase");
      return;
    }

    const primaryImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];
    const addQuantity = Math.min(quantity, remainingStock);

    useCartStore.getState().addItem({
      variantId: currentVariantId,
      priceAtAdd: displayPrice,
      productName: product.name,
      productSlug: product.slug,
      variantSku: selectedVariant?.sku ?? null,
      stockQuantity: currentStock,
      allowBackorder: selectedVariant?.allowBackorder ?? product.allowBackorder ?? false,
      imageUrl: primaryImage?.url,
      productId: product.id,
      quantityTiers: product.quantityTiers ?? null,
      categoryId: product.categoryId,
      brandId: product.brandId,
      attributes: selectedVariant?.attributes?.map((a) => ({ attributeName: a.attributeName, attributeValue: a.attributeValue })),
    }, addQuantity);

    flyToCart(e?.currentTarget ?? null);
    showSuccess("Added to cart");
    onAddToCart?.();
  };

  return (
    <div>
      {/* Title */}
      {!pageLayout && (
      <h1 className="text-xl font-medium uppercase leading-snug tracking-[0.12em] text-gray-900 md:text-[22px]">
        {product.name}
      </h1>
      )}

      {/* Flash sale note */}
      {hasFlashSale && (
        <div className="mt-5 flex items-center gap-3">
          <span className="bg-black px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-white">
            Flash Sale{flashSaleDiscount ? ` · ${flashSaleDiscount}% off` : ""}
          </span>
          <CountdownTimer endsAt={flashSale.flashSaleEndsAt} className="text-xs text-gray-500" />
        </div>
      )}

      {/* Price */}
      <div className={pageLayout ? "flex items-baseline gap-3" : "mt-6 flex items-baseline gap-3"}>
        <span className={pageLayout ? "text-sm text-gray-900" : "text-base text-gray-900"}>{formatDetailPrice(displayPrice)}</span>
        {displayOriginalPrice != null && displayOriginalPrice > displayPrice && (
          <span className="text-sm text-gray-400 line-through">
            {formatDetailPrice(displayOriginalPrice)}
          </span>
        )}
      </div>

      {/* Quantity price breaks — only tiers that actually beat the
          currently selected variant's price are shown */}
      {product.quantityTiers && product.quantityTiers.some((t) => t.price < displayPrice) && (
        <div className="mt-6 border border-gray-200">
          <p className="border-b border-gray-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-900">
            Buy more, pay less
          </p>
          <ul>
            {[...product.quantityTiers]
              .filter((t) => t.price < displayPrice)
              .sort((a, b) => a.minQty - b.minQty)
              .map((tier) => (
                <li
                  key={tier.minQty}
                  className="flex items-center justify-between px-4 py-2 text-sm text-gray-600 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-gray-100"
                >
                  <span>
                    Buy {tier.minQty}+ pcs
                  </span>
                  <span className="font-medium text-gray-900">
                    {formatDetailPrice(tier.price)} / pc
                  </span>
                </li>
              ))}
          </ul>
          <p className="px-4 py-2.5 text-[11px] leading-relaxed text-gray-400">
            Sizes and colours can be mixed — the total quantity of this product in your cart counts. The lower price applies automatically in the cart.
          </p>
        </div>
      )}

      {/* Variant selectors */}
      {hasVariants && Object.keys(attributeGroups).length > 0 && (
        <div className={pageLayout ? "mt-10 space-y-6" : "mt-9 space-y-7"}>
          {Object.entries(attributeGroups).map(([attrName, group]) => {
            const selectedValue = selectedAttrs[attrName];
            return (
              <div key={attrName}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-xs uppercase tracking-[0.15em] text-gray-900">
                    {group.displayName}:{" "}
                    <span className="text-gray-500">{selectedValue ?? ""}</span>
                  </h3>
                  {attrName === sizeGroupKey && pageLayout && (
                    <button
                      type="button"
                      onClick={() => setChartPopupOpen(true)}
                      className="shrink-0 text-xs text-gray-500 underline underline-offset-4 transition-colors hover:text-gray-900"
                    >
                      Size chart
                    </button>
                  )}
                  {attrName === sizeGroupKey && !pageLayout && (
                    <button
                      type="button"
                      onClick={() => setSizeFinderOpen(true)}
                      className="shrink-0 text-xs text-gray-500 underline underline-offset-4 transition-colors hover:text-gray-900"
                    >
                      Know your size
                    </button>
                  )}
                </div>
                <div
                  className={
                    pageLayout
                      ? "mt-3 grid grid-cols-4 gap-2"
                      : attrName === sizeGroupKey
                        ? "mt-3.5 grid max-w-[240px] grid-cols-2 gap-2"
                        : "mt-3.5 flex flex-wrap gap-2"
                  }
                >
                  {Array.from(group.values).map((value) => {
                    const isSelected = selectedValue === value;
                    const isAvailable = product.variants!.some((v) => {
                      const vMap = attrsOf(v);
                      return vMap[attrName] === value && (v.stockQuantity > 0 || v.allowBackorder);
                    });

                    return (
                      <button
                        key={value}
                        onClick={() => handleSelectValue(attrName, value)}
                        disabled={!pageLayout && !isAvailable}
                        className={cn(
                          pageLayout
                            ? "h-10 w-full rounded-md px-2 text-[13px] uppercase tracking-wide transition-colors"
                            : attrName === sizeGroupKey
                              ? "h-11 w-full border px-3 text-sm uppercase tracking-wide transition-colors"
                              : "h-11 min-w-[52px] border px-3 text-sm uppercase tracking-wide transition-colors",
                          pageLayout
                            ? isSelected
                              ? "border border-black bg-white text-gray-900"
                              : isAvailable
                                ? "border border-transparent bg-gray-100 text-gray-900 hover:border-black"
                                : "cursor-not-allowed border border-transparent bg-gray-100 text-gray-300 line-through"
                            : isSelected
                              ? "border-black bg-black text-white"
                              : isAvailable
                                ? "border-black bg-white text-gray-900 hover:bg-black hover:text-white"
                                : "cursor-not-allowed border-gray-200 bg-white text-gray-300"
                        )}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pageLayout && sizeGroupKey && (
        <button
          type="button"
          onClick={() => setSizeFinderOpen(true)}
          className="mt-3 flex h-10 w-full items-center justify-center gap-2 bg-gray-100 text-[13px] text-gray-900 transition-colors hover:bg-gray-200"
        >
          Find your perfect size
          <Ruler size={14} strokeWidth={1.5} />
        </button>
      )}

      {/* Quantity */}
      {canAdd && (
        <div className="mt-9 flex items-center gap-4">
          <div className="flex items-center border border-black">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              aria-label="Decrease quantity"
              className="flex h-11 w-11 items-center justify-center text-gray-600 transition-colors hover:text-black"
            >
              <Minus size={14} />
            </button>
            <span className="w-8 text-center text-sm font-medium">{quantity}</span>
            <button
              onClick={() => setQuantity(Math.min(remainingStock, quantity + 1))}
              disabled={quantity >= remainingStock}
              aria-label="Increase quantity"
              className="flex h-11 w-11 items-center justify-center text-gray-600 transition-colors hover:text-black disabled:opacity-30"
            >
              <Plus size={14} />
            </button>
          </div>
          <span className="text-xs text-gray-400">
            {alreadyInCart > 0
              ? `${remainingStock} available (${alreadyInCart} in cart)`
              : `${currentStock} available`}
          </span>
        </div>
      )}

      {/* Add to Cart (no Buy Now, per Jeet) */}
      <button
        ref={atcButtonRef}
        onClick={handleAddToCart}
        disabled={!canAdd}
        className={cn(
          pageLayout ? "mt-6 h-11 w-full text-[13px] font-semibold uppercase tracking-[0.2em] transition-colors" : "mt-9 h-[52px] w-full text-[13px] font-medium uppercase tracking-[0.2em] transition-colors",
          canAdd
            ? "bg-black text-white hover:bg-gray-900"
            : "cursor-not-allowed bg-gray-100 text-gray-400"
        )}
      >
        {canAdd ? "Add to Cart" : "Out of Stock"}
      </button>
      {pageLayout && canAdd && (
        <button
          onClick={(e) => { handleAddToCart(e); router.push("/checkout"); }}
          className="mt-3 h-11 w-full border border-black text-[13px] font-semibold uppercase tracking-[0.2em] text-black transition-colors hover:bg-black hover:text-white"
        >
          Buy It Now
        </button>
      )}
      {pageLayout && !canAdd && (
        <button
          onClick={() => setNotifyOpen(true)}
          className="mt-3 h-11 w-full border border-black text-[13px] font-semibold uppercase tracking-[0.2em] text-black transition-colors hover:bg-black hover:text-white"
        >
          Notify Me When Available
        </button>
      )}
      {!canAdd && isInStock && alreadyInCart > 0 && (
        <p className="mt-3 text-xs text-gray-400">
          All available stock is already in your cart.
        </p>
      )}

      {/* Description accordion */}
      {!pageLayout && product.description && (
        <div className="mt-10 border-y border-gray-200">
          <button
            onClick={() => setDescOpen((o) => !o)}
            aria-expanded={descOpen}
            className="flex w-full items-center justify-between py-6 text-left"
          >
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-gray-900">
              Description
            </span>
            <Plus
              size={16}
              className={cn("text-gray-500 transition-transform duration-300", descOpen && "rotate-45")}
            />
          </button>
          {descOpen && (
            <div
              className="prose prose-sm max-w-none pb-7 text-sm leading-relaxed text-gray-600"
              dangerouslySetInnerHTML={{ __html: product.description }}
            />
          )}
        </div>
      )}

      {/* Size Chart accordion — below Description (Step 67). Shows the
          chart image uploaded in Dashboard -> Products -> Size Guide,
          or the built-in chart when none is uploaded. */}
      {!pageLayout && sizeGroupKey && sizeGroup && (
        <div
          className={cn(
            "border-b border-gray-200",
            product.description ? "" : "mt-10 border-t"
          )}
        >
          <button
            onClick={() => setChartOpen((o) => !o)}
            aria-expanded={chartOpen}
            className="flex w-full items-center justify-between py-6 text-left"
          >
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-gray-900">
              Size Chart
            </span>
            <Plus
              size={16}
              className={cn("text-gray-500 transition-transform duration-300", chartOpen && "rotate-45")}
            />
          </button>
          {chartOpen && (
            <div className="pb-7">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sizeGuideImageUrl || "/images/size-chart-guide.png"}
                alt="Size chart"
                className="w-full border border-gray-100"
              />
            </div>
          )}
        </div>
      )}

      {/* Sticky add-to-cart bar — small screens, once the main button
          has scrolled out of view */}
      {showStickyBar && !atcInView && (
        <div className="animate-in fade-in fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur duration-200 lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-medium uppercase tracking-[0.12em] text-gray-900">
              {product.name}
            </p>
            <p className="mt-0.5 text-[13px] text-gray-900">
              {formatDetailPrice(displayPrice)}
              {displayOriginalPrice != null && displayOriginalPrice > displayPrice && (
                <span className="ml-2 text-xs text-gray-400 line-through">
                  {formatDetailPrice(displayOriginalPrice)}
                </span>
              )}
            </p>
          </div>
          <button
            onClick={handleAddToCart}
            disabled={!canAdd}
            className={cn(
              "h-11 shrink-0 px-5 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors",
              canAdd
                ? "bg-black text-white hover:bg-gray-900"
                : "cursor-not-allowed bg-gray-100 text-gray-400"
            )}
          >
            {canAdd ? "Add to Cart" : "Out of Stock"}
          </button>
        </div>
      )}

      {chartPopupOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/30 p-4 backdrop-blur-md" onClick={() => setChartPopupOpen(false)}>
          <div className="max-h-[92vh] w-[min(94vw,880px)] overflow-y-auto rounded-3xl border border-white/60 bg-white/75 shadow-2xl backdrop-blur-2xl p-6 md:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-end">
              <button onClick={() => setChartPopupOpen(false)} aria-label="Close size chart" className="text-gray-800 hover:text-black"><X className="h-5 w-5" strokeWidth={1.5} /></button>
            </div>
            {(() => {
              const rows = (sizeGuide ?? []).filter((r) => r && r.size);
              const chart = rows.length > 0 ? rows : [
                { size: "XS", chestMin: 32, chestMax: 35 }, { size: "S", chestMin: 35, chestMax: 38 },
                { size: "M", chestMin: 38, chestMax: 40 }, { size: "L", chestMin: 40, chestMax: 42 },
                { size: "XL", chestMin: 42, chestMax: 44 }, { size: "2XL", chestMin: 44, chestMax: 46 },
              ];
              const range = (min?: number, max?: number) =>
                min !== undefined && max !== undefined ? `${min}–${max}` : min !== undefined ? `${min}+` : max !== undefined ? `up to ${max}` : "—";
              const lines: { label: string; get: (r: any) => string }[] = [
                { label: "Chest (in)", get: (r) => range(r.chestMin, r.chestMax) },
                ...(chart.some((r: any) => r.heightMin !== undefined || r.heightMax !== undefined)
                  ? [{ label: "Height (cm)", get: (r: any) => range(r.heightMin, r.heightMax) }] : []),
                ...(chart.some((r: any) => r.weightMin !== undefined || r.weightMax !== undefined)
                  ? [{ label: "Weight (kg)", get: (r: any) => range(r.weightMin, r.weightMax) }] : []),
                ...(chart.some((r: any) => r.shoulder !== undefined)
                  ? [{ label: "Shoulder (in)", get: (r: any) => (r.shoulder !== undefined ? String(r.shoulder) : "—") }] : []),
                ...(chart.some((r: any) => r.length !== undefined)
                  ? [{ label: "Length (in)", get: (r: any) => (r.length !== undefined ? String(r.length) : "—") }] : []),
                ...(chart.some((r: any) => r.sleeve !== undefined)
                  ? [{ label: "Sleeve (in)", get: (r: any) => (r.sleeve !== undefined ? String(r.sleeve) : "—") }] : []),
              ];
              return (
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-sm text-gray-900">
                    <thead>
                      <tr className="border-b border-gray-300">
                        <th className="py-3 pr-4 text-left text-xs font-bold uppercase tracking-wider">Size</th>
                        {chart.map((r) => (
                          <th key={r.size} className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider">{r.size}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line) => (
                        <tr key={line.label} className="border-b border-gray-200">
                          <td className="py-3 pr-4 font-semibold">{line.label}</td>
                          {chart.map((r) => (
                            <td key={r.size} className="px-3 py-3 text-center">{line.get(r)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-4 text-center text-[11px] text-gray-400">All measurements in inches unless noted. Garment laid flat.</p>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {notifyOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/30 p-4 backdrop-blur-md" onClick={() => setNotifyOpen(false)}>
          <div className="w-[min(94vw,480px)] rounded-3xl border border-white/60 bg-white/75 shadow-2xl backdrop-blur-2xl p-6 md:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold uppercase tracking-[0.2em] text-gray-900">Notify me when available</span>
              <button onClick={() => setNotifyOpen(false)} aria-label="Close notify me" className="text-gray-800 hover:text-black"><X className="h-5 w-5" strokeWidth={1.5} /></button>
            </div>
            <p className="mt-2 text-[13px] text-gray-700">Enter your email or your phone / WhatsApp number. Either one is enough.</p>
            <label className="mt-6 block text-[11px] font-bold uppercase tracking-[0.15em] text-gray-900">Email</label>
            <input type="email" value={notifyEmail} onChange={(e) => setNotifyEmail(e.target.value)} placeholder="name@email.com" className="mt-2 h-11 w-full rounded-lg border border-gray-300 bg-white/70 px-3 text-sm text-gray-900 outline-none focus:border-black" />
            <label className="mt-5 block text-[11px] font-bold uppercase tracking-[0.15em] text-gray-900">Phone / WhatsApp</label>
            <input type="tel" value={notifyPhone} onChange={(e) => setNotifyPhone(e.target.value)} placeholder="98XXXXXXXX" className="mt-2 h-11 w-full rounded-lg border border-gray-300 bg-white/70 px-3 text-sm text-gray-900 outline-none focus:border-black" />
            <button
              onClick={async () => {
                const email = notifyEmail.trim();
                const phone = notifyPhone.trim();
                if (!email && !phone) { showError("Enter your email or phone number"); return; }
                if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError("Enter a valid email"); return; }
                setNotifySubmitting(true);
                try {
                  const res = await fetch(API_ROUTES.STOCK_NOTIFICATIONS, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id, variantId: currentVariantId, sizeLabel: sizeGroupKey ? selectedAttrs[sizeGroupKey] : undefined, email: email || undefined, phone: phone || undefined }) });
                  if (!res.ok) throw new Error("save failed");
                  showSuccess("We will notify you when it is back");
                  setNotifyOpen(false);
                } catch { showError("Could not save. Try again."); }
                finally { setNotifySubmitting(false); }
              }}
              disabled={notifySubmitting}
              className="mt-6 flex h-11 w-full items-center justify-center gap-2 bg-black text-[13px] font-bold uppercase tracking-[0.2em] text-white hover:bg-gray-900 disabled:opacity-70"
            >
              {notifySubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Submitting…
                </>
              ) : (
                "Confirm"
              )}
            </button>
          </div>
        </div>
      )}

      {sizeFinderOpen && sizeGroupKey && sizeGroup && (
        <SizeFinderModal
          sizes={Array.from(sizeGroup.values)}
          sizeGuide={sizeGuide ?? null}
          onClose={() => setSizeFinderOpen(false)}
          onSelect={(label) => {
            handleSelectValue(sizeGroupKey, label);
            setSizeFinderOpen(false);
            showSuccess(`Size ${label} selected`);
          }}
        />
      )}
    </div>
  );
}
