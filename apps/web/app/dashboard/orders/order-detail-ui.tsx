import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Package,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderItem, OrderStatus } from "@/types/order";

export interface StatusOption {
  value: string;
  label: string;
  color: string;
  icon?: LucideIcon;
}

export const ORDER_STATUS_OPTIONS: StatusOption[] = [
  { value: "pending", label: "Pending", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  { value: "confirmed", label: "Confirmed", color: "bg-blue-100 text-blue-800", icon: CheckCircle2 },
  { value: "processing", label: "Processing", color: "bg-purple-100 text-purple-800", icon: Package },
  { value: "shipped", label: "Shipped", color: "bg-indigo-100 text-indigo-800", icon: Truck },
  { value: "delivered", label: "Delivered", color: "bg-green-100 text-green-800", icon: PackageCheck },
  { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-800", icon: XCircle },
];

export const PAYMENT_STATUS_OPTIONS: StatusOption[] = [
  { value: "pending", label: "Pending", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  { value: "completed", label: "Completed", color: "bg-green-100 text-green-800", icon: CheckCircle2 },
  { value: "failed", label: "Failed", color: "bg-red-100 text-red-800", icon: XCircle },
  { value: "refunded", label: "Refunded", color: "bg-gray-100 text-gray-800", icon: Ban },
  { value: "expired", label: "Expired", color: "bg-orange-100 text-orange-800", icon: Ban },
  { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-800", icon: XCircle },
];

export function StatusBadge({
  value,
  options,
  className,
}: {
  value: string;
  options: StatusOption[];
  className?: string;
}) {
  const config = options.find((o) => o.value === value);
  const color = config?.color ?? "bg-slate-100 text-slate-600";
  const label = config?.label ?? value;
  const Icon = config?.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        color,
        className
      )}
    >
      {Icon ? <Icon className="size-3" strokeWidth={2.5} /> : <span className="size-1.5 rounded-full bg-current opacity-60" />}
      {label}
    </span>
  );
}

export function formatCurrency(amount: number) {
  return `Rs. ${Number(amount).toLocaleString()}`;
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  });
}

export function formatShortDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kathmandu",
  });
}

export function formatTime(date: string) {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  });
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  khalti: "Khalti",
  cod: "Cash on Delivery",
  stripe: "Stripe",
};

export function paymentMethodLabel(method?: string | null) {
  if (!method) return "Not specified";
  return PAYMENT_METHOD_LABELS[method] ?? method.toUpperCase();
}

export interface ParsedAddress {
  address: string;
  localLevel: string;
  district: string;
  province: string;
  country: string;
}

export function parseShippingAddress(address?: string | null): ParsedAddress | null {
  if (!address) return null;
  const parts = address
    .split(", ")
    .map((p) => p.trim())
    .filter(Boolean);
  const [street, localLevel, district, province, country] = parts;
  return {
    address: street || "",
    localLevel: localLevel || "",
    district: district || "",
    province: province || "",
    country: country || "",
  };
}

export function SectionCard({
  icon: Icon,
  title,
  badge,
  action,
  children,
  className,
  bodyClassName,
}: {
  icon: LucideIcon;
  title: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 max-w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white",
        className
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Icon className="size-[18px] shrink-0 text-zinc-400" />
          <h3 className="truncate text-[15px] font-semibold text-zinc-900">{title}</h3>
          {badge}
        </div>
        {action}
      </header>
      <div className={cn("min-w-0 p-4 sm:p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatTile({
  icon: Icon,
  label,
  value,
  sub,
  valueClassName,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  dark?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-medium text-zinc-500">{label}</p>
          <p
            className={cn(
              "break-words font-semibold tracking-tight text-zinc-900",
              valueClassName ?? "text-xl"
            )}
          >
            {value}
          </p>
          {sub && <div className="text-xs text-zinc-500">{sub}</div>}
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
          <Icon className="size-4" />
        </span>
      </div>
    </div>
  );
}

const FLOW_STEPS: { value: OrderStatus; label: string; icon: LucideIcon }[] = [
  { value: "pending", label: "Pending", icon: Clock },
  { value: "confirmed", label: "Confirmed", icon: CheckCircle2 },
  { value: "processing", label: "Processing", icon: Package },
  { value: "shipped", label: "Shipped", icon: Truck },
  { value: "delivered", label: "Delivered", icon: PackageCheck },
];

export function OrderProgress({ status }: { status: OrderStatus }) {
  const cancelled = status === "cancelled";
  const currentIndex = cancelled ? -1 : FLOW_STEPS.findIndex((s) => s.value === status);

  return (
    <div className="space-y-4">
      {cancelled && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          <Ban className="size-4 shrink-0" />
          This order has been cancelled
        </div>
      )}

      <div className="pb-1">
        <div className="flex w-full min-w-0 items-start">
          {FLOW_STEPS.map((step, i) => {
            const state = cancelled
              ? "cancelled"
              : i < currentIndex
                ? "done"
                : i === currentIndex
                  ? "current"
                  : "todo";
            const StepIcon = step.icon;

            return (
              <Fragment key={step.value}>
                {i > 0 && (
                  <span
                    className={cn(
                      "mt-[15px] h-0.5 w-2 shrink-0 rounded-full sm:mt-[17px] sm:w-auto sm:min-w-4 sm:flex-1",
                      !cancelled && i <= currentIndex ? "bg-zinc-900" : "bg-zinc-200"
                    )}
                  />
                )}
                <span className="flex min-w-0 flex-1 basis-0 flex-col items-center gap-2 text-center">
                  <span
                    className={cn(
                      "relative flex size-8 items-center justify-center rounded-full border-2 transition-colors sm:size-9",
                      state === "done" && "border-zinc-900 bg-zinc-900 text-white",
                      state === "current" &&
                        "border-zinc-900 bg-white text-zinc-900 ring-4 ring-zinc-900/10",
                      state === "todo" && "border-zinc-200 bg-white text-zinc-300",
                      state === "cancelled" && "border-red-200 bg-red-50 text-red-400"
                    )}
                  >
                    <StepIcon className="size-4" strokeWidth={2.5} />
                    {state === "current" && (
                      <span className="absolute -right-0.5 -top-0.5 size-2.5 animate-pulse rounded-full bg-zinc-900 ring-2 ring-white" />
                    )}
                  </span>
                  <span
                    className={cn(
                      "max-w-full whitespace-nowrap text-[10px] font-medium leading-tight sm:text-[11px]",
                      state === "todo"
                        ? "text-slate-400"
                        : state === "cancelled"
                          ? "text-red-400"
                          : "text-zinc-800"
                    )}
                  >
                    {step.label}
                  </span>
                </span>
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AddressField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs font-medium text-zinc-400">{label}</p>
      <p className="mt-0.5 break-words text-sm font-medium text-zinc-800">{value || "N/A"}</p>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-zinc-100">
        <Package className="size-5 text-zinc-400" />
      </span>
      <p className="text-sm text-zinc-500">{message}</p>
    </div>
  );
}

export function OrderItemCard({ item }: { item: OrderItem }) {
  const productHref = item.product?.slug ? `/products/${item.product.slug}` : null;
  const discount = Number((item as unknown as { discountAmount?: number }).discountAmount || 0);

  return (
    <div className="flex min-w-0 gap-3 py-4 sm:gap-4">
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100 sm:size-14">
        {item.image ? (
          <Image src={item.image} alt={item.productName} fill sizes="56px" className="object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-300">
            <Package className="size-6" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {productHref ? (
          <Link
            href={productHref}
            target="_blank"
            className="inline-flex max-w-full items-center gap-1 text-sm font-medium text-zinc-900 hover:underline"
          >
            <span className="truncate">{item.productName}</span>
            <ExternalLink className="size-3 shrink-0 text-zinc-400" />
          </Link>
        ) : (
          <p className="truncate text-sm font-medium text-zinc-900">{item.productName}</p>
        )}
        {(item.variantName || item.sku) && (
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            {[item.variantName, item.sku ? `SKU ${item.sku}` : null].filter(Boolean).join(" · ")}
          </p>
        )}
        {item.attributes && item.attributes.length > 0 && (
          <p className="mt-0.5 truncate text-xs text-zinc-400">
            {item.attributes.map((a) => `${a.attributeName}: ${a.attributeValue}`).join(" · ")}
          </p>
        )}
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-zinc-900">{formatCurrency(item.totalAmount)}</p>
        <p className="mt-0.5 text-xs text-zinc-500">
          {formatCurrency(item.unitPrice)} × {item.quantity}
        </p>
        {discount > 0 && (
          <p className="mt-0.5 text-xs font-medium text-emerald-600">
            − {formatCurrency(discount)} discount
          </p>
        )}
      </div>
    </div>
  );
}
