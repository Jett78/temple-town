"use client";

import Link from "next/link";
import {
  FileText,
  MessageSquare,
  HelpCircle,
  Globe,
  Users,
  Settings,
  Plus,
  Package,
  Tags,
} from "lucide-react";

const actions = [
  {
    label: "New Blog Post",
    href: "/dashboard/blogs/new",
    icon: FileText,
    color: "text-zinc-700 bg-zinc-100",
  },
  {
    label: "Add Testimonial",
    href: "/dashboard/testimonials/new",
    icon: MessageSquare,
    color: "text-zinc-700 bg-zinc-100",
  },
  {
    label: "Add FAQ",
    href: "/dashboard/faqs/new",
    icon: HelpCircle,
    color: "text-zinc-700 bg-zinc-100",
  },
  {
    label: "New Product",
    href: "/dashboard/products/new",
    icon: Package,
    color: "text-zinc-700 bg-zinc-100",
  },
  {
    label: "New Category",
    href: "/dashboard/categories/new",
    icon: Tags,
    color: "text-zinc-700 bg-zinc-100",
  },
  {
    label: "SEO Settings",
    href: "/dashboard/seo",
    icon: Globe,
    color: "text-zinc-700 bg-zinc-100",
  },
  {
    label: "Manage Users",
    href: "/dashboard/users",
    icon: Users,
    color: "text-zinc-700 bg-zinc-100",
  },
  {
    label: "Company Profile",
    href: "/dashboard/company-profile",
    icon: Settings,
    color: "text-zinc-700 bg-zinc-100",
  },
];

export function QuickActions() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-900">Quick Actions</h3>
        <Plus className="h-4 w-4 text-slate-400" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="flex items-center gap-3 rounded-lg border border-slate-100 p-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:border-slate-200"
          >
            <div className={`rounded-md p-2 ${action.color}`}>
              <action.icon className="h-4 w-4" />
            </div>
            <span>{action.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
