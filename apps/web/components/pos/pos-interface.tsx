"use client";

import { useState } from "react";
import { ProductSelector } from "./product-selector";
import { POSCart } from "./pos-cart";
import { POSCheckout } from "./pos-checkout";
import { useCartStore } from "@/stores/cart-store";
import { cn } from "@/lib/utils";

export function POSInterface() {
  const [checkoutMode, setCheckoutMode] = useState(false);
  // Small screens cannot fit the product grid and the 420px sale panel
  // side by side, so they switch with tabs; large screens keep both.
  const [mobileView, setMobileView] = useState<"products" | "cart">("products");
  const itemCount = useCartStore((s) =>
    s.items.reduce((sum, item) => sum + item.quantity, 0),
  );

  return (
    <div className="flex h-full flex-col lg:flex-row">
      <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-slate-200 bg-white p-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("products")}
          className={cn(
            "rounded-lg py-2.5 text-sm font-semibold transition-colors",
            mobileView === "products"
              ? "bg-primarymain text-white"
              : "bg-slate-100 text-slate-700",
          )}
        >
          Products
        </button>
        <button
          type="button"
          onClick={() => setMobileView("cart")}
          className={cn(
            "rounded-lg py-2.5 text-sm font-semibold transition-colors",
            mobileView === "cart"
              ? "bg-primarymain text-white"
              : "bg-slate-100 text-slate-700",
          )}
        >
          Current Sale{itemCount > 0 ? ` (${itemCount})` : ""}
        </button>
      </div>

      <div
        className={cn(
          "min-w-0 flex-1 overflow-y-auto bg-slate-50 p-3 sm:p-4",
          mobileView !== "products" && "hidden lg:block",
        )}
      >
        <ProductSelector />
      </div>

      <div
        className={cn(
          "flex min-h-0 w-full flex-1 flex-col bg-white lg:w-[420px] lg:flex-none lg:border-l lg:border-slate-200",
          mobileView !== "cart" && "hidden lg:flex",
        )}
      >
        {checkoutMode ? (
          <POSCheckout onBack={() => setCheckoutMode(false)} />
        ) : (
          <POSCart onCheckout={() => setCheckoutMode(true)} />
        )}
      </div>
    </div>
  );
}
