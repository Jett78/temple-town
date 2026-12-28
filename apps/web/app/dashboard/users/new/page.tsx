"use client";

import BreadCrumbs from "@/components/ui/bread-crumbs";
import { UserForm } from "@/components/dashboard/user-form";

export default function AddUserPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="mb-8 flex flex-wrap justify-between gap-x-8 gap-y-6">
        <h2 className="text-base font-black tracking-tight text-primarymain">Create New User</h2>
        <BreadCrumbs path="users" page="Add" />
      </div>

      <UserForm />
    </div>
  );
}
