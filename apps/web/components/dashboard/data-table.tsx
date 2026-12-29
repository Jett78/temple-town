"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import TableSkeleton from "@/components/skeletons/table-skeleton";
import NoData from "@/components/no-data";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: keyof T | string;
  label: React.ReactNode;
  render?: (row: T, index: number) => React.ReactNode;
  className?: string;
};

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  skeletonRows?: number;
  className?: string;
  onRowClick?: (row: T) => void;
}

export default function DataTable<T>({
  columns,
  data,
  isLoading = false,
  skeletonRows = 7,
  className,
  onRowClick,
}: DataTableProps<T>) {
  if (isLoading) {
    return <TableSkeleton rows={skeletonRows} />;
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-2xl border border-white/60 bg-white/70 p-12 shadow-[0_18px_45px_rgba(24,24,27,0.07)] backdrop-blur-xl">
        <NoData title="Records" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-white/60 bg-white/75 shadow-[0_18px_45px_rgba(24,24,27,0.07)] backdrop-blur-xl",
        className
      )}
    >
      <Table>
        <TableHeader className="bg-white/50">
          <TableRow className="hover:bg-transparent border-b border-white/60">
            {columns.map((col, index) => (
              <TableHead
                key={String(col.key) + index}
                className={cn(
                  "px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-600",
                  col.className
                )}
              >
                {col.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.map((row, rowIndex) => (
            <TableRow
              key={rowIndex}
              onClick={
                onRowClick
                  ? (e) => {
                      // Clicks on checkboxes, buttons, links and menus/dialogs
                      // (portals bubble through the React tree) keep their own behaviour.
                      if (
                        (e.target as HTMLElement).closest(
                          'button, a, input, select, textarea, [role="checkbox"], [role="menuitem"], [role="menu"], [role="dialog"], [role="alertdialog"]'
                        )
                      ) {
                        return;
                      }
                      onRowClick(row);
                    }
                  : undefined
              }
              className={`group border-b border-white/50 transition-all duration-300 hover:bg-white/85 ${
                onRowClick ? "cursor-pointer" : ""
              }`}
            >
              {columns.map((col, colIndex) => (
                <TableCell
                  key={String(col.key) + colIndex}
                  className={cn(
                    "px-6 py-4 text-xs text-slate-600",
                    col.className
                  )}
                >
                  {col.render
                    ? col.render(row, rowIndex)
                    : String((row as Record<string, unknown>)[String(col.key)] ?? "")}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
