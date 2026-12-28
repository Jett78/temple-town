"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Check, Loader2, Minus, Package, PackagePlus, Plus, Search, Trash2, UserCheck, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { getImageUrl } from "@/lib/utils";
import { showError, showSuccess } from "@/lib/toast-helper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Product, ProductVariant } from "@/types/product";

const selectClass =
  "h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary";

interface OrderLine {
  key: string;
  variantId?: string;
  custom?: boolean;
  productName: string;
  variantLabel: string;
  image?: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  discountType: "flat" | "percent";
  discountValue: number;
}

function lineGross(l: OrderLine): number {
  return l.unitPrice * l.quantity;
}

function lineDiscount(l: OrderLine): number {
  const gross = lineGross(l);
  if (!l.discountValue) return 0;
  return l.discountType === "percent"
    ? Math.floor((gross * Math.min(l.discountValue, 100)) / 100)
    : Math.min(l.discountValue, gross);
}

interface CustomerLookup {
  found: boolean;
  name?: string;
  email?: string;
  phone?: string;
  shippingAddress?: string;
  district?: string;
  landmark?: string;
  totalOrders?: number;
  deliveredOrders?: number;
  cancelledOrders?: number;
  successRate?: number;
  customerSince?: string;
}

function variantLabel(variant: ProductVariant): string {
  const attrs = (variant as any).attributes as
    | { attributeName: string; attributeValue: string }[]
    | undefined;
  if (attrs && attrs.length > 0) {
    return attrs.map((a) => `${a.attributeName}: ${a.attributeValue}`).join(", ");
  }
  return variant.sku || "Default";
}

export default function OrderForm() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [shippingAddress, setShippingAddress] = React.useState("");
  const [landmark, setLandmark] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const [discountOpen, setDiscountOpen] = React.useState<Set<string>>(new Set());
  const toggleDiscount = (key: string) =>
    setDiscountOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const [lookup, setLookup] = React.useState<CustomerLookup | null>(null);
  const [lookingUp, setLookingUp] = React.useState(false);
  const [manualDiscount, setManualDiscount] = React.useState("0");
  const [customOpen, setCustomOpen] = React.useState(false);
  const [customName, setCustomName] = React.useState("");
  const [customPrice, setCustomPrice] = React.useState("");
  const [customQty, setCustomQty] = React.useState("1");

  const [paymentMethod, setPaymentMethod] = React.useState("cod");
  const [paymentStatus, setPaymentStatus] = React.useState("pending");
  const [deliveryCharge, setDeliveryCharge] = React.useState("0");
  const [couponCode, setCouponCode] = React.useState("");

  const [lines, setLines] = React.useState<OrderLine[]>([]);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [results, setResults] = React.useState<Product[]>([]);
  const [searching, setSearching] = React.useState(false);

  React.useEffect(() => {
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await apiClient<any>(
          `${API_ROUTES.PRODUCT}?search=${encodeURIComponent(searchTerm)}&take=10`,
          { isAuthenticated: true },
        );
        const data = (res as any)?.data ?? res;
        const items: Product[] = Array.isArray(data) ? data : data?.items || data?.products || [];
        setResults(items);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const addLine = (product: Product, variant: ProductVariant) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.variantId === variant.id);
      if (existing) {
        return prev.map((l) =>
          l.variantId === variant.id ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [
        ...prev,
        {
          key: variant.id,
          variantId: variant.id,
          productName: product.name,
          variantLabel: variantLabel(variant),
          // Prefer the API-resolved image URL — a raw imageKey run through
          // the browser's getImageUrl breaks when no NEXT_PUBLIC CDN config
          // is set (this was the broken-thumbnail bug).
          image: (() => {
            const img =
              (variant as any).images?.find((i: any) => i.isPrimary) ||
              (variant as any).images?.[0] ||
              (product as any).images?.find((i: any) => i.isPrimary) ||
              (product as any).images?.[0];
            return img?.url || img?.imageKey;
          })(),
          unitPrice: Number((variant as any).price ?? (product as any).basePrice ?? 0),
          quantity: 1,
          stock: Number((variant as any).stockQuantity ?? 0),
          discountType: "flat" as const,
          discountValue: 0,
        },
      ];
    });
  };

  const addCustomLine = () => {
    const name = customName.trim();
    if (!name) return showError("Give the custom item a name");
    setLines((prev) => [
      ...prev,
      {
        key: `custom-${Date.now()}`,
        custom: true,
        productName: name,
        variantLabel: "Custom item",
        unitPrice: Math.max(0, Number(customPrice) || 0),
        quantity: Math.max(1, Number(customQty) || 1),
        stock: 0,
        discountType: "flat" as const,
        discountValue: 0,
      },
    ]);
    setCustomName("");
    setCustomPrice("");
    setCustomQty("1");
    setCustomOpen(false);
  };

  const updateLine = (key: string, patch: Partial<OrderLine>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const removeLine = (key: string) =>
    setLines((prev) => prev.filter((l) => l.key !== key));

  const searchCustomer = async () => {
    const phone = customerPhone.trim();
    if (phone.replace(/\D/g, "").length < 7) {
      return showError("Enter at least 7 digits of the phone number");
    }
    setLookingUp(true);
    try {
      const res = await apiClient<any>(
        `${API_ROUTES.ORDERS}/customer-lookup?phone=${encodeURIComponent(phone)}`,
        { isAuthenticated: true },
      );
      const data: CustomerLookup = (res as any)?.data ?? { found: false };
      setLookup(data);
      if (data.found) {
        if (data.name) setCustomerName(data.name);
        if (data.email) setCustomerEmail(data.email);
        if (data.shippingAddress) setShippingAddress(data.shippingAddress);
        if (data.district) setDistrict(data.district);
        if (data.landmark) setLandmark(data.landmark);
      }
    } catch {
      showError("Customer lookup failed");
      setLookup(null);
    } finally {
      setLookingUp(false);
    }
  };

  const subtotal = lines.reduce((sum, l) => sum + lineGross(l), 0);
  const itemDiscounts = lines.reduce((sum, l) => sum + lineDiscount(l), 0);
  const manualDisc = Math.min(Math.max(0, Number(manualDiscount) || 0), subtotal - itemDiscounts);
  const delivery = Number(deliveryCharge) || 0;
  const total = subtotal - itemDiscounts - manualDisc + delivery;

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiClient(`${API_ROUTES.ORDERS}/admin`, {
        method: "POST",
        body: JSON.stringify(payload),
        isAuthenticated: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      showSuccess("Order created successfully");
      router.push("/dashboard/orders");
    },
    onError: (error: any) => {
      showError(error?.message || "Failed to create order");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return showError("Customer name is required");
    if (!shippingAddress.trim()) return showError("Shipping address is required");
    if (lines.length === 0) return showError("Add at least one product to the order");

    createMutation.mutate({
      items: lines.map((l) => ({
        ...(l.custom ? { customName: l.productName } : { variantId: l.variantId }),
        quantity: l.quantity,
        priceAtAdd: l.unitPrice,
        ...(l.discountValue
          ? { discountType: l.discountType, discountValue: l.discountValue }
          : {}),
      })),
      manualDiscount: manualDisc || undefined,
      paymentMethod,
      paymentStatus,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || undefined,
      customerEmail: customerEmail.trim() || undefined,
      shippingAddress: shippingAddress.trim(),
      landmark: landmark.trim() || undefined,
      district: district.trim() || undefined,
      notes: notes.trim() || undefined,
      couponCode: couponCode.trim() || undefined,
      deliveryCharge: delivery,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/orders"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition-colors hover:text-zinc-900"
            aria-label="Back to orders"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">Create order</h1>
            <p className="text-sm text-zinc-500">
              For phone, walk-in or social-media customers
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/orders"
          className="text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900"
        >
          Discard
        </Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-6">
          {/* Customer */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-4">
            <h2 className="mb-5 text-[15px] font-semibold text-zinc-900">Customer</h2>

            <label className="mb-2 block text-sm font-medium text-zinc-700">
              Returning customer? Find them by phone
            </label>
            <div className="flex gap-2">
              <Input
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  setLookup(null);
                }}
                placeholder="Phone number — e.g. 9811111111"
                className="h-11"
              />
              <Button
                type="button"
                onClick={searchCustomer}
                disabled={lookingUp}
                className="h-11 shrink-0 bg-zinc-900 px-5 text-white hover:bg-zinc-800"
              >
                {lookingUp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-1.5 h-4 w-4" />
                )}
                Search
              </Button>
            </div>

            {lookup && !lookup.found && (
              <p className="mt-3 rounded-lg bg-zinc-50 px-4 py-3 text-xs text-zinc-500">
                New customer — no previous orders on this number.
              </p>
            )}
            {lookup?.found && (
              <div className="mt-3 space-y-2">
                <div className="flex items-start gap-3 rounded-lg bg-emerald-50 px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                    {(lookup.name || "?").charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium text-emerald-900">
                      {lookup.name} · {lookup.phone}
                    </p>
                    <p className="text-xs text-emerald-700">
                      {lookup.totalOrders} order{lookup.totalOrders === 1 ? "" : "s"} ·{" "}
                      {lookup.deliveredOrders} delivered ({lookup.successRate}% delivery success)
                      {lookup.customerSince
                        ? ` · customer since ${new Date(lookup.customerSince).toLocaleDateString()}`
                        : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-600">
                      Name and address filled from the last order — edit below if changed.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLookup(null)}
                    className="shrink-0 text-xs font-medium text-emerald-700 underline-offset-2 hover:underline"
                  >
                    Change
                  </button>
                </div>
                {(lookup.totalOrders ?? 0) >= 3 && (lookup.successRate ?? 100) < 60 && (
                  <div className="flex items-start gap-2.5 rounded-lg bg-red-50 px-4 py-3">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    <p className="text-xs leading-relaxed text-red-700">
                      <span className="font-semibold">CAUTION:</span> this customer is likely to
                      cancel — only {lookup.deliveredOrders} of {lookup.totalOrders} orders were
                      delivered ({lookup.successRate}%). Confirm the order before dispatching; for
                      COD, consider collecting an advance payment first.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="my-6 border-t border-zinc-100" />

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700">Full name *</label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ram Sharma"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700">Email (optional)</label>
                  <Input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="customer@example.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-700">Shipping address *</label>
                <Textarea
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Street, city, province, Nepal"
                  rows={2}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700">Landmark</label>
                  <Input
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Near Ratnapark bus stop"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-700">District</label>
                  <Input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Kathmandu"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-700">Order notes</label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything the delivery team should know"
                  rows={2}
                />
              </div>
            </div>
          </section>

          {/* Products */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-zinc-900">Products</h2>
              <button
                type="button"
                onClick={() => setCustomOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Add custom item
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products to add…"
                className="h-11 pl-10"
              />
            </div>

            {searching && <p className="pt-3 text-sm text-zinc-500">Searching…</p>}
            {!searching && searchTerm.trim() && results.length === 0 && (
              <p className="pt-3 text-sm text-zinc-500">No products found for “{searchTerm}”.</p>
            )}
            {results.length > 0 && (
              <div className="max-h-72 divide-y divide-zinc-100 overflow-y-auto">
                {results.map((product) => (
                  <div key={product.id} className="py-3.5">
                    <p className="text-sm font-medium text-zinc-900">{product.name}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(product.variants || []).map((variant) => {
                        const v = variant as any;
                        const added = lines.some((l) => l.variantId === variant.id);
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => addLine(product, variant)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors ${
                              added
                                ? "bg-emerald-100/70 font-medium text-emerald-800"
                                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900"
                            }`}
                          >
                            {added ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                            {variantLabel(variant)} · NPR {Number(v.price ?? 0).toLocaleString()} ·{" "}
                            {Number(v.stockQuantity ?? 0)} in stock
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {customOpen && (
              <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl bg-zinc-50 p-4">
                <div className="min-w-44 flex-1 space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Item name</label>
                  <Input
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Gift wrapping"
                    className="h-9 bg-white"
                  />
                </div>
                <div className="w-28 space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Price (Rs)</label>
                  <Input
                    type="number"
                    min={0}
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    placeholder="500"
                    className="h-9 bg-white"
                  />
                </div>
                <div className="w-20 space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Qty</label>
                  <Input
                    type="number"
                    min={1}
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    className="h-9 bg-white"
                  />
                </div>
                <Button type="button" size="sm" onClick={addCustomLine} className="h-9 bg-zinc-900 text-white hover:bg-zinc-800">
                  Add item
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setCustomOpen(false)}
                  className="h-9"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {lines.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100">
                  <Package className="h-5 w-5 text-zinc-400" />
                </span>
                <p className="mt-3 text-sm font-medium text-zinc-900">No products added yet</p>
                <p className="mt-1 max-w-xs text-[13px] text-zinc-500">
                  Search above and tap a size to add it, or add a custom item that is not in the
                  catalog.
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-zinc-100">
                  {lines.map((line) => (
                    <div key={line.key} className="py-4">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-50">
                          {line.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={getImageUrl(line.image)}
                              alt={line.productName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Package className="h-4 w-4 text-zinc-300" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-900" title={line.productName}>
                            {line.productName}
                            {line.custom && (
                              <span className="ml-2 align-middle text-[10px] font-bold uppercase tracking-wider text-violet-500">
                                Custom
                              </span>
                            )}
                          </p>
                          {line.custom ? (
                            <p className="mt-0.5 text-xs text-zinc-400">
                              Not in catalog — no stock change
                            </p>
                          ) : line.quantity > line.stock ? (
                            <p className="mt-0.5 text-xs font-medium text-amber-600">
                              {line.variantLabel} · only {line.stock} in stock
                            </p>
                          ) : (
                            <p className="mt-0.5 truncate text-xs text-zinc-500" title={line.variantLabel}>
                              {line.variantLabel} · {line.stock} in stock
                            </p>
                          )}
                          {lineDiscount(line) > 0 && !discountOpen.has(line.key) && (
                            <button
                              type="button"
                              onClick={() => toggleDiscount(line.key)}
                              className="mt-1 text-xs font-medium text-emerald-600 hover:underline"
                            >
                              Discount − NPR {lineDiscount(line).toLocaleString()} · Edit
                            </button>
                          )}
                          {lineDiscount(line) === 0 && !discountOpen.has(line.key) && (
                            <button
                              type="button"
                              onClick={() => toggleDiscount(line.key)}
                              className="mt-1 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-700"
                            >
                              Add discount
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-zinc-400">Rs</span>
                          <Input
                            type="number"
                            min={0}
                            value={line.unitPrice}
                            onChange={(e) =>
                              updateLine(line.key, {
                                unitPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-9 w-[92px] text-right"
                            aria-label="Unit price"
                          />
                        </div>
                        <div className="flex items-center rounded-lg border border-zinc-200">
                          <button
                            type="button"
                            onClick={() =>
                              updateLine(line.key, { quantity: Math.max(1, line.quantity - 1) })
                            }
                            className="flex h-9 w-8 items-center justify-center text-zinc-400 transition-colors hover:text-zinc-900 disabled:opacity-30"
                            disabled={line.quantity <= 1}
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(line.key, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="h-9 w-9 text-center text-sm font-medium focus:outline-none"
                            aria-label="Quantity"
                          />
                          <button
                            type="button"
                            onClick={() => updateLine(line.key, { quantity: line.quantity + 1 })}
                            className="flex h-9 w-8 items-center justify-center text-zinc-400 transition-colors hover:text-zinc-900"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="w-[92px] text-right text-sm font-semibold text-zinc-900">
                          NPR {(lineGross(line) - lineDiscount(line)).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLine(line.key)}
                          className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-red-50 hover:text-red-500"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {discountOpen.has(line.key) && (
                        <div className="mt-3 flex items-center justify-end gap-2.5 rounded-lg bg-zinc-50 px-3 py-2.5 text-xs text-zinc-500">
                          <span className="font-medium">Item discount</span>
                          <div className="flex rounded-md border border-zinc-200 bg-white p-0.5">
                            {(["flat", "percent"] as const).map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => updateLine(line.key, { discountType: t })}
                                className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                                  line.discountType === t
                                    ? "bg-zinc-900 text-white"
                                    : "text-zinc-500 hover:text-zinc-900"
                                }`}
                              >
                                {t === "flat" ? "Rs" : "%"}
                              </button>
                            ))}
                          </div>
                          <Input
                            type="number"
                            min={0}
                            value={line.discountValue || ""}
                            onChange={(e) =>
                              updateLine(line.key, {
                                discountValue: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            placeholder="0"
                            className="h-8 w-24 bg-white text-right text-xs"
                          />
                          {lineDiscount(line) > 0 && (
                            <span className="font-semibold text-emerald-600">
                              − NPR {lineDiscount(line).toLocaleString()}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleDiscount(line.key)}
                            className="font-medium text-zinc-600 hover:text-zinc-900"
                          >
                            Done
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t border-zinc-100 pt-4 text-sm">
                  <span className="text-zinc-500">
                    {lines.length} item{lines.length === 1 ? "" : "s"}
                    {itemDiscounts > 0 && (
                      <span className="text-emerald-600">
                        {" "}
                        · NPR {itemDiscounts.toLocaleString()} off
                      </span>
                    )}
                  </span>
                  <span className="font-semibold text-zinc-900">
                    Subtotal NPR {(subtotal - itemDiscounts).toLocaleString()}
                  </span>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Payment & summary rail */}
        <div className="space-y-6 lg:sticky lg:top-6">
          <section className="rounded-2xl border border-zinc-200 bg-white p-4">
            <h2 className="mb-5 text-[15px] font-semibold text-zinc-900">Payment</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-700">Payment method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={selectClass}
                >
                  <option value="cod">Cash on Delivery</option>
                  <option value="cash">Cash (in hand)</option>
                  <option value="khalti">Khalti</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-700">Payment status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className={selectClass}
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-700">Delivery charge (Rs)</label>
                <Input
                  type="number"
                  min={0}
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-700">Coupon code (optional)</label>
                <Input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="e.g. SAVE10"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-700">Manual discount (Rs)</label>
                <Input
                  type="number"
                  min={0}
                  value={manualDiscount}
                  onChange={(e) => setManualDiscount(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-zinc-100 pt-5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>NPR {subtotal.toLocaleString()}</span>
              </div>
              {itemDiscounts > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Item discounts</span>
                  <span>− NPR {itemDiscounts.toLocaleString()}</span>
                </div>
              )}
              {manualDisc > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Manual discount</span>
                  <span>− NPR {manualDisc.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Delivery</span>
                <span>NPR {delivery.toLocaleString()}</span>
              </div>
              {couponCode.trim() && (
                <p className="text-xs text-zinc-400">
                  Coupon discount is calculated when the order is saved.
                </p>
              )}
              <div className="flex items-baseline justify-between border-t border-zinc-100 pt-3">
                <span className="font-medium text-zinc-900">Total</span>
                <span className="text-lg font-semibold text-zinc-900">
                  NPR {total.toLocaleString()}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              className="mt-6 w-full bg-zinc-900 text-white hover:bg-zinc-800"
              size="lg"
              disabled={createMutation.isPending || lines.length === 0}
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {createMutation.isPending ? "Creating order…" : "Create order"}
            </Button>
            <p className="mt-3 text-center text-xs text-zinc-400">
              Stock is reduced automatically, exactly like a website order.
            </p>
          </section>
        </div>
      </div>
    </form>
  );
}
