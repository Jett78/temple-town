"use client";

import * as React from "react";
import { BagIcon } from "@/components/sections/navbar/navbar-icons";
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
      id="tt-cart-icon"
      onClick={onClick}
      className={`relative inline-flex h-10 w-7 items-center sm:w-9 justify-center rounded-lg text-gray-600 transition-colors duration-200 hover:bg-gray-100 hover:text-gray-900 ${className}`}
      aria-label={hydrated ? `Shopping cart with ${itemCount} items` : "Shopping cart"}
    >
      <BagIcon />
      {hydrated && itemCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primarymain text-[10px] font-bold text-white">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </button>
  );
}

/** Draft 1 cart behaviour: a small black icon flies from the
 *  Add-to-cart button to the header cart icon; the cart does not open. */
export function flyToCart(fromEl: HTMLElement | null) {
  if (typeof window === "undefined" || !fromEl) return;
  const target = document.getElementById("tt-cart-icon");
  if (!target) return;
  const from = fromEl.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dot = document.createElement("div");
  dot.style.cssText = `position:fixed;z-index:100;left:${from.left + from.width / 2 - 14}px;top:${from.top + from.height / 2 - 14}px;width:28px;height:28px;border-radius:9999px;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;pointer-events:none;transition:all .7s cubic-bezier(.5,-0.1,.3,1)`;
  dot.innerHTML =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 7h15l-1.5 9h-12z"/><path d="M6 7L5 3H2"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg>';
  document.body.appendChild(dot);
  requestAnimationFrame(() => {
    dot.style.left = `${to.left + to.width / 2 - 10}px`;
    dot.style.top = `${to.top + to.height / 2 - 10}px`;
    dot.style.width = "20px";
    dot.style.height = "20px";
    dot.style.opacity = "0.4";
  });
  setTimeout(() => dot.remove(), 750);
}

export function dispatchOpenCart() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("open-cart"));
  }
}
