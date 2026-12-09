import type { CartItem } from "@/types/cart";

export interface PricedCartItem extends CartItem {
  /** Unit price after quantity tiers (never higher than priceAtAdd). */
  effectivePrice: number;
  /** True when a bulk tier lowered this line's price. */
  tierApplied: boolean;
}

/**
 * Applies quantity price breaks to a set of cart lines. Quantities are
 * pooled per product across the given lines (sizes/colours mixed), the
 * best qualifying tier wins, and a tier only ever lowers a line's price
 * — a cheaper flash-sale priceAtAdd is kept. Pooling happens within the
 * array passed in, so callers pass exactly the lines being totalled
 * (selected lines in the sidebar, all lines at checkout).
 */
export function priceCartItems(items: CartItem[]): PricedCartItem[] {
  const pooled = new Map<string, number>();
  for (const item of items) {
    pooled.set(item.productId, (pooled.get(item.productId) ?? 0) + item.quantity);
  }
  return items.map((item) => {
    const tiers = (item.quantityTiers ?? [])
      .filter((t) => t && t.minQty >= 2 && t.price > 0)
      .sort((a, b) => a.minQty - b.minQty);
    let effectivePrice = item.priceAtAdd;
    let tierApplied = false;
    if (tiers.length > 0) {
      const qty = pooled.get(item.productId) ?? item.quantity;
      for (const tier of tiers) {
        if (qty >= tier.minQty && tier.price < effectivePrice) {
          effectivePrice = tier.price;
          tierApplied = true;
        }
      }
    }
    return { ...item, effectivePrice, tierApplied };
  });
}

export function pricedSubtotal(items: CartItem[]): number {
  return priceCartItems(items).reduce((sum, i) => sum + i.effectivePrice * i.quantity, 0);
}
