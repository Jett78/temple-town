"use client";

import Link from "next/link";
import NextImage from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useMemo, useCallback } from "react";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Star,
  Building2,
  LogOut,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Search,
  FileCode,
  Users,
  HelpCircle,
  CreditCard,
  Globe,
  UsersRound,
  ArrowRightLeft,
  Shield,
  Menu,
  Package,
  Tags,
  Tag,
  Boxes,
  Mail,
  Truck,
  MapPin,
  Plug,
  Image,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/auth-client";
import { showSuccess } from "@/lib/toast-helper";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { LucideIcon } from "lucide-react";
import type { CompanyProfile } from "@/types/company-profile";

interface NavItem {
  name: string;
  href?: string;
  icon: LucideIcon;
  permission?: string;
  permissions?: string[];
  children?: {
    name: string;
    href: string;
    icon: LucideIcon;
    permission?: string;
  }[];
}

const navigation: NavItem[] = [
  {
    name: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard.view_stats",
  },
  // { name: "Domains", href: "/dashboard/domains", icon: Globe, permission: "domain.read" },
  {
    name: "Users",
    href: "/dashboard/users",
    icon: Users,
    permission: "user.read",
  },
  {
    name: "Content",
    icon: FileText,
    permissions: [
      "blog.read",
      "testimonial.read",
      "team.read",
      "faq.read",
      "brand.read",
      "banner.read",
    ],
    children: [
      {
        name: "Blogs",
        href: "/dashboard/blogs",
        icon: FileText,
        permission: "blog.read",
      },
      {
        name: "Testimonials",
        href: "/dashboard/testimonials",
        icon: Star,
        permission: "testimonial.read",
      },
      {
        name: "Team",
        href: "/dashboard/team",
        icon: UsersRound,
        permission: "team.read",
      },
      {
        name: "FAQs",
        href: "/dashboard/faqs",
        icon: HelpCircle,
        permission: "faq.read",
      },
      {
        name: "Brands",
        href: "/dashboard/brands",
        icon: Star,
        permission: "brand.read",
      },
      {
        name: "Banners",
        href: "/dashboard/banners",
        icon: Image,
        permission: "banner.read",
      },
    ],
  },

  {
    name: "Ecommerce",
    icon: Package,
    permissions: [
      "category.read",
      "product.read",
      "review.moderate",
      "order.read",
      "discount.read",
      "flash_sale.read",
      "collection.read",
    ],
    children: [
      {
        name: "Categories",
        href: "/dashboard/categories",
        icon: Tags,
        permission: "category.read",
      },
      {
        name: "Subcategories",
        href: "/dashboard/subcategories",
        icon: Tags,
        permission: "category.read",
      },
      {
        name: "Products",
        href: "/dashboard/products",
        icon: Package,
        permission: "product.read",
      },
      {
        name: "Flash Sales",
        href: "/dashboard/flash-sales",
        icon: Zap,
        permission: "flash_sale.read",
      },
      {
        name: "Collections",
        href: "/dashboard/collections",
        icon: Boxes,
        permission: "collection.read",
      },
      {
        name: "Newsletter",
        href: "/dashboard/newsletter",
        icon: Mail,
        permission: "newsletter.read",
      },
      {
        name: "Stock Notifications",
        href: "/dashboard/stock-notifications",
        icon: Mail,
        permission: "newsletter.read",
      },
      {
        name: "Reviews",
        href: "/dashboard/reviews",
        icon: Star,
        permission: "review.moderate",
      },
      {
        name: "Orders",
        href: "/dashboard/orders",
        icon: CreditCard,
        permission: "order.read",
      },
      {
        name: "Coupons",
        href: "/dashboard/coupons",
        icon: Tag,
        permission: "discount.read",
      },
    ],
  },

  { name: "Plugins", href: "/dashboard/plugins", icon: Plug },
  {
    name: "SEO",
    icon: Search,
    permissions: ["seo.read", "page_seo.read", "redirect.read"],
    children: [
      {
        name: "SEO & Analytics",
        href: "/dashboard/seo",
        icon: Search,
        permission: "seo.read",
      },
      {
        name: "Page SEO",
        href: "/dashboard/page-seo",
        icon: FileCode,
        permission: "page_seo.read",
      },
      {
        name: "Redirects",
        href: "/dashboard/redirects",
        icon: ArrowRightLeft,
        permission: "redirect.read",
      },
    ],
  },
  {
    name: "Media",
    href: "/dashboard/media",
    icon: Image,
    permission: "__super_admin_only__",
  },

  {
    name: "Settings",
    icon: Building2,
    permissions: ["company_profile.read", "district_mapping.read"],
    children: [
      {
        name: "Navigation",
        href: "/dashboard/navigation",
        icon: Menu,
        permission: "navigation.read",
      },
      {
        name: "Company Profile",
        href: "/dashboard/company-profile",
        icon: Building2,
        permission: "company_profile.read",
      },

      {
        name: "Role Permissions",
        href: "/dashboard/role-permissions",
        icon: Shield,
      },

      {
        name: "Delivery Charge",
        href: "/dashboard/district-mappings",
        icon: MapPin,
        permission: "district_mapping.read",
      },
    ],
  },
  {
    name: "Inquiries",
    href: "/dashboard/inquiries",
    icon: MessageSquare,
    permission: "inquiry.read",
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [brandMarkError, setBrandMarkError] = useState(false);

  const { getAll: getProfile } = useCrud<{ role: string }>({
    endpoint: API_ROUTES.AUTH_PROFILE,
    queryKey: "profile",
    isAuthenticated: true,
  });

  const { getAll: getPermissions } = useCrud<string[]>({
    endpoint: `${API_ROUTES.PERMISSION}/me`,
    queryKey: "user-permissions",
    isAuthenticated: true,
  });

  const { getAll: getCompanyProfile } = useCrud<CompanyProfile>({
    endpoint: API_ROUTES.COMPANY_PROFILE,
    queryKey: "company-profile",
    isAuthenticated: true,
  });

  const { data: profile, isLoading: profileLoading } = getProfile();
  const { data: company } = getCompanyProfile();

  const companyName = company?.companyName?.trim() || "Temple Town";
  const brandMark = company?.faviconKey || company?.logoKey;
  const brandInitials = companyName
    .split(/\s+/)
    .map((word: string) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const { data: permissions, isLoading: permissionsLoading } = getPermissions();

  const role = profile?.role ?? "";
  const permissionsLoadingState = profileLoading || permissionsLoading;

  const hasPermission = useCallback(
    (permission: string): boolean => {
      if (role === "super_admin") return true;
      if (permissions && permissions.includes("__all__")) return true;
      if (permissions && permissions.includes(permission)) return true;
      return false;
    },
    [permissions, role],
  );

  const hasAnyPermission = useCallback(
    (permissionList: string[]): boolean => {
      if (role === "super_admin") return true;
      if (permissions && permissions.includes("__all__")) return true;
      return permissionList.some((p) => permissions?.includes(p));
    },
    [permissions, role],
  );

  const filteredNavigation = useMemo(() => {
    if (permissionsLoadingState) return navigation;
    if (role === "super_admin") return navigation;

    return navigation
      .map((item) => {
        if (item.name === "Role Permissions" || item.name === "Plugins") {
          return role === "super_admin" ? item : null;
        }

        if (item.children) {
          const filteredChildren = item.children.filter((child) =>
            child.permission ? hasPermission(child.permission) : true,
          );

          if (filteredChildren.length === 0) return null;

          return { ...item, children: filteredChildren };
        }

        if (item.permission && !hasPermission(item.permission)) return null;

        return item;
      })
      .filter(Boolean) as NavItem[];
  }, [role, permissionsLoadingState, hasPermission, hasAnyPermission]);

  const isPathActive = (path?: string) => {
    if (!path) return false;
    if (path === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(path);
  };

  const isAnyChildActive = (children?: { href: string }[]) => {
    if (!children) return false;
    return children.some((child) => isPathActive(child.href));
  };

  const handleLogout = async () => {
    await signOut();

    const cookies = document.cookie.split(";");
    for (const cookie of cookies) {
      const eqPos = cookie.indexOf("=");
      const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${window.location.hostname}`;
    }

    showSuccess("Logged out successfully");
    router.push("/admin");
  };

  return (
    <div className="group/sidebar relative flex h-full flex-col overflow-hidden bg-zinc-950/95 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-zinc-300 backdrop-blur-xl">
      {/* Glass sheen + soft colour glows, echoing the overview hero */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/25" />
      <div className="pointer-events-none absolute -top-24 -right-20 size-56 rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-16 size-56 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative p-4 overflow-hidden border-b border-white/10">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 whitespace-nowrap rounded-2xl border border-white/10 bg-white/5 px-3 py-3 backdrop-blur transition-all duration-300 hover:bg-white/10"
        >
          <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white text-[13px] font-black tracking-tight text-zinc-950 shadow-lg shadow-black/30">
            {brandMark && !brandMarkError ? (
              <NextImage
                src={brandMark}
                alt={companyName}
                fill
                sizes="36px"
                className="object-contain p-1"
                onError={() => setBrandMarkError(true)}
              />
            ) : (
              brandInitials
            )}
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-bold text-white">
              {companyName}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Admin Dashboard
            </span>
          </span>
        </Link>
      </div>

      <nav className="relative flex-1 px-4 py-4 space-y-1 overflow-y-auto scrollbar-hide">
        {filteredNavigation.map((item) => {
          const hasChildren = !!item.children;
          const isActive = isPathActive(item.href);
          const isChildActive = isAnyChildActive(item.children);
          const isDropdownOpen = openDropdown === item.name;

          if (hasChildren) {
            return (
              <div key={item.name}>
                <button
                  onClick={() =>
                    setOpenDropdown(isDropdownOpen ? null : item.name)
                  }
                  className={cn(
                    "group flex w-full items-center gap-3 p-3 text-xs font-medium rounded-xl transition-all duration-300 hover:translate-x-0.5",
                    isChildActive
                      ? "bg-white text-zinc-950 shadow-lg shadow-black/40"
                      : "text-zinc-300 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <item.icon
                    className={cn(
                      "size-5 shrink-0",
                      isChildActive
                        ? "text-zinc-950"
                        : "text-zinc-500 group-hover:text-white",
                    )}
                  />
                  <span className="truncate opacity-100 transition-opacity duration-100">
                    {item.name}
                  </span>
                  <span className="ml-auto">
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 transition-transform duration-200",
                        isDropdownOpen && "rotate-180",
                      )}
                    />
                  </span>
                </button>

                <div
                  className={cn(
                    "grid transition-all duration-300 ease-in-out",
                    isDropdownOpen
                      ? "visible grid-rows-[1fr] opacity-100"
                      : "invisible grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="my-1 ml-4 space-y-1">
                    {item.children?.map((child) => {
                      const isChildItemActive = isPathActive(child.href);
                      return (
                        <Link
                          key={child.name}
                          href={child.href}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-xl transition-all duration-300 hover:translate-x-0.5",
                            isChildItemActive
                              ? "bg-white/15 text-white shadow-inner shadow-white/5"
                              : "text-zinc-400 hover:bg-white/10 hover:text-white",
                          )}
                        >
                          <child.icon className="size-4 shrink-0" />
                          <span className="truncate">{child.name}</span>
                        </Link>
                      );
                    })}
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <Link
              key={item.name}
              href={item.href!}
              className={cn(
                "flex items-center justify-between p-3 text-xs font-medium rounded-xl transition-all duration-300 hover:translate-x-0.5 group",
                isActive
                  ? "bg-white text-zinc-950 shadow-lg shadow-black/40"
                  : "text-zinc-300 hover:bg-white/10 hover:text-white",
              )}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <item.icon
                  className={cn(
                    "size-5 shrink-0",
                    isActive
                      ? "text-zinc-950"
                      : "text-zinc-500 group-hover:text-white",
                  )}
                />
                <span className="truncate opacity-100 transition-opacity duration-100">
                  {item.name}
                </span>
              </div>
              {isActive && <ChevronRight className="size-4 shrink-0" />}
            </Link>
          );
        })}
      </nav>

      <div className="relative p-4 border-t border-white/10 space-y-2">
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-2 w-full text-xs font-medium rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white transition-all duration-300 overflow-hidden"
        >
          <ExternalLink className="size-5 shrink-0" />
          <span className="truncate opacity-100  transition-opacity duration-100">
            View Site
          </span>
        </Link>
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <button className="flex items-center gap-3 px-3 py-2 w-full text-sm font-medium rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-300 overflow-hidden" />
            }
          >
            <LogOut className="size-5 shrink-0" />
            <span className="truncate opacity-100 transition-opacity duration-100">
              Logout
            </span>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Logout Confirmation</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to logout? You will need to log in again
                to access your account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-600"
              >
                Logout
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
