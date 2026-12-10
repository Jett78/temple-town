"use client";

import {
  DollarSign,
  ShoppingCart,
  Package,
  Users,
  AlertCircle,
  TrendingUp,
  Monitor,
  Store,
} from "lucide-react";
import { StatsCard } from "@/components/dashboard/stats-card";
import { AnalyticsChart } from "@/components/dashboard/analytics-chart";
import { TopProducts } from "@/components/dashboard/top-products";
import { RecentOrders } from "@/components/dashboard/recent-orders";
import { SalesChannelChart } from "@/components/dashboard/sales-channel-chart";
import { PaymentMethodsChart } from "@/components/dashboard/payment-methods-chart";
import { CategoryPerformanceChart } from "@/components/dashboard/category-performance-chart";
import { PageViewsChart } from "@/components/dashboard/page-views-chart";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";

interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  activeProducts: number;
  totalCustomers: number;
  lowStockProducts: number;
  recentOrders: number;
  todayOrders: number;
  todayRevenue: number;
  webRevenue: number;
  posRevenue: number;
  webOrders: number;
  posOrders: number;
  averageOrderValue: number;
}

export default function DashboardPage() {
  const { getAll } = useCrud<DashboardStats>({
    endpoint: API_ROUTES.DASHBOARD_STATS,
    queryKey: "dashboard-stats",
    isAuthenticated: true,
  });

  const { data, isLoading } = getAll();
  const stats = data as DashboardStats | undefined;

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-6 py-6 shadow-2xl shadow-zinc-950/25 ring-1 ring-white/10 sm:px-8">
        <div className="pointer-events-none absolute -top-24 right-16 size-64 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-72 size-56 rounded-full bg-amber-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-48 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">Dashboard Overview</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Welcome back! Here&apos;s what&apos;s happening with your store today.
            </p>
          </div>
          <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-zinc-300">
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Total Revenue"
          value={`Rs. ${(stats?.totalRevenue ?? 0).toLocaleString()}`}
          icon={DollarSign}
          iconClassName="bg-emerald-500/10 text-emerald-600"
          isLoading={isLoading}
        />
        <StatsCard
          label="Total Orders"
          value={stats?.totalOrders ?? 0}
          icon={ShoppingCart}
          iconClassName="bg-indigo-500/10 text-indigo-600"
          isLoading={isLoading}
        />
        <StatsCard
          label="Average Order Value"
          value={`Rs. ${(stats?.averageOrderValue ?? 0).toLocaleString()}`}
          icon={TrendingUp}
          iconClassName="bg-violet-500/10 text-violet-600"
          isLoading={isLoading}
        />
        <StatsCard
          label="Total Customers"
          value={stats?.totalCustomers ?? 0}
          icon={Users}
          iconClassName="bg-sky-500/10 text-sky-600"
          isLoading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Active Products"
          value={stats?.activeProducts ?? 0}
          icon={Package}
          iconClassName="bg-amber-500/10 text-amber-600"
          isLoading={isLoading}
        />
        <StatsCard
          label="Pending Orders"
          value={stats?.pendingOrders ?? 0}
          icon={AlertCircle}
          iconClassName="bg-orange-500/10 text-orange-600"
          isLoading={isLoading}
        />
        <StatsCard
          label="Low Stock Alert"
          value={stats?.lowStockProducts ?? 0}
          icon={AlertCircle}
          iconClassName="bg-rose-500/10 text-rose-600"
          isLoading={isLoading}
        />
        <StatsCard
          label="Recent Orders (7d)"
          value={stats?.recentOrders ?? 0}
          icon={TrendingUp}
          isLoading={isLoading}
          iconClassName="bg-teal-500/10 text-teal-600"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-xs transition-all duration-300 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-4">
            <span className="p-2 bg-zinc-900 rounded-lg"><TrendingUp className="size-4 text-white" /></span>
            <h3 className="font-bold text-sm text-slate-900">Today&apos;s Summary</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Orders Today</span>
              <span className="text-lg font-bold text-slate-900">
                {stats?.todayOrders ?? 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Revenue Today</span>
              <span className="text-lg font-bold text-emerald-600">
                Rs. {(stats?.todayRevenue ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-xs transition-all duration-300 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-4">
            <span className="p-2 bg-blue-500/10 rounded-lg"><Monitor className="size-4 text-blue-600" /></span>
            <h3 className="font-bold text-sm text-slate-900">Website Sales</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Orders</span>
              <span className="text-lg font-bold text-slate-900">
                {stats?.webOrders ?? 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Revenue</span>
              <span className="text-lg font-bold text-blue-600">
                Rs. {(stats?.webRevenue ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-xs transition-all duration-300 hover:-translate-y-0.5">
          <div className="flex items-center gap-2 mb-4">
            <span className="p-2 bg-purple-500/10 rounded-lg"><Store className="size-4 text-purple-600" /></span>
            <h3 className="font-bold text-sm text-slate-900">POS/Offline Sales</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Orders</span>
              <span className="text-lg font-bold text-slate-900">
                {stats?.posOrders ?? 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Revenue</span>
              <span className="text-lg font-bold text-purple-600">
                Rs. {(stats?.posRevenue ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <AnalyticsChart />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PageViewsChart />
        <SalesChannelChart />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PaymentMethodsChart />
        <TopProducts />
      </div>

      <div className="grid grid-cols-1 gap-8">
        <CategoryPerformanceChart />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <RecentOrders />
      </div>
    </div>
  );
}