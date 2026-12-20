"use client";

import * as React from "react";
import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/stores/cart-store";

export function CartIcon({ onClick, className = "" }: { onClick?: () => void; className?: string }) {
  const itemCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));

  // The cart is persisted in localStorage and rehydrates after mount.
  // Until hydration finishes the store reads as empty, which made the
  // aria-label announce "0 items" while the badge already showed the
  // real count. Gate both on hydration so they always agree.
  const [hydrated, setHydrated] = React.useState(false);
  React.useEffect(() => {
    const persistApi = (useCartStore as any).persist;
    if (!persistApi) {
      setHydrated(true);
      return;
    }
    if (persistApi.hasHydrated()) {
      setHydrated(true);
      return;
    }
    return persistApi.onFinishHydration(() => setHydrated(true));
  }, []);

  return (
    <button
      onClick={onClick}
      className={`relative inline-flex h-10 w-9 items-center justify-center rounded-lg text-gray-600 transition-colors duration-200 hover:bg-gray-100 hover:text-gray-900 ${className}`}
      aria-label={hydrated ? `Shopping cart with ${itemCount} items` : "Shopping cart"}
    >
      <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
      {hydrated && itemCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primarymain text-[10px] font-bold text-white">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </button>
  );
}

export function dispatchOpenCart() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("open-cart"));
  }
}
