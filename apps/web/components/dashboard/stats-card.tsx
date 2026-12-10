import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  isLoading?: boolean;
  iconClassName?: string;
}

export function StatsCard({ label, value, icon: Icon, isLoading, iconClassName }: StatsCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-white/60 bg-white/70 p-6 shadow-[0_18px_45px_rgba(24,24,27,0.06)] backdrop-blur-xl animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="p-2 bg-slate-200 rounded-xl size-10" />
        </div>
        <div>
          <div className="h-4 bg-slate-200 rounded w-20 mb-2" />
          <div className="h-6 bg-slate-200 rounded w-24" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/60 bg-white/70 p-6 shadow-[0_18px_45px_rgba(24,24,27,0.06)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/85 hover:shadow-[0_26px_55px_rgba(24,24,27,0.10)]">
      <div className="flex items-center justify-between mb-4">
        <div className={cn("p-2 rounded-xl shadow-inner", iconClassName ?? "bg-zinc-900 text-white")}>
          <Icon className="size-6" />
        </div>
      </div>
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <h3 className="text-xl font-bold tracking-tight text-slate-900 mt-1">{value}</h3>
      </div>
    </div>
  );
}
