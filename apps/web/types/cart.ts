import type { AppliedCoupon } from "@/types/coupon";

export interface CartItem {
  variantId: string;
  quantity: number;
  priceAtAdd: number;
  productName: string;
  productSlug: string;
  variantSku: string | null;
  variantName?: string | null;
  stockQuantity: number;
  allowBackorder: boolean;
  imageUrl?: string;
  productId: string;
  // Snapshot of the product's quantity price breaks at add time; the
  // cart re-prices pooled quantities against these (server re-checks).
  quantityTiers?: { minQty: number; price: number }[] | null;
  categoryId?: string;
  brandId?: string;
  attributes?: { attributeName: string; attributeValue: string }[];
}

export interface CartStore {
  items: CartItem[];
  appliedCoupon: AppliedCoupon | null;
  deliveryCharge: number;
  deliveryProvider: string | null;
  estimatedDeliveryDays: number | null;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  selectedVariantIds: string[];
  setSelectedVariantIds: (ids: string[]) => void;
  toggleSelectedVariant: (variantId: string) => void;
  selectAllVariants: () => void;
  deselectAllVariants: () => void;
  getSelectedItems: () => CartItem[];
  itemCount: () => number;
  subtotal: () => number;
  setCoupon: (coupon: AppliedCoupon | null) => void;
  removeCoupon: () => void;
  setDeliveryCharge: (charge: number, provider?: string | null, days?: number | null) => void;
  discountedTotal: () => number;
  totalWithDelivery: () => number;
}

export interface CartState {
  id: string;
  sessionId: string | null;
  userId: string | null;
  items: {
    id: string;
    variantId: string;
    quantity: number;
    priceAtAdd: number;
    product: {
      id: string;
      name: string;
      slug: string;
      price: number;
    };
    variant: {
      id: string;
      sku: string;
      stockQuantity: number;
      allowBackorder: boolean;
      price: number;
    };
    imageUrl?: string;
  }[];
  totalAmount: number;
  totalItems: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartCountState {
  totalItems: number;
}
