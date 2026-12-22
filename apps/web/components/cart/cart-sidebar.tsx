"use client";

import * as React from "react";
import Link from "next/link";
import { X, Plus, Minus, ShoppingBag, Check } from "lucide-react";
import { useCartStore } from "@/stores/cart-store";
import { priceCartItems, type PricedCartItem } from "@/lib/cart-pricing";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { cn } from "@/lib/utils";

type Tier = { minQty: number; price: number };

/** Short-lived cache so reopening the cart does not refetch every product. */
const tierCache = new Map<string, { tiers: Tier[] | null; at: number }>();

const fmt = (n: number) => `NPR ${n.toLocaleString()}`;

function CartItemRow({
  item,
  selected,
  onToggle,
  onNavigate,
}: {
  item: PricedCartItem;
  selected: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const lineTotal = item.effectivePrice * item.quantity;
  const lineSavings =
    item.tierApplied && item.priceAtAdd > item.effectivePrice
      ? (item.priceAtAdd - item.effectivePrice) * item.quantity
      : 0;
  const productHref = item.productSlug ? `/products/${item.productSlug}` : "/products";

  return (
    <div className="flex items-start gap-4 py-6">
      {/* Checkbox */}
      <button
        onClick={onToggle}
        aria-label={selected ? "Deselect item" : "Select item"}
        className={cn(
          "mt-1 flex h-4 w-4 flex-shrink-0 items-center justify-center border transition-colors",
          selected
            ? "border-primarymain bg-primarymain text-white"
            : "border-gray-300 hover:border-gray-500"
        )}
      >
        {selected && <Check className="h-2.5 w-2.5" />}
      </button>

      {/* Image */}
      <Link
        href={productHref}
        onClick={onNavigate}
        aria-label={`View ${item.productName}`}
        className="h-24 w-24 flex-shrink-0 overflow-hidden border border-gray-100 bg-gray-50"
      >
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.productName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-300">
            IMG
          </div>
        )}
      </Link>

      {/* Info + quantity */}
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-gray-900">
          <Link href={productHref} onClick={onNavigate} className="hover:underline">
            {item.productName}
          </Link>
        </h3>
        {item.attributes && item.attributes.length > 0 ? (
          <p className="mt-1.5 whitespace-nowrap text-[11px] text-gray-500 sm:text-xs">
            {item.attributes.map((a) => `${a.attributeName}: ${a.attributeValue}`).join(" · ")}
          </p>
        ) : item.variantSku ? (
          <p className="mt-1.5 text-[11px] text-gray-500 sm:text-xs">{item.variantSku}</p>
        ) : null}

        {/* Per-piece price */}
        <p className="mt-2 text-xs text-gray-500">
          {item.quantity} ×{" "}
          <span className={cn("font-medium", item.tierApplied ? "text-emerald-600" : "text-gray-700")}>
            {fmt(item.effectivePrice)}
          </span>{" "}
          / pc
          {item.tierApplied && (
            <span className="ml-2 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
              Bulk price
            </span>
          )}
        </p>

        <div className="mt-3.5 flex items-center gap-3">
          <div className="inline-flex items-center border border-gray-300">
            <button
              onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label="Decrease quantity"
              className="flex h-9 w-9 items-center justify-center text-gray-500 transition-colors hover:bg-gray-50 disabled:opacity-30"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-9 text-center text-[13px] font-semibold text-gray-900">
              {item.quantity}
            </span>
            <button
              onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
              disabled={item.quantity >= item.stockQuantity}
              aria-label="Increase quantity"
              className="flex h-9 w-9 items-center justify-center text-gray-500 transition-colors hover:bg-gray-50 disabled:opacity-30"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
          <button
            onClick={() => removeItem(item.variantId)}
            className="text-[11px] font-medium text-gray-400 underline-offset-2 transition-colors hover:text-red-500 hover:underline"
          >
            Remove
          </button>
        </div>
      </div>

      {/* Line total */}
      <div className="flex flex-col items-end gap-1">
        <p className="whitespace-nowrap text-sm font-bold text-gray-900">{fmt(lineTotal)}</p>
        {lineSavings > 0 && (
          <p className="whitespace-nowrap text-[11px] font-medium text-emerald-600">
            Save {fmt(lineSavings)}
          </p>
        )}
      </div>
    </div>
  );
}

interface CartSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function CartSidebar({ open, onClose }: CartSidebarProps) {
  const items = useCartStore((s) => s.items);
  const selectedVariantIds = useCartStore((s) => s.selectedVariantIds);
  const toggleSelectedVariant = useCartStore((s) => s.toggleSelectedVariant);
  const selectAllVariants = useCartStore((s) => s.selectAllVariants);
  const deselectAllVariants = useCartStore((s) => s.deselectAllVariants);
  const clearCart = useCartStore((s) => s.clearCart);

  // Bulk tiers are refreshed live from the API when the cart opens, so a
  // cart saved before the tiers were set (or edited since) still prices
  // correctly — the add-to-cart snapshot alone goes stale.
  const [liveTiers, setLiveTiers] = React.useState<Record<string, Tier[] | null>>({});
  React.useEffect(() => {
    if (!open || items.length === 0) return;
    let cancelled = false;
    (async () => {
      const slugs = [...new Set(items.map((i) => i.productSlug).filter(Boolean))];
      const updates: Record<string, Tier[] | null> = {};
      await Promise.all(
        slugs.map(async (slug) => {
          const cached = tierCache.get(slug);
          if (cached && Date.now() - cached.at < 60_000) {
            updates[slug] = cached.tiers;
            return;
          }
          try {
            const res = await apiClient<any>(`${API_ROUTES.PRODUCT}/slug/${slug}`);
            const product = (res as any)?.data ?? res;
            const tiers = (product?.quantityTiers ?? null) as Tier[] | null;
            tierCache.set(slug, { tiers, at: Date.now() });
            updates[slug] = tiers;
          } catch {
            // Keep the add-to-cart snapshot when the fetch fails.
          }
        })
      );
      if (!cancelled && Object.keys(updates).length > 0) {
        setLiveTiers((prev) => ({ ...prev, ...updates }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, items]);

  const effectiveItems = items.map((i) =>
    liveTiers[i.productSlug] !== undefined
      ? { ...i, quantityTiers: liveTiers[i.productSlug] }
      : i
  );
  const selectedItems = effectiveItems.filter((i) => selectedVariantIds.includes(i.variantId));
  const pricedSelected = priceCartItems(selectedItems);
  const pricedByVariant = new Map(pricedSelected.map((i) => [i.variantId, i]));
  const total = pricedSelected.reduce((sum, i) => sum + i.effectivePrice * i.quantity, 0);
  const totalSavings = pricedSelected.reduce(
    (sum, i) =>
      sum + (i.tierApplied && i.priceAtAdd > i.effectivePrice ? (i.priceAtAdd - i.effectivePrice) * i.quantity : 0),
    0,
  );
  const totalQty = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const allSelected = items.length > 0 && selectedVariantIds.length === items.length;

  const handleSelectAll = () => {
    if (allSelected) {
      deselectAllVariants();
    } else {
      selectAllVariants();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-black/30 transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={onClose}
      />

      {/* Sidebar */}
      <div
        className={cn(
          "fixed top-0 right-0 z-[70] flex h-full w-full max-w-[480px] flex-col border-l border-gray-100 bg-white shadow-xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center bg-gray-900 text-white">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold text-gray-900">Your Cart</span>
            {items.length > 0 && (
              <span className="bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                {items.length} {items.length === 1 ? "item" : "items"}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close cart"
            className="p-1.5 text-gray-400 transition-colors hover:text-gray-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Select All */}
        {items.length > 0 && (
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-3">
            <button
              onClick={handleSelectAll}
              className="flex items-center gap-2 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
            >
              <span
                className={cn(
                  "flex h-4 w-4 items-center justify-center border transition-colors",
                  allSelected
                    ? "border-primarymain bg-primarymain text-white"
                    : "border-gray-300"
                )}
              >
                {allSelected && <Check className="h-2.5 w-2.5" />}
              </span>
              Select all ({items.length})
            </button>
            <button
              onClick={clearCart}
              className="text-xs font-medium text-gray-400 transition-colors hover:text-red-500"
            >
              Clear cart
            </button>
          </div>
        )}

        {/* Items */}
        <div className="flex flex-1 flex-col overflow-y-auto px-6">
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-50 text-gray-300">
                <ShoppingBag className="h-7 w-7" />
              </span>
              <p className="mt-4 text-sm font-medium text-gray-900">Your cart is empty</p>
              <p className="mt-1 text-xs text-gray-400">Add items to get started</p>
              <Link
                href="/products"
                onClick={onClose}
                className="mt-6 inline-flex items-center justify-center bg-primarymain px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-primarymain/90"
              >
                SHOP NOW
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {effectiveItems.map((item) => (
                <CartItemRow
                  key={item.variantId}
                  item={pricedByVariant.get(item.variantId) ?? { ...item, effectivePrice: item.priceAtAdd, tierApplied: false }}
                  selected={selectedVariantIds.includes(item.variantId)}
                  onToggle={() => toggleSelectedVariant(item.variantId)}
                  onNavigate={onClose}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-gray-100 px-6 py-5">
            {totalSavings > 0 && (
              <div className="flex justify-between text-sm">
                <span className="font-medium text-emerald-600">Bulk savings</span>
                <span className="font-semibold text-emerald-600">− {fmt(totalSavings)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="font-medium text-gray-500">Total</span>
              <span className="font-bold text-gray-900">{fmt(total)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-gray-400">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>
            {selectedVariantIds.length > 0 ? (
              <Link
                href="/checkout"
                onClick={onClose}
                className="flex w-full items-center justify-center bg-primarymain py-3.5 text-sm font-bold text-white transition-colors hover:bg-primarymain/90"
              >
                CHECKOUT ({totalQty})
              </Link>
            ) : (
              <button
                disabled
                className="flex w-full cursor-not-allowed items-center justify-center bg-gray-200 py-3.5 text-sm font-bold text-gray-400"
              >
                SELECT ITEMS TO CHECKOUT
              </button>
            )}
            <button
              onClick={onClose}
              className="w-full text-center text-xs font-medium text-gray-400 underline-offset-2 transition-colors hover:text-gray-900 hover:underline"
            >
              Continue shopping
            </button>
          </div>
        )}
      </div>
    </>
  );
}
