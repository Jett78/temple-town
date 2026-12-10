"use client";

import { useState } from "react";
import DashboardHeading from "@/components/dashboard/dashboard-heading";
import DataTable, { Column } from "@/components/dashboard/data-table";
import DashboardPagination from "@/components/dashboard/dashboard-pagination";
import Image from "next/image";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";
import { DataTableActions } from "@/components/dashboard/data-table-actions";
import { revalidateCollections } from "@/actions/revalidate-action";
import { useDebounce } from "@/hooks/useDebounce";
import type { Collection } from "@/types/collection";
import { useRouter } from "next/navigation";

const PAGE_SIZE = 10;

export default function AdminCollectionsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { getAllPaginated } = useCrud<Collection>({
    endpoint: API_ROUTES.COLLECTION,
    queryKey: "collections",
  });

  const { data, isLoading, isError, error } = getAllPaginated({
    take: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const collections = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const columns: Column<Collection>[] = [
    {
      key: "name",
      label: "Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.imageKey ? (
            <Image
              src={row.imageKey}
              alt={row.name}
              width={56}
              height={40}
              className="h-10 w-14 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-10 w-14 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-400">
              {row.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <span className="font-bold text-sm text-slate-900">{row.name}</span>
            <span className="block text-xs text-slate-400">/collections/{row.slug}</span>
          </div>
        </div>
      ),
    },
    {
      key: "products",
      label: "Products",
      render: (row) => (
        <span className="text-sm text-slate-600">{row.productsCount ?? 0}</span>
      ),
    },
    {
      key: "sortOrder",
      label: "Sort Order",
      render: (row) => (
        <span className="text-sm text-slate-600">{row.sortOrder}</span>
      ),
    },
    {
      key: "isActive",
      label: "Status",
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-widest ${
            row.isActive
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {row.isActive ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      className: "text-right",
      render: (row) => (
        <DataTableActions
          editHref={`/dashboard/collections/${row.id}/edit`}
          deleteId={row.id}
          deleteEndpoint={API_ROUTES.COLLECTION}
          deleteQueryKey="collections"
          deleteEntityName="collection"
          onDeleteSuccess={revalidateCollections}
        />
      ),
    },
  ];

  if (isError) {
    return (
      <div className="p-8 text-center text-rose-600 font-bold">
        Error: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <DashboardHeading
        title="Collections"
        description="Group products into collections like Winter Collection or Summer Collection."
        path="collections"
      />
      <div className="relative w-full shrink-0">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
        <Input
          placeholder="Search by name..."
          className="pl-10 h-11 bg-white border-slate-200 rounded-md focus:ring-primary/20 focus:border-primary transition-all font-medium"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
      </div>

      <DataTable
        onRowClick={(row) => router.push(`/dashboard/collections/${row.id}/edit`)}
        columns={columns}
        data={collections}
        isLoading={isLoading}
        className="shadow-2xl shadow-slate-200/40"
      />

      {totalPages > 1 && (
        <DashboardPagination
          page={page}
          setPage={setPage}
          totalPages={totalPages}
        />
      )}
    </div>
  );
}
