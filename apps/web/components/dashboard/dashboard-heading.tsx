"use client";

import Link from "next/link";
import { Plus, ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardHeadingProps {
  title: string;
  path?: string;
  description?: string;
  className?: string;
  buttonText?: string;
  action?: React.ReactNode;
}

const DashboardHeading = ({
  title,
  path,
  description,
  className,
  buttonText = "Add New",
  action,
}: DashboardHeadingProps) => {
  return (
    <div className={cn("flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-1 duration-500 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="space-y-1">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          <Link href="/dashboard" className="hover:text-primarymain transition-colors flex items-center gap-1">
            <Home className="size-3" />
            Dashboard
          </Link>
          {path && (
            <>
              <ChevronRight className="size-3" />
              <span className="text-slate-500">{path}</span>
            </>
          )}
        </div>

        {/* Title & Description */}
        <div className="space-y-0.5 mt-4">
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 capitalize">
            {title}
          </h2>
          {description && (
            <p className="text-xs font-medium text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Action Button */}
      {action ? (
        <div className="shrink-0">{action}</div>
      ) : path ? (
        <div className="shrink-0">
          <Link href={`/dashboard/${path}/new`}>
            <button
              name="add-new-btn"
              className="bg-primarymain flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-zinc-950/25 transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:bg-secondarymain hover:shadow-xl hover:shadow-zinc-950/25 active:translate-y-0"
            >
              <Plus className="size-4" />
              <span>{buttonText}</span>
            </button>
          </Link>
        </div>
      ) : null}
    </div>
  );
};

export default DashboardHeading;
