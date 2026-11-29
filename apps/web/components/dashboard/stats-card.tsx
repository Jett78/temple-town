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
      <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-xs animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="p-2 bg-slate-200 rounded-lg size-10" />
        </div>
        <div>
          <div className="h-4 bg-slate-200 rounded w-20 mb-2" />
          <div className="h-6 bg-slate-200 rounded w-24" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className={cn("p-2 rounded-lg", iconClassName ?? "bg-zinc-900 text-white")}>
          <Icon className="size-6" />
        </div>
      </div>
      <div>
        <p className="text-sm text-slate-500 font-medium">{label}</p>
        <h3 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">{value}</h3>
      </div>
    </div>
  );
}
