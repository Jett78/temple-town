"use client";

import { useState } from "react";
import DashboardHeading from "@/components/dashboard/dashboard-heading";
import DataTable, { Column } from "@/components/dashboard/data-table";
import DashboardPagination from "@/components/dashboard/dashboard-pagination";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";
import Image from "next/image";
import { DataTableActions } from "@/components/dashboard/data-table-actions";
import { revalidateTeamMembers } from "@/actions/revalidate-action";
import { useDebounce } from "@/hooks/useDebounce";
import type { TeamMember } from "@/types/team";
import { useRouter } from "next/navigation";

const PAGE_SIZE = 10;

export default function TeamPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { getAllPaginated } = useCrud<TeamMember>({
    endpoint: API_ROUTES.TEAM,
    queryKey: "team-members",
  });

  const { data, isLoading, isError, error } = getAllPaginated({
    take: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const teamMembers = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const columns: Column<TeamMember>[] = [
    {
      key: "sortOrder",
      label: "Order",
      render: (row) => (
        <span className="font-bold text-slate-900">{row.sortOrder}</span>
      ),
    },
    {
      key: "name",
      label: "Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.avatar ? (
            <Image
              src={row.avatar}
              alt={row.name}
              width={36}
              height={36}
              className="size-9 rounded-full object-cover"
            />
          ) : (
            <div className="size-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
              {row.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex flex-col">
            <span className="font-bold text-slate-900 leading-none">
              {row.name}
            </span>
            {row.designation && (
              <span className="text-[10px] text-slate-400 font-medium mt-1">
                {row.designation}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "joinedDate",
      label: "Joined",
      render: (row) => (
        <span className="text-xs text-slate-600">
          {row.joinedDate
            ? new Date(row.joinedDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
              })
            : "-"}
        </span>
      ),
    },
    {
      key: "message",
      label: "Message",
      render: (row) => (
        <span className="text-xs text-slate-600 max-w-xs truncate block">
          {row.message || "-"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      className: "text-right",
      render: (row) => (
        <DataTableActions
          editHref={`/dashboard/team/${row.id}/edit`}
          deleteId={row.id}
          deleteEndpoint={API_ROUTES.TEAM}
          deleteQueryKey="team-members"
          deleteEntityName="team member"
          onDeleteSuccess={revalidateTeamMembers}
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
        title="Team Members"
        description="Manage your team members and their details."
        path="team"
      />
      <div className="relative w-full shrink-0">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
        <Input
          placeholder="Search by name or designation..."
          className="pl-10 h-11 bg-white border-slate-200 rounded-md focus:ring-primary/20 focus:border-primary transition-all font-medium"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
      </div>

      <DataTable
        onRowClick={(row) => router.push(`/dashboard/team/${row.id}/edit`)}
        columns={columns}
        data={teamMembers}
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
