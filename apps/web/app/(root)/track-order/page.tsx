"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Package, CheckCircle } from "lucide-react";
import { API_ROUTES } from "@/config/api-routes";
import { showError } from "@/lib/toast-helper";

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];
const STEP_LABELS: Record<string, string> = {
  pending: "Order placed",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const inputClass =
  "block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = React.useState("");
  const [contact, setContact] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [order, setOrder] = React.useState<any>(null);

  const autoTracked = React.useRef(false);
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const o = params.get("order") || "";
    const c = params.get("contact") || "";
    if (o) setOrderNumber(o);
    if (c) setContact(c);
    if (o && c && !autoTracked.current) {
      autoTracked.current = true;
      setLoading(true);
      fetch(`${API_ROUTES.ORDERS}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: o, contact: c }),
      })
        .then((res) => res.json().then((result) => ({ res, result })))
        .then(({ res, result }) => {
          if (res.ok && result.success) setOrder(result.data);
          else showError(result.message || "No order found with those details");
        })
        .catch(() => showError("Unable to track order right now. Please try again."))
        .finally(() => setLoading(false));
    }
  }, []);

  const track = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !contact.trim()) {
      showError("Enter your order number and email or phone number");
      return;
    }
    setLoading(true);
    setOrder(null);
    try {
      const res = await fetch(`${API_ROUTES.ORDERS}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), contact: contact.trim() }),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        showError(result.message || "No order found with those details");
        return;
      }
      setOrder(result.data);
    } catch {
      showError("Unable to track order right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = order ? STEPS.indexOf(order.status) : -1;

  return (
    <div className="bg-white px-4 py-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-center text-2xl font-light uppercase tracking-[0.12em] text-gray-900 md:text-[28px]">
          Track your order
        </h1>
        <p className="mt-3 text-center text-sm text-gray-500">
          Enter the order number and the email or phone number you used at checkout.
          No account needed.
        </p>

        <form onSubmit={track} className="mt-8 grid gap-3.5">
          <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="Order number" className={inputClass} />
          <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or mobile phone number" className={inputClass} />
          <button type="submit" disabled={loading} className="flex h-14 items-center justify-center rounded-lg bg-black text-base font-semibold text-white transition-colors hover:bg-gray-900 disabled:opacity-60">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Track order"}
          </button>
        </form>

        {order && (
          <div className="mt-10 rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Order {order.orderNumber}</p>
                <p className="mt-1 text-lg font-semibold text-gray-900">
                  {STEP_LABELS[order.status] || order.status}
                </p>
              </div>
              <Package className="h-8 w-8 text-gray-300" strokeWidth={1.5} />
            </div>

            {order.status !== "cancelled" && (
              <div className="mt-6 flex items-center">
                {STEPS.map((step, i) => (
                  <React.Fragment key={step}>
                    <div className="flex flex-col items-center">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${i <= stepIndex ? "bg-black text-white" : "bg-gray-100 text-gray-300"}`}>
                        <CheckCircle className="h-3.5 w-3.5" />
                      </span>
                      <span className={`mt-1.5 text-[10px] ${i <= stepIndex ? "font-semibold text-gray-900" : "text-gray-400"}`}>
                        {STEP_LABELS[step]}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <span className={`mx-1 mb-5 h-0.5 flex-1 ${i < stepIndex ? "bg-black" : "bg-gray-100"}`} />
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            <div className="mt-6 space-y-3 border-t border-gray-100 pt-5">
              {order.items.map((item: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-gray-900">
                    {item.productName}
                    {item.variantName ? <span className="text-gray-400"> · {item.variantName}</span> : null}
                    <span className="text-gray-400"> × {item.quantity}</span>
                  </span>
                  <span className="font-semibold text-gray-900">NPR {item.totalAmount.toLocaleString()}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm text-gray-500">
                <span>Shipping{order.district ? ` · ${order.district}` : ""}</span>
                <span>{order.deliveryCharge > 0 ? `NPR ${order.deliveryCharge.toLocaleString()}` : "Free"}</span>
              </div>
              <div className="flex justify-between border-t border-gray-100 pt-3 text-base font-semibold text-gray-900">
                <span>Total</span>
                <span>NPR {order.totalAmount.toLocaleString()}</span>
              </div>
              <p className="text-xs text-gray-400">
                Payment: {(order.paymentMethod || "").toUpperCase()} · {order.paymentStatus}
                {order.courierStatus ? ` · Courier: ${order.courierStatus}` : ""}
              </p>
              {order.courierTrackingUrl && (
                <a href={order.courierTrackingUrl} target="_blank" rel="noreferrer" className="inline-block text-sm font-medium text-gray-900 underline underline-offset-4">
                  Track with courier
                </a>
              )}
              {order.shippingAddress && (
                <p className="text-xs text-gray-400">Deliver to: {order.shippingAddress}</p>
              )}
            </div>
          </div>
        )}

        <p className="mt-8 text-center text-sm text-gray-500">
          Have an account?{" "}
          <Link href="/profile/user/orders" className="font-medium text-gray-900 underline underline-offset-4">
            View your orders
          </Link>
        </p>
      </div>
    </div>
  );
}
