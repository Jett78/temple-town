import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  Hash,
  Landmark,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  StickyNote,
  Timer,
  Truck,
  User,
} from "lucide-react";
import NoData from "@/components/no-data";
import { getOrderByIdServer } from "@/actions/order-action";
import OrderActions from "../order-actions";
import DownloadInvoiceButton from "@/components/invoices/download-invoice-button";
import {
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  StatusBadge,
  SectionCard,
  OrderProgress,
  EmptyState,
  formatCurrency,
  formatDate,
  paymentMethodLabel,
  parseShippingAddress,
  AddressField,
  OrderItemCard,
} from "../order-detail-ui";
import type { Order, OrderItem } from "@/types/order";

type OrderDetail = Order & { items: OrderItem[] };

function getInitials(name?: string | null) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const SOURCE_BADGES: Record<string, { label: string; classes: string }> = {
  dashboard: { label: "Dashboard", classes: "bg-emerald-100/70 text-emerald-800" },
  pos: { label: "POS", classes: "bg-violet-100 text-violet-700" },
  web: { label: "Website", classes: "bg-zinc-100 text-zinc-600" },
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = (await getOrderByIdServer(id)) as OrderDetail | null;

  if (!order) {
    return (
      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6 pb-10">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">Order details</h1>
        <NoData title="Order" />
      </div>
    );
  }

  const items = order.items || [];
  const parsed = parseShippingAddress(order.shippingAddress);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const couponCode = order.orderCoupons?.[0]?.couponCode;
  const hasBillingDiff =
    !!order.billingAddress &&
    !!order.shippingAddress &&
    order.billingAddress.trim() !== order.shippingAddress.trim();
  const sourceBadge = (SOURCE_BADGES[order.source || "web"] || SOURCE_BADGES.web) as { label: string; classes: string };
  const canEdit = order.status !== "cancelled";

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6 pb-10">
      {/* Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard/orders"
              aria-label="Back to orders"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition-colors hover:text-zinc-900"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold tracking-tight text-zinc-900">
                Order #{order.orderId.slice(-8)}
              </h1>
              <p className="text-sm text-zinc-500">
                Placed on {formatDate(order.createdAt)} · {items.length} item
                {items.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DownloadInvoiceButton order={order} />
            {/* Edit Order is parked for now (Jeet, 2026-12-08) — the edit
                page and API endpoint stay in place; re-enable by
                uncommenting this button and the table's editHref.
            {canEdit && (
              <Link
                href={`/dashboard/orders/${order.id}/edit`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit order
              </Link>
            )}
            */}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={order.status} options={ORDER_STATUS_OPTIONS} />
          <StatusBadge value={order.paymentStatus} options={PAYMENT_STATUS_OPTIONS} />
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${sourceBadge.classes}`}
          >
            <Package className="size-3" />
            {sourceBadge.label}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600">
            <CreditCard className="size-3" />
            {paymentMethodLabel(order.paymentMethod)}
          </span>
          {order.courierStatus && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600">
              <Truck className="size-3" />
              {order.courierStatus}
            </span>
          )}
        </div>
      </header>

      {/* Fulfillment progress */}
      <SectionCard
        icon={Truck}
        title="Fulfillment progress"
        badge={
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
            {order.status}
          </span>
        }
      >
        <OrderProgress status={order.status} />
      </SectionCard>

      {/* Main content */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <SectionCard
            icon={Package}
            title="Order items"
            badge={
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                {items.length}
              </span>
            }
          >
            {items.length === 0 ? (
              <EmptyState message="No items were added to this order." />
            ) : (
              <div className="-my-4 divide-y divide-zinc-100">
                {items.map((item) => (
                  <OrderItemCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard icon={Hash} title="Payment summary">
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Subtotal</span>
                <span className="font-medium text-zinc-800">{formatCurrency(order.subtotal)}</span>
              </div>

              {order.discountAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-zinc-500">
                    Discount
                    {couponCode && (
                      <span className="rounded-md bg-emerald-100/70 px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase text-emerald-700">
                        {couponCode}
                      </span>
                    )}
                  </span>
                  <span className="font-medium text-emerald-600">
                    − {formatCurrency(order.discountAmount)}
                  </span>
                </div>
              )}

              {order.taxAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Tax</span>
                  <span className="font-medium text-zinc-800">{formatCurrency(order.taxAmount)}</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Delivery</span>
                <span
                  className={
                    order.deliveryCharge > 0
                      ? "font-medium text-zinc-800"
                      : "font-medium text-emerald-600"
                  }
                >
                  {order.deliveryCharge > 0 ? formatCurrency(order.deliveryCharge) : "Free"}
                </span>
              </div>

              <div className="flex items-baseline justify-between border-t border-zinc-100 pt-3">
                <span className="font-medium text-zinc-900">Total</span>
                <span className="text-lg font-semibold text-zinc-900">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="min-w-0 break-words text-xs text-zinc-400">
                  Paid via {paymentMethodLabel(order.paymentMethod)}
                  {order.transactionId && (
                    <span className="ml-2 font-mono">{order.transactionId}</span>
                  )}
                </p>
                <StatusBadge value={order.paymentStatus} options={PAYMENT_STATUS_OPTIONS} />
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={User} title="Customer">
            <div className="flex items-center gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white">
                {getInitials(order.customerName)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-900">
                  {order.customerName || "N/A"}
                </p>
                <p className="truncate text-xs text-zinc-500">
                  {order.customerEmail || "No email provided"}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <p className="flex items-center gap-2.5 text-sm text-zinc-600">
                <Mail className="size-4 shrink-0 text-zinc-400" />
                {order.customerEmail ? (
                  <a href={`mailto:${order.customerEmail}`} className="min-w-0 truncate hover:text-zinc-900 hover:underline">
                    {order.customerEmail}
                  </a>
                ) : (
                  <span className="text-zinc-400">No email provided</span>
                )}
              </p>
              <p className="flex items-center gap-2.5 text-sm text-zinc-600">
                <Phone className="size-4 shrink-0 text-zinc-400" />
                {order.customerPhone ? (
                  <a href={`tel:${order.customerPhone}`} className="min-w-0 truncate hover:text-zinc-900 hover:underline">
                    {order.customerPhone}
                  </a>
                ) : (
                  <span className="text-zinc-400">No phone provided</span>
                )}
              </p>
            </div>
          </SectionCard>

          <SectionCard icon={MapPin} title="Shipping address">
            {parsed || order.landmark ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <AddressField label="Province" value={parsed?.province} />
                  <AddressField label="District" value={parsed?.district} />
                  <AddressField label="Local level" value={parsed?.localLevel} />
                  <AddressField label="Address" value={parsed?.address} />
                  <AddressField label="Landmark" value={order.landmark} />
                  {parsed?.country && <AddressField label="Country" value={parsed.country} />}
                </div>

                {hasBillingDiff && (
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                      <Landmark className="size-3" />
                      Billing address
                    </p>
                    <p className="mt-1 break-words text-sm font-medium text-zinc-700">
                      {order.billingAddress}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState message="No shipping address was provided for this order." />
            )}
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-6 lg:sticky lg:top-6">
          <OrderActions
            orderId={order.id}
            initialStatus={order.status}
            initialPaymentStatus={order.paymentStatus}
            paymentMethod={order.paymentMethod}
            courierProvider={order.courierProvider}
            courierConsignmentId={order.courierConsignmentId}
            courierTrackingUrl={order.courierTrackingUrl}
            district={order.district}
          />

          {(order.courierProvider || order.courierConsignmentId || order.courierTrackingUrl) && (
            <SectionCard icon={Truck} title="Courier">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <AddressField label="Provider" value={order.courierProvider} />
                  <AddressField label="Status" value={order.courierStatus} />
                </div>
                {order.courierConsignmentId && (
                  <div>
                    <p className="text-xs font-medium text-zinc-400">Consignment ID</p>
                    <p className="mt-0.5 break-all font-mono text-sm font-medium text-zinc-800">
                      {order.courierConsignmentId}
                    </p>
                  </div>
                )}
                {order.courierTrackingUrl && (
                  <a
                    href={order.courierTrackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
                  >
                    <Truck className="size-4" />
                    Track shipment
                  </a>
                )}
              </div>
            </SectionCard>
          )}

          {order.notes && (
            <SectionCard icon={StickyNote} title="Order notes">
              <div className="rounded-xl bg-amber-50 px-4 py-3">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-amber-900">
                  {order.notes}
                </p>
              </div>
            </SectionCard>
          )}

          <SectionCard icon={Timer} title="Timestamps" bodyClassName="p-6">
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-400">Created</span>
                <span className="text-right font-medium text-zinc-700">
                  {formatDate(order.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-zinc-400">Updated</span>
                <span className="text-right font-medium text-zinc-700">
                  {formatDate(order.updatedAt)}
                </span>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
