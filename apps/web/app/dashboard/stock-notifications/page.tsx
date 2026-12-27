"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import DashboardHeading from "@/components/dashboard/dashboard-heading";
import DataTable, { Column } from "@/components/dashboard/data-table";
import DashboardPagination from "@/components/dashboard/dashboard-pagination";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { showSuccess, showError } from "@/lib/toast-helper";
import { useDebounce } from "@/hooks/useDebounce";

const PAGE_SIZE = 20;

interface StockNotification {
  id: string;
  productName: string | null;
  sizeLabel: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  createdAt: string;
}

export default function StockNotificationsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading } = useQuery({
    queryKey: ["stock-notifications", page, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams({
        take: String(PAGE_SIZE),
        skip: String((page - 1) * PAGE_SIZE),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      const res = await apiClient<any>(`${API_ROUTES.STOCK_NOTIFICATIONS}?${params}`, { isAuthenticated: true });
      return (res as any)?.data ?? res;
    },
  });

  const items: StockNotification[] = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const act = async (fn: () => Promise<any>, msg: string) => {
    try {
      await fn();
      showSuccess(msg);
      queryClient.invalidateQueries({ queryKey: ["stock-notifications"] });
    } catch (e: any) {
      showError(e?.message || "Something went wrong");
    }
  };

  const columns: Column<StockNotification>[] = [
    { key: "productName", label: "Product", render: (row) => <span className="font-medium">{row.productName || "—"}</span> },
    { key: "sizeLabel", label: "Size", render: (row) => row.sizeLabel || "—" },
    { key: "email", label: "Email", render: (row) => row.email || "—" },
    { key: "phone", label: "Phone / WhatsApp", render: (row) => row.phone || "—" },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <span className={row.status === "pending" ? "rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700" : "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"}>
          {row.status}
        </span>
      ),
    },
    { key: "createdAt", label: "Date", render: (row) => new Date(row.createdAt).toLocaleDateString() },
    {
      key: "actions",
      label: "",
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.status === "pending" && (
            <button
              onClick={() => act(() => apiClient(`${API_ROUTES.STOCK_NOTIFICATIONS}/${row.id}/notified`, { method: "PATCH", isAuthenticated: true }), "Marked as notified")}
              className="text-xs font-medium text-slate-700 underline-offset-2 hover:underline"
            >
              Mark notified
            </button>
          )}
          <button
            onClick={() => act(() => apiClient(`${API_ROUTES.STOCK_NOTIFICATIONS}/${row.id}`, { method: "DELETE", isAuthenticated: true }), "Request deleted")}
            className="text-xs font-medium text-red-500 underline-offset-2 hover:underline"
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <DashboardHeading title="Stock Notifications" description="Customers waiting for out-of-stock items to come back." />
      <div className="relative mt-6 max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search product, email or phone…"
          className="pl-9"
        />
      </div>
      <div className="mt-4">
        <DataTable columns={columns} data={items} isLoading={isLoading} />
      </div>
      {totalPages > 1 && (
        <DashboardPagination page={page} totalPages={totalPages} setPage={setPage} />
      )}
    </div>
  );
}
