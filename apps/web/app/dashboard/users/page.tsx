"use client";

import { useState } from "react";
import DashboardHeading from "@/components/dashboard/dashboard-heading";
import DataTable, { Column } from "@/components/dashboard/data-table";
import DashboardPagination from "@/components/dashboard/dashboard-pagination";
import { Search, UserCheck, UserX, Calendar, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCrud } from "@/hooks/useCRUD";
import { API_ROUTES } from "@/config/api-routes";
import { DataTableActions } from "@/components/dashboard/data-table-actions";
import { useDebounce } from "@/hooks/useDebounce";
import UserModal from "./user-modal";
import type { User } from "@/types/user";
import Image from "next/image";

const PAGE_SIZE = 10;

const getRoleBadge = (role: string) => {
  const roleStyles: Record<string, string> = {
    super_admin: "bg-rose-50 text-rose-700 border-rose-200",
    admin: "bg-purple-50 text-purple-700 border-purple-200",
    manager: "bg-blue-50 text-blue-700 border-blue-200",
    customer: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  return roleStyles[role] || "bg-slate-50 text-slate-700 border-slate-200";
};

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const debouncedSearch = useDebounce(search);

  // Fetch current user to prevent self-deletion
  const { getAll: getCurrentUser } = useCrud<User>({
    endpoint: `${API_ROUTES.AUTH}/profile`,
    queryKey: "current-user",
    isAuthenticated: true,
  });

  const { data: currentUserData } = getCurrentUser();
  const currentUser = currentUserData as User | undefined;

  const { getAllPaginated } = useCrud<User>({
    endpoint: API_ROUTES.USER,
    queryKey: "users",
    isAuthenticated: true,
  });

  const { data, isLoading, isError, error } = getAllPaginated({
    take: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const users = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const filteredUsers = users.filter((user) => {
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    return matchesRole;
  });

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleRoleChange = (role: string) => {
    setRoleFilter(role);
    setPage(1);
  };

  const columns: Column<User>[] = [
    {
      key: "name",
      label: "User",
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden shrink-0">
            {row.image ? (
              <Image
                src={row.image}
                alt={row.name}
                height={500}
                width={500}
                className="w-full h-full object-cover"
              />
            ) : (
              <Users className="size-5 text-slate-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {row.name}
            </p>
            <p className="text-xs text-slate-500 truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (row) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getRoleBadge(
            row.role
          )}`}
        >
          {row.role.replace("_", " ")}
        </span>
      ),
    },
    {
      key: "emailVerified",
      label: "Status",
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {row.emailVerified ? (
            <>
              <UserCheck className="size-3.5 text-emerald-500" />
              <span className="text-xs font-medium text-emerald-700">
                Verified
              </span>
            </>
          ) : (
            <>
              <UserX className="size-3.5 text-slate-400" />
              <span className="text-xs font-medium text-slate-500">
                Unverified
              </span>
            </>
          )}
        </div>
      ),
    },
    {
      key: "createdAt",
      label: "Joined",
      render: (row) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Calendar className="size-3.5" />
          {new Date(row.createdAt).toLocaleDateString()}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      className: "text-right",
      render: (row) => (
        <DataTableActions
          onViewClick={() => setSelectedUser(row)}
          deleteId={currentUser?.id !== row.id ? row.id : undefined}
          deleteEndpoint={currentUser?.id !== row.id ? API_ROUTES.USER : undefined}
          deleteQueryKey="users"
          deleteEntityName="user"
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
        title="Users"
        description="Manage registered users and their roles."
        path="users"
      />

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
          <Input
            placeholder="Search by name or email..."
            className="pl-10 h-11 bg-white border-slate-200 rounded-md focus:ring-primary/20 focus:border-primary transition-all font-medium"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {["all", "customer", "admin", "manager", "super_admin"].map(
            (role) => (
              <button
                key={role}
                onClick={() => handleRoleChange(role)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                  roleFilter === role
                    ? "bg-primary text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {role === "all" ? "All" : role.replace("_", " ")}
              </button>
            )
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredUsers}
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

      <UserModal
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
      />
    </div>
  );
}
