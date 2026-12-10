"use client";

import { Bell, Menu, Monitor } from "lucide-react";
import Link from "next/link";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";
import { User } from "@/types/user";
import Image from "next/image";
import { usePOSModeStore } from "@/stores/pos-mode-store";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onToggleSidebar: () => void;
}



export function Header({ onToggleSidebar }: HeaderProps) {
  const { getAll } = useCrud<User>({
    endpoint: `${API_ROUTES.AUTH}/profile`,
    queryKey: "admin-profile",
    isAuthenticated: true,
  });

  const { data: profile } = getAll();
  const profileData = profile as User | undefined;

  const isPOSMode = usePOSModeStore((s) => s.isPOSMode);
  const togglePOSMode = usePOSModeStore((s) => s.togglePOSMode);

  const getInitials = (name?: string) => {
    if (!name) return "AU";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const displayName = profileData?.name || "Admin User";
  const displayRole = profileData?.role?.replace("_", " ") || "Super Admin";
  const initials = getInitials(profileData?.name);

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-white/60 bg-white/70 px-6 shadow-[0_10px_36px_rgba(24,24,27,0.06)] backdrop-blur-xl">
      <button
        onClick={onToggleSidebar}
        className="p-2 -ml-2 text-slate-500 hover:text-slate-900 hover:bg-white/80 rounded-xl shadow-sm shadow-transparent transition-all duration-300 hover:shadow-zinc-950/10 active:scale-95"
        title="Toggle Sidebar"
      >
        <Menu className="size-6" />
      </button>

      <div className="flex items-center gap-4">
        <button
          onClick={togglePOSMode}
          className={cn(
            "relative p-2 rounded-full transition-all duration-300 active:scale-95",
            isPOSMode
              ? "bg-emerald-100/80 text-emerald-700 shadow-inner hover:bg-emerald-200/80"
              : "text-slate-500 hover:bg-white/80 hover:shadow-md hover:shadow-zinc-950/10"
          )}
          aria-label="Toggle POS Mode"
          title={isPOSMode ? "Exit POS Mode" : "Enter POS Mode"}
        >
          <Monitor className="size-5" />
          {isPOSMode && (
            <span className="absolute -top-1 -right-1 size-3 bg-green-500 rounded-full border-2 border-white" />
          )}
        </button>

        <button
          className="relative p-2 text-slate-500 hover:bg-white/80 hover:shadow-md hover:shadow-zinc-950/10 rounded-full transition-all duration-300 active:scale-95"
          aria-label="Notifications"
        >
          <Bell className="size-5" />
          <span className="absolute top-2 right-2 size-2 bg-red-500 rounded-full border-2 border-white" />
        </button>

        <div className="h-8 w-px bg-slate-200 mx-1" />

        <Link
          href="/dashboard/profile"
          className="flex items-center gap-3 rounded-full border border-white/60 bg-white/50 p-1 pl-3 shadow-sm shadow-zinc-950/5 backdrop-blur transition-all duration-300 hover:bg-white/85 hover:shadow-md hover:shadow-zinc-950/10 group"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-900 leading-none">
              {displayName}
            </p>
            <p className="text-xs text-slate-500 mt-1 capitalize">{displayRole}</p>
          </div>
          {profileData?.image ? (
            <Image
              src={profileData.image}
              alt={displayName}
              height={500}
              width={500}
              className="size-9 rounded-full object-cover border border-slate-300"
            />
          ) : (
            <div className="size-9 bg-zinc-900 rounded-full flex items-center justify-center text-white font-bold border border-zinc-900">
              {initials}
            </div>
          )}
        </Link>
      </div>
    </header>
  );
}
