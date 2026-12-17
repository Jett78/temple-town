"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, Heart, Search, User, Package, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { CartIcon } from "@/components/cart/cart-icon";
import type { CompanyProfile } from "@/types/company-profile";
import type { NavbarUser } from "./types";

interface HeaderBarProps {
  company: CompanyProfile | null;
  /** Hide-on-scroll state, owned by the navbar orchestrator. */
  visible: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  wishlistCount: number;
  onOpenMenu: () => void;
  onToggleSearch: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  user: NavbarUser | null;
  onLogin: () => void;
  onLogout: () => void;
}

/**
 * The top bar itself — Dior-style: hamburger on the left, centred logo,
 * search / profile / wishlist / cart on the right. Transparent over the
 * homepage hero (white icons there), frosted white once scrolled or on
 * other pages. The profile icon opens the account menu (profile, orders,
 * sign out) that used to live in the hamburger panel.
 */
export function HeaderBar({
  company,
  visible,
  menuOpen,
  searchOpen,
  wishlistCount,
  onOpenMenu,
  onToggleSearch,
  onOpenWishlist,
  onOpenCart,
  user,
  onLogin,
  onLogout,
}: HeaderBarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const profileRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    setProfileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileOpen]);

  // Transparent only over the homepage hero at the very top.
  const overHero = pathname === "/" && !scrolled;
  const iconClass = overHero
    ? "text-white hover:text-white/80"
    : "text-gray-800 hover:text-black";
  return (
    <div
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-transform duration-300 ease-in-out",
        visible ? "translate-y-0" : "-translate-y-full",
      )}
    >
      <header
        className={cn(
          "transition-colors duration-300",
          overHero
            ? "border-b border-transparent bg-transparent"
            : "border-b border-gray-200 bg-white/90 backdrop-blur-md",
        )}
      >
        <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8 lg:px-12">
          {/* Left: hamburger */}
          <div className="justify-self-start">
            <button
              className={cn("inline-flex h-10 w-10 items-center justify-center transition-colors", iconClass)}
              onClick={onOpenMenu}
              aria-label="Open the menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-6 w-6" strokeWidth={1.5} />
            </button>
          </div>

          {/* Centre: logo (image or name, both from the company profile) */}
          <Link
            href="/"
            className="flex items-center justify-center justify-self-center"
            aria-label={company?.companyName || "Home"}
          >
            {company?.logoKey ? (
              <Image
                src={company.logoKey}
                alt={company.companyName || "Logo"}
                width={140}
                height={44}
                className="h-10 w-auto object-contain"
              />
            ) : (
              <span
                className={cn(
                  "font-serif text-[34px] leading-none md:text-[42px]",
                  overHero ? "text-white" : "text-gray-900",
                )}
              >
                {company?.companyName || "Store"}
              </span>
            )}
          </Link>

          {/* Right: search, profile, wishlist, cart */}
          <div className="flex items-center gap-0 justify-self-end">
            <button
              onClick={onToggleSearch}
              className={cn("inline-flex h-10 w-9 items-center justify-center transition-colors", iconClass)}
              aria-label="Search"
              aria-expanded={searchOpen}
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </button>

            <div className="relative" ref={profileRef}>
              <button
                onClick={() => (user ? setProfileOpen((v) => !v) : onLogin())}
                className={cn("inline-flex h-10 w-9 items-center justify-center transition-colors", iconClass)}
                aria-label={user ? "Account menu" : "Sign in"}
                aria-expanded={user ? profileOpen : undefined}
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </button>
              {user && profileOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                  <div className="border-b border-gray-100 px-4 py-3">
                    <p className="truncate text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="truncate text-xs text-gray-400">{user.email}</p>
                  </div>
                  <Link
                    href="/profile/user"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-800 transition-colors hover:bg-gray-50 hover:text-black"
                  >
                    <User className="h-4 w-4" strokeWidth={1.5} />
                    My Profile
                  </Link>
                  <Link
                    href="/profile/user/orders"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-800 transition-colors hover:bg-gray-50 hover:text-black"
                  >
                    <Package className="h-4 w-4" strokeWidth={1.5} />
                    My Orders
                  </Link>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-3 border-t border-gray-100 px-4 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.5} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={onOpenWishlist}
              className={cn("relative inline-flex h-10 w-9 items-center justify-center transition-colors", iconClass)}
              aria-label={`Wishlist with ${wishlistCount} items`}
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.5} />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-black text-[9px] font-bold text-white">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </button>

            <CartIcon onClick={onOpenCart} className={overHero ? "text-white hover:bg-white/10 hover:text-white" : ""} />
          </div>
        </div>
      </header>
    </div>
  );
}
