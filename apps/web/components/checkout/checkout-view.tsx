"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  User,
  Mail,
  Phone,
  FileText,
  Lock,
  Loader2,
  Check,
  ChevronRight,
  Package,
  Tag,
  X,
  CheckCircle,
} from "lucide-react";
import { useCrud } from "@/hooks/useCRUD";
import { useForm } from "@/hooks/useForm";
import { useCartStore } from "@/stores/cart-store";
import { priceCartItems } from "@/lib/cart-pricing";
import { useDeliveryCharge } from "@/hooks/use-delivery-charge";
import { showSuccess, showError } from "@/lib/toast-helper";
import { useSession } from "@/lib/auth-client";
import { useAuthModal } from "@/contexts/auth-modal-context";
import { API_ROUTES } from "@/config/api-routes";
import { initiateKhaltiPayment } from "@/actions/khalti-action";
import { provinces } from "@/data/nepal-geography";
import { SavedAddressSelector } from "@/components/address/saved-address-selector";
import type { PaymentMethod } from "@/types/order";
import type { ShippingAddress } from "@/types/address";

const paymentMethods = [
  {
    id: "cod" as PaymentMethod,
    label: "Cash on Delivery",
    desc: "Pay when you receive your order",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="2" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    ),
  },
  {
    id: "khalti" as PaymentMethod,
    label: "Khalti",
    desc: "Pay via Khalti digital wallet",
    icon: (
      <img src="/icons/khalti.png" alt="Khalti" className="h-5 w-5 object-contain" />
    ),
  },
];

export function CheckoutView({ onClose }: { onClose?: () => void }) {
  const router = useRouter();
  const allItems = useCartStore((s) => s.items);
  const selectedVariantIds = useCartStore((s) => s.selectedVariantIds);
  const items = React.useMemo(
    () => allItems.filter((i) => selectedVariantIds.includes(i.variantId)),
    [allItems, selectedVariantIds]
  );
  const clearCart = useCartStore((s) => s.clearCart);
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const setCoupon = useCartStore((s) => s.setCoupon);
  const removeCoupon = useCartStore((s) => s.removeCoupon);
  const deliveryCharge = useCartStore((s) => s.deliveryCharge);
  const setDeliveryCharge = useCartStore((s) => s.setDeliveryCharge);
  const pricedItems = React.useMemo(() => priceCartItems(items), [items]);
  const subtotal = React.useMemo(() => {
    const raw = pricedItems.reduce((sum, i) => sum + i.effectivePrice * i.quantity, 0);
    const discount = appliedCoupon?.discountAmount || 0;
    return Math.max(0, raw - discount);
  }, [pricedItems, appliedCoupon]);
  const totalWithDelivery = subtotal + deliveryCharge;
  const { rate: deliveryRate, isLoading: deliveryLoading, error: deliveryError, calculateCharge, reset: resetDelivery } = useDeliveryCharge();

  const { data: session, isPending: sessionPending } = useSession() as any;
  const isAuthenticated = !!session?.user;
  const { openLogin } = useAuthModal();

  const { create } = useCrud<Record<string, any>>({
    endpoint: API_ROUTES.ORDERS + "/checkout",
    queryKey: "orders",
  });

  const { values: form, setField: setFormField, handleChange: handleFormChange } = useForm({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    notes: "",
  });

  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("cod");
  const [khaltiEnabled, setKhaltiEnabled] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch(`${API_ROUTES.PAYMENT_SETTINGS}/khalti/enabled`, { credentials: "include" })
      .then((res) => res.json())
      .then((data: any) => {
        if (active && data?.data?.enabled) setKhaltiEnabled(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const availablePaymentMethods = paymentMethods.filter(
    (m) => m.id !== "stripe" && (m.id !== "khalti" || khaltiEnabled),
  );
  const [couponCode, setCouponCode] = React.useState("");
  const [couponLoading, setCouponLoading] = React.useState(false);
  const [couponError, setCouponError] = React.useState("");
  const [selectedAddressId, setSelectedAddressId] = React.useState<string | undefined>(undefined);
  const [selectedAddress, setSelectedAddress] = React.useState<ShippingAddress | null>(null);
  // Guest checkout (Step 125, Brocade-style): contact is email OR phone,
  // delivery is an inline form — no account needed.
  const [contact, setContact] = React.useState("");
  const [newsOptIn, setNewsOptIn] = React.useState(false);
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [addressLine, setAddressLine] = React.useState("");
  const [apartment, setApartment] = React.useState("");
  const [provinceId, setProvinceId] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [placedOrder, setPlacedOrder] = React.useState<any>(null);
  const selectedProvince = provinces.find((pr) => pr.id === Number(provinceId));
  const allDistricts = React.useMemo(
    () =>
      (selectedProvince
        ? selectedProvince.districts.map((d) => d.name)
        : provinces.flatMap((pr) => pr.districts.map((d) => d.name))
      ).sort(),
    [selectedProvince],
  );
  const contactIsEmail = contact.includes("@");
  const guestName = `${firstName} ${lastName}`.trim();
  const effectiveDistrict = selectedAddress?.district || district;

  const applyAddress = (addr: ShippingAddress) => {
    setSelectedAddress(addr);
    setSelectedAddressId(addr.id);
  };

  React.useEffect(() => {
    if (!effectiveDistrict) {
      resetDelivery();
      setDeliveryCharge(0);
      return;
    }

    const totalWeight = items.reduce((sum, item) => {
      return sum + (item.quantity * 0.5);
    }, 0);

    const fetchDeliveryCharge = async () => {
      const rate = await calculateCharge(
        effectiveDistrict,
        Math.max(totalWeight, 0.5),
        subtotal
      );
      if (rate) {
        setDeliveryCharge(rate.finalPrice, rate.providerUsed || rate.provider, rate.estimatedDays);
      } else {
        setDeliveryCharge(0);
      }
    };

    fetchDeliveryCharge();
  }, [effectiveDistrict, items]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError("Please enter a coupon code");
      return;
    }
    setCouponLoading(true);
    setCouponError("");
    try {
      const response = await fetch(API_ROUTES.DISCOUNT_VALIDATE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim(),
          subtotal,
          items: pricedItems.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
            priceAtAdd: i.effectivePrice,
            productId: i.productId,
            categoryId: i.categoryId || "",
            brandId: i.brandId,
          })),
        }),
      });
      const result = await response.json();
      if (result?.data?.valid) {
        setCoupon({
          code: result.data.code,
          discountAmount: result.data.discountAmount,
          type: result.data.type,
          description: result.data.description,
        });
        setCouponError("");
        showSuccess(result.data.message);
      } else {
        setCouponError(result?.data?.message || "Invalid coupon code");
      }
    } catch {
      setCouponError("Failed to validate coupon. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    removeCoupon();
    setCouponCode("");
    setCouponError("");
  };

  React.useEffect(() => {
    if (isAuthenticated && session?.user) {
      setContact((c) => c || session.user.email || "");
      const parts = (session.user.name || "").split(" ");
      setFirstName((v) => v || parts[0] || "");
      setLastName((v) => v || parts.slice(1).join(" "));
    }
  }, [isAuthenticated, session?.user]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    const controller = new AbortController();
    fetch(API_ROUTES.AUTH_PROFILE, { credentials: "include", signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        const phone = d?.data?.phone;
        if (phone) {
          setPhone((v) => v || phone);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated]);

  const fullAddress = selectedAddress
    ? [selectedAddress.streetAddress, selectedAddress.municipality, effectiveDistrict, `Province ${selectedAddress.provinceId}`, "Nepal"]
        .filter(Boolean)
        .join(", ")
    : [addressLine, apartment, district, selectedProvince?.name, "Nepal"]
        .filter(Boolean)
        .join(", ");

  const cancelOrder = async (orderId: string) => {
    try {
      await fetch(`${API_ROUTES.ORDERS}/${orderId}/cancel`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Failed to cancel order:", err);
    }
  };

  const placeOrder = async () => {
    const totalWeight = items.reduce((sum, item) => sum + item.quantity * 0.5, 0);

    create.mutate(
      {
        items: pricedItems.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
          priceAtAdd: i.effectivePrice,
        })),
        paymentMethod,
        customerName: guestName,
        customerEmail: contactIsEmail ? contact.trim() : undefined,
        customerPhone: phone.trim() || (!contactIsEmail ? contact.trim() : undefined),
        shippingAddress: fullAddress,
        billingAddress: fullAddress,
        landmark: selectedAddress?.landmark || undefined,
        notes: form.notes || undefined,
        couponCode: appliedCoupon?.code || undefined,
        deliveryCharge: deliveryCharge || undefined,
        courierProvider: deliveryRate?.providerUsed || undefined,
        estimatedDeliveryDays: deliveryRate?.estimatedDays || undefined,
        district: effectiveDistrict || undefined,
        parcelWeightKg: Math.max(totalWeight, 0.5),
        deliveryType: "normal",
      },
      {
        onSuccess: async (res: any) => {
          const order = res?.data;

          if (paymentMethod === "khalti") {
            try {
              const initRes = await initiateKhaltiPayment({
                amount: order.totalAmount,
                productId: order.orderId,
                productName: `Order ${order.orderId}`,
                returnUrl: `${window.location.origin}/payment/success`,
                websiteUrl: window.location.origin,
                customerInfo: {
                  name: guestName,
                  email: contactIsEmail ? contact.trim() : "",
                  phone: phone.trim(),
                },
                orderId: order.orderId,
              });

              const paymentUrl = initRes?.data?.payment_url;
              if (!paymentUrl) {
                throw new Error("Khalti payment URL not received from server");
              }
              showSuccess("Redirecting to Khalti payment...");
              clearCart();
              if (onClose) onClose();
              window.location.href = paymentUrl;
            } catch (err: any) {
              console.error("Khalti initiate failed:", err);
              await cancelOrder(order.orderId);
              showError(err?.message || "Failed to initiate Khalti payment. The order has been cancelled.");
            }
            return;
          }

          showSuccess("Order placed successfully!");
          clearCart();
          if (onClose) onClose();
          if (isAuthenticated) {
            router.push(`/profile/user/orders/${order.id}`);
          } else {
            router.push(
              `/track-order?order=${encodeURIComponent(order.orderId || "")}&contact=${encodeURIComponent(phone.trim() || contact.trim())}`,
            );
          }
        },
        onError: (error: any) => {
          showError(error?.message || "Failed to place order. Please try again.");
        },
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim()) {
      showError("Enter your email or mobile phone number");
      return;
    }
    if (contactIsEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim())) {
      showError("Enter a valid email address");
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      showError("Enter your first and last name");
      return;
    }
    if (isAuthenticated && !selectedAddress) {
      showError("Please select a delivery address");
      return;
    }
    if (!selectedAddress && (!addressLine.trim() || !provinceId || !district)) {
      showError("Enter your delivery address, province and district");
      return;
    }
    if (!phone.trim()) {
      showError("Enter your phone number");
      return;
    }
    await placeOrder();
  };

  if (placedOrder) {
    return (
      <div className="bg-white px-4 py-20">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-[21px] font-semibold text-gray-900">Order placed</h1>
          <p className="mt-2 text-sm text-gray-500">
            Thank you{firstName ? `, ${firstName}` : ""}. Your order
            {placedOrder.orderId ? ` ${placedOrder.orderId}` : ""} is confirmed.
            We will contact you on {phone || contact} about delivery.
          </p>
          <Link
            href={`/track-order?order=${encodeURIComponent(placedOrder.orderId || "")}&contact=${encodeURIComponent(phone || contact)}`}
            className="mt-6 flex h-14 w-full items-center justify-center rounded-lg bg-black text-base font-semibold text-white transition-colors hover:bg-gray-900"
          >
            Track your order
          </Link>
          <Link
            href="/products"
            className="mt-4 inline-block text-sm text-gray-500 underline underline-offset-4 hover:text-black"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-16">
        <div className="mx-auto max-w-4xl px-4 py-8">
          <div className="border border-gray-300 bg-white py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center bg-gray-50 mb-5">
              <Package className="h-8 w-8 text-gray-300" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Your cart is empty</h2>
            <p className="mt-2 text-sm text-gray-400">Add some items to get started.</p>
            <Link
              href="/products"
              className="mt-6 inline-flex h-[52px] items-center gap-2 bg-black px-8 text-[13px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-gray-900"
            >
              Browse Products
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="w-full px-4 sm:px-8 lg:px-12">
        <form onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-[55%_45%]">
            {/* Left Column */}
            <div className="space-y-10 py-10 lg:pr-12">
              {/* Contact — guests: email-or-phone; signed-in: previous flow (Step 128) */}
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-[21px] font-semibold text-gray-900">Contact</h2>
                  {!isAuthenticated && (
                    <button type="button" onClick={() => openLogin("/checkout")} className="text-sm text-gray-900 underline underline-offset-4 hover:text-black">
                      Sign in
                    </button>
                  )}
                </div>
                {isAuthenticated ? (
                  <div className="grid gap-3.5">
                    <input type="text" value={guestName} onChange={(e) => { const parts = e.target.value.split(" "); setFirstName(parts[0] || ""); setLastName(parts.slice(1).join(" ")); }} placeholder="Full name" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    <input type="email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+977 98XXXXXXXX" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                  </div>
                ) : (
                  <>
                    <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or mobile phone number" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-gray-700">
                      <input type="checkbox" checked={newsOptIn} onChange={(e) => setNewsOptIn(e.target.checked)} className="h-4 w-4 rounded border-gray-300 accent-black" />
                      Email me with news and offers
                    </label>
                  </>
                )}
              </div>

              {/* Delivery — inline form for guests, saved addresses for signed-in */}
              <div>
                <h2 className="mb-4 text-[21px] font-semibold text-gray-900">Delivery</h2>
                {isAuthenticated && (
                  <div className="mb-4">
                    <SavedAddressSelector selectedId={selectedAddressId} onApply={applyAddress} />
                  </div>
                )}
                {!isAuthenticated && !selectedAddress && (
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <select value="Nepal" disabled className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none appearance-none bg-gray-50 text-gray-500">
                        <option value="Nepal">Nepal</option>
                      </select>
                    </div>
                    <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    <div className="sm:col-span-2">
                      <input type="text" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="Address" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    </div>
                    <div className="sm:col-span-2">
                      <input type="text" value={apartment} onChange={(e) => setApartment(e.target.value)} placeholder="Apartment, suite, etc. (optional)" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    </div>
                    <select value={provinceId} onChange={(e) => { setProvinceId(e.target.value); setDistrict(""); }} className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none appearance-none">
                      <option value="">Province</option>
                      {provinces.map((pr) => (
                        <option key={pr.id} value={pr.id}>{pr.name}</option>
                      ))}
                    </select>
                    <select value={district} onChange={(e) => setDistrict(e.target.value)} className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none appearance-none">
                      <option value="">District</option>
                      {allDistricts.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <div className="sm:col-span-2">
                      <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="block h-[52px] w-full rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none" />
                    </div>
                  </div>
                )}
              </div>

              {/* Order Notes */}
              <div>
                <SectionHeader
                  title="Order notes"
                  subtitle=""
                  icon={<FileText className="h-4 w-4" />}
                />
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleFormChange}
                  rows={3}
                  placeholder="Order notes (optional)"
                  className="block w-full rounded-lg border border-gray-300 bg-white px-4 py-3.5 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none resize-none"
                />
              </div>

              {/* Payment Method */}
              <div>
                <SectionHeader
                  title="Payment"
                  subtitle="All transactions are secure and encrypted."
                  icon={<CreditCard className="h-4 w-4" />}
                />
                <div className="overflow-hidden rounded-lg border border-gray-300">
                  {availablePaymentMethods.map((method) => (
                    <label
                      key={method.id}
                      className={`group flex cursor-pointer items-center gap-3 border-b border-gray-200 p-4 transition-colors last:border-b-0 ${paymentMethod === method.id ? "bg-[#f4f6f8]" : "bg-white hover:bg-gray-50"}`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={paymentMethod === method.id}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="sr-only"
                      />
                      <div
                        className={`flex h-10 w-10 flex-shrink-0 items-center justify-center transition-colors ${
                          paymentMethod === method.id
                            ? "bg-gray-900 text-white"
                            : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        {method.icon}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900">{method.label}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">{method.desc}</p>
                      </div>
                      <div
                        className={`flex h-4 w-4 items-center justify-center border transition-all ${
                          paymentMethod === method.id
                            ? "border-gray-900 bg-gray-900"
                            : "border-gray-300"
                        }`}
                      >
                        {paymentMethod === method.id && (
                          <Check className="h-2.5 w-2.5 text-white" />
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column — Order Summary */}
            <div className="bg-[#f5f5f5] lg:border-l lg:border-gray-200">
              <div className="sticky top-0 px-5 py-10 sm:px-6 lg:px-10">
                <div>

                  <div className="space-y-4 mb-6">
                    {pricedItems.map((item) => (
                      <div key={item.variantId} className="flex items-center gap-3">
                        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-gray-300">IMG</div>
                          )}
                          <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[11px] font-medium text-white">{item.quantity}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900">{item.productName}</p>
                          {item.attributes && item.attributes.length > 0 && (
                            <p className="text-[11px] text-gray-400 mt-0.5">
                              {item.attributes.map((a) => a.attributeValue).join(", ")}
                            </p>
                          )}
                          {item.tierApplied && <p className="text-[11px] text-gray-400 mt-0.5">Bulk price</p>}
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          NPR {(item.effectivePrice * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Input */}
                  <div className="mb-4">
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between border border-gray-200 bg-gray-50 px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-3.5 w-3.5 text-green-600" />
                          <span className="text-sm font-semibold text-gray-900">{appliedCoupon.code}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="flex h-5 w-5 items-center justify-center text-gray-400 hover:text-gray-900 transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponCode}
                          onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponError(""); }}
                          placeholder="Discount code"
                          className="h-[52px] flex-1 rounded-lg border border-gray-300 bg-white px-4 text-[15px] text-gray-900 placeholder-gray-500 transition-colors focus:border-gray-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponCode.trim()}
                          className="flex h-[52px] items-center gap-1.5 rounded-lg bg-gray-200 px-5 text-sm font-medium text-gray-700 transition-all hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {couponLoading ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Tag className="h-3 w-3" />
                          )}
                          Apply
                        </button>
                      </div>
                    )}
                    {couponError && (
                      <p className="mt-1.5 text-xs text-red-500">{couponError}</p>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-gray-100 pt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal · {items.reduce((n, i) => n + i.quantity, 0)} items</span>
                      <span className="font-semibold text-gray-900">NPR {subtotal.toLocaleString()}</span>
                    </div>
                    {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-green-600">Discount ({appliedCoupon.code})</span>
                        <span className="font-semibold text-green-600">- NPR {appliedCoupon.discountAmount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Shipping</span>
                      {deliveryLoading ? (
                        <span className="font-semibold text-gray-400 flex items-center gap-1">
                          <Loader2 className="h-3 w-3 animate-spin" /> Calculating...
                        </span>
                      ) : deliveryCharge > 0 ? (
                        <span className="font-semibold text-gray-900">NPR {deliveryCharge.toLocaleString()}</span>
                      ) : appliedCoupon?.type === "free_shipping" ? (
                        <span className="font-semibold text-green-600">Free (coupon)</span>
                      ) : effectiveDistrict ? (
                        <span className="font-semibold text-green-600">Free</span>
                      ) : (
                        <span className="font-semibold text-gray-400">Enter delivery address</span>
                      )}
                    </div>
                    {effectiveDistrict && (
                      <div className="flex justify-between text-[11px]">
                        <span className="text-gray-400">Delivery Area</span>
                        <span className="text-gray-500">{effectiveDistrict}{deliveryRate?.providerUsed && deliveryRate.providerUsed !== "default" ? ` (Pathao Courier)` : ''}</span>
                      </div>
                    )}
                    {deliveryError && effectiveDistrict && (
                      <p className="text-[11px] text-red-500">{deliveryError}</p>
                    )}
                    {deliveryRate?.estimatedDays && deliveryCharge > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Estimated Delivery</span>
                        <span className="text-xs text-gray-500">{deliveryRate.estimatedDays} days</span>
                      </div>
                    )}
                    {deliveryRate?.providerUsed === "default" && deliveryCharge > 0 && (
                      <p className="text-xs text-amber-600">Estimated delivery charge — finalized at shipping.</p>
                    )}
                    {deliveryError && (
                      <p className="text-xs text-amber-600">{deliveryError}</p>
                    )}
                    <div className="border-t border-gray-100 pt-3">
                      <div className="flex justify-between items-baseline">
                        <span className="text-lg font-semibold text-gray-900">Total</span>
                        <span className="text-lg font-semibold text-gray-900"><span className="mr-1 text-xs font-normal text-gray-500">NPR</span>{totalWithDelivery.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>


                  <button
                    type="submit"
                    disabled={create.isPending}
                    className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-black px-6 text-base font-semibold text-white transition-colors hover:bg-gray-900 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {create.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        Pay now&nbsp;&nbsp;NPR {totalWithDelivery.toLocaleString()}
                        <ChevronRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-[21px] font-semibold text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
    </div>
  );
}
