"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, Check, Loader2, Minus, Package, PackagePlus, Plus, Search, Trash2, User, UserCheck, Wallet, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { getImageUrl } from "@/lib/utils";
import { showError, showSuccess } from "@/lib/toast-helper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/orders"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100"
          aria-label="Back to orders"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create Order</h1>
          <p className="text-slate-500 mt-1">
            Manually create an order — for phone, walk-in or social-media customers
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">1</span>
              Customer
            </span>
            <span className="text-slate-300">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">2</span>
              Products
            </span>
            <span className="text-slate-300">→</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">3</span>
              Payment &amp; Delivery
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <User className="h-4 w-4" />
                </span>
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Full Name *</label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ram Sharma"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone</label>
                  <div className="flex gap-2">
                    <Input
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        setLookup(null);
                      }}
                      placeholder="e.g. 9800000000"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={searchCustomer}
                      disabled={lookingUp}
                      className="shrink-0"
                    >
                      {lookingUp ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="mr-1.5 h-4 w-4" />
                      )}
                      Search
                    </Button>
                  </div>
                </div>
              </div>

              {lookup && !lookup.found && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                  New customer — no previous orders on this number.
                </p>
              )}
              {lookup?.found && (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="text-sm">
                        <p className="font-medium text-emerald-900">
                          {lookup.name} · {lookup.phone}
                        </p>
                        <p className="text-xs text-emerald-700">
                          {lookup.totalOrders} order{lookup.totalOrders === 1 ? "" : "s"} ·{" "}
                          {lookup.deliveredOrders} delivered ({lookup.successRate}% delivery
                          success)
                          {lookup.customerSince
                            ? ` · customer since ${new Date(lookup.customerSince).toLocaleDateString()}`
                            : ""}
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-600">
                          Name and address filled from the last order — edit if changed.
                        </p>
                      </div>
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
                    <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <p className="text-xs text-red-700">
                        <span className="font-semibold">CAUTION:</span> this customer is likely to
                        cancel — only {lookup.deliveredOrders} of {lookup.totalOrders} orders were
                        delivered ({lookup.successRate}%). Confirm the order before dispatching;
                        for COD, consider collecting an advance payment first.
                      </p>
                    </div>
                  )}
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium">Email (optional)</label>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="customer@example.com"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Shipping Address *</label>
                <Textarea
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Street, city, province, Nepal"
                  rows={2}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Landmark</label>
                  <Input
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near…"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">District</label>
                  <Input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Kathmandu"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Order Notes</label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything the delivery team should know"
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Package className="h-4 w-4" />
                </span>
                Products
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products to add…"
                  className="pl-9"
                />
              </div>

              {searching && <p className="text-sm text-slate-500">Searching…</p>}
              {!searching && searchTerm.trim() && results.length === 0 && (
                <p className="text-sm text-slate-500">No products found for “{searchTerm}”.</p>
              )}
              {results.length > 0 && (
                <div className="max-h-64 space-y-3 overflow-y-auto rounded-lg border border-slate-200 p-3">
                  {results.map((product) => (
                    <div key={product.id}>
                      <p className="text-sm font-medium text-slate-900">{product.name}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {(product.variants || []).map((variant) => {
                          const v = variant as any;
                          const added = lines.some((l) => l.variantId === variant.id);
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              onClick={() => addLine(product, variant)}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                                added
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                              }`}
                            >
                              {added ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                              {variantLabel(variant)} · Rs {Number(v.price ?? 0).toLocaleString()} ·{" "}
                              {Number(v.stockQuantity ?? 0)} in stock
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setCustomOpen((v) => !v)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900"
                >
                  <PackagePlus className="h-4 w-4" />
                  Add Custom Item
                </button>
                {customOpen && (
                  <div className="mt-3 flex flex-wrap items-end gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="min-w-44 flex-1 space-y-1">
                      <label className="text-xs font-medium text-slate-600">Item name</label>
                      <Input
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        placeholder="e.g. Gift wrapping"
                        className="h-9 bg-white"
                      />
                    </div>
                    <div className="w-28 space-y-1">
                      <label className="text-xs font-medium text-slate-600">Price (Rs)</label>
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
                      <label className="text-xs font-medium text-slate-600">Qty</label>
                      <Input
                        type="number"
                        min={1}
                        value={customQty}
                        onChange={(e) => setCustomQty(e.target.value)}
                        className="h-9 bg-white"
                      />
                    </div>
                    <Button type="button" size="sm" onClick={addCustomLine} className="h-9">
                      Add Item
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
              </div>

              {lines.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  No products yet — search above and tap a size to add it.
                </p>
              ) : (
                <>
                <div className="space-y-3">
                  {lines.map((line) => (
                    <div
                      key={line.key}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 transition-shadow hover:shadow-sm"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                          {line.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={getImageUrl(line.image)}
                              alt={line.productName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <Package className="h-5 w-5 text-slate-300" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {line.productName}
                            {line.custom && (
                              <span className="ml-2 rounded-full bg-violet-50 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wider text-violet-600">
                                Custom
                              </span>
                            )}
                          </p>
                          {line.custom ? (
                            <p className="mt-0.5 text-xs text-slate-400">
                              Not in catalog — no stock change
                            </p>
                          ) : line.quantity > line.stock ? (
                            <p className="mt-0.5 text-xs font-medium text-amber-600">
                              {line.variantLabel} · only {line.stock} in stock
                            </p>
                          ) : (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {line.variantLabel} · {line.stock} in stock
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">Rs</span>
                          <Input
                            type="number"
                            min={0}
                            value={line.unitPrice}
                            onChange={(e) =>
                              updateLine(line.key, {
                                unitPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-9 w-24 text-right"
                            aria-label="Unit price"
                          />
                        </div>
                        <div className="flex items-center rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() =>
                              updateLine(line.key, {
                                quantity: Math.max(1, line.quantity - 1),
                              })
                            }
                            className="flex h-9 w-8 items-center justify-center text-slate-500 transition-colors hover:text-slate-900 disabled:opacity-30"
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
                            className="h-9 w-10 border-x border-slate-200 text-center text-sm font-medium focus:outline-none"
                            aria-label="Quantity"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateLine(line.key, { quantity: line.quantity + 1 })
                            }
                            className="flex h-9 w-8 items-center justify-center text-slate-500 transition-colors hover:text-slate-900"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="w-24 text-right text-sm font-bold text-slate-900">
                          Rs {(lineGross(line) - lineDiscount(line)).toLocaleString()}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeLine(line.key)}
                          className="shrink-0 text-slate-300 hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="mt-3 flex items-center justify-end gap-2 border-t border-dashed border-slate-100 pt-2.5 text-xs text-slate-500">
                        <span>Discount</span>
                        <div className="flex rounded-md border border-slate-200 p-0.5">
                          {(["flat", "percent"] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => updateLine(line.key, { discountType: t })}
                              className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                                line.discountType === t
                                  ? "bg-slate-900 text-white"
                                  : "text-slate-500 hover:text-slate-900"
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
                          className="h-7 w-20 text-right text-xs"
                        />
                        {lineDiscount(line) > 0 && (
                          <span className="font-semibold text-emerald-600">
                            − Rs {lineDiscount(line).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm">
                  <span className="text-slate-500">
                    {lines.length} item{lines.length === 1 ? "" : "s"}
                    {itemDiscounts > 0 && (
                      <span className="text-emerald-600">
                        {" "}
                        · Rs {itemDiscounts.toLocaleString()} off
                      </span>
                    )}
                  </span>
                  <span className="font-semibold text-slate-900">
                    Subtotal Rs {(subtotal - itemDiscounts).toLocaleString()}
                  </span>
                </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Wallet className="h-4 w-4" />
                </span>
                Payment &amp; Delivery
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Payment Method</label>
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
                <label className="text-sm font-medium">Payment Status</label>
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
                <label className="text-sm font-medium">Delivery Charge (Rs)</label>
                <Input
                  type="number"
                  min={0}
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Coupon Code (optional)</label>
                <Input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="e.g. SAVE10"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Manual Discount (Rs)</label>
                <Input
                  type="number"
                  min={0}
                  value={manualDiscount}
                  onChange={(e) => setManualDiscount(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>Rs {subtotal.toLocaleString()}</span>
                </div>
                {itemDiscounts > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Item discounts</span>
                    <span>− Rs {itemDiscounts.toLocaleString()}</span>
                  </div>
                )}
                {manualDisc > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Manual discount</span>
                    <span>− Rs {manualDisc.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Delivery</span>
                  <span>Rs {delivery.toLocaleString()}</span>
                </div>
                {couponCode.trim() && (
                  <p className="text-xs text-slate-400">
                    Coupon discount is calculated when the order is saved.
                  </p>
                )}
                <div className="flex items-center justify-between rounded-lg bg-slate-900 px-3.5 py-3 text-white">
                  <span className="text-sm font-medium">Total</span>
                  <span className="text-lg font-bold">Rs {total.toLocaleString()}</span>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={createMutation.isPending || lines.length === 0}
              >
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {createMutation.isPending ? "Creating Order…" : "Create Order"}
              </Button>
              <p className="text-center text-xs text-slate-400">
                Stock is reduced automatically, exactly like a website order.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
