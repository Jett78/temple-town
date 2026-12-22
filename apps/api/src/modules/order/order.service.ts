import { Injectable, NotFoundException, BadRequestException, Logger, Inject } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, and, isNull, or, sql } from 'drizzle-orm';
import { OrderRepository } from './order.repository';
import { VariantRepository } from '../product/variant.repository';
import { DiscountRepository } from '../discount/discount.repository';
import { CourierService } from '../courier/courier.service';
import { mapPathaoEventToOrderStatus, decidePaymentOnDelivered } from '../courier/courier.service';
import { DB_CONNECTION } from '../../db/db.module';
import * as schema from '../../db/schema';
import { randomUUID } from 'crypto';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly variantRepository: VariantRepository,
    private readonly discountRepository: DiscountRepository,
    private readonly courierService: CourierService,
    @Inject(DB_CONNECTION)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  // Guest order tracking (Step 131, Shopify-style): order number +
  // email or phone used at checkout. No account needed.
  async trackOrder(orderNumber: string, contact: string) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.orderId, orderNumber.trim()))
      .limit(1);
    const digits = (v?: string | null) => (v || '').replace(/\D/g, '').slice(-10);
    const contactTrim = contact.trim().toLowerCase();
    const matches =
      order &&
      ((order.customerEmail || '').toLowerCase() === contactTrim ||
        (digits(contact) && digits(order.customerPhone) === digits(contact)));
    if (!matches) {
      throw new NotFoundException('No order found with that order number and email/phone');
    }
    const items = await this.db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.orderId, order.id));
    return {
      orderNumber: order.orderId,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      customerName: order.customerName,
      shippingAddress: order.shippingAddress,
      district: order.district,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      deliveryCharge: order.deliveryCharge,
      totalAmount: order.totalAmount,
      courierProvider: order.courierProvider,
      courierStatus: order.courierStatus,
      courierTrackingUrl: order.courierTrackingUrl,
      estimatedDeliveryDays: order.estimatedDeliveryDays,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: items.map((i) => ({
        productName: i.productName,
        variantName: i.variantName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        totalAmount: i.totalAmount,
        imageKey: i.imageKey,
      })),
    };
  }

  async createOrderFromCart(userId: string, dto: {
    items: { variantId?: string; quantity: number; priceAtAdd: number; customName?: string; discountType?: string; discountValue?: number }[];
    paymentMethod: string;
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    shippingAddress: string;
    billingAddress?: string;
    landmark?: string;
    notes?: string;
    couponCode?: string;
    manualDiscount?: number;
    deliveryCharge?: number;
    courierProvider?: string;
    estimatedDeliveryDays?: number;
    district?: string;
    parcelWeightKg?: number;
    deliveryType?: string;
    source?: string;
  }) {
    try {
      if (!dto.items || dto.items.length === 0) {
        throw new BadRequestException('Cart is empty');
      }

      // Wrap the whole flow in a single transaction. If any step fails
      // (validation, order insert, item insert, or stock decrement), every
      // change is rolled back — so a failed checkout never leaves an orphaned
      // order or decremented stock behind.
      return await this.db.transaction(async (tx) => {
        const trx = tx as unknown as NodePgDatabase<typeof schema>;

        // Validate stock for all items using variant repository
        const orderItems: {
          variantId: string | null;
          discountAmount: number;
          productName: string;
          quantity: number; 
          unitPrice: number; 
          productId: string; 
          categoryId: string | null; 
          brandId: string | null;
          sku: string | null;
          imageKey: string | null;
          variantName: string;
          attributes: { attributeName: string; attributeValue: string }[];
        }[] = [];

        // Quantity-tier (bulk) pricing: pooled per product across all
        // lines of this order, sizes/colours mixed (Step 60).
        const productTiers = new Map<string, { minQty: number; price: number }[] | null>();
        const pooledQty = new Map<string, number>();

        for (const item of dto.items) {
          const lineGross = item.priceAtAdd * item.quantity;
          const lineDiscount =
            item.discountType === 'percent'
              ? Math.floor((lineGross * Math.min(item.discountValue || 0, 100)) / 100)
              : Math.min(item.discountValue || 0, lineGross);

          if (item.customName && item.customName.trim()) {
            // Custom (non-catalog) items are a dashboard-only capability:
            // no variant, no stock movement, name taken as given.
            if (dto.source !== 'dashboard') {
              throw new BadRequestException('Custom items are only available for dashboard orders');
            }
            orderItems.push({
              variantId: null,
              discountAmount: lineDiscount,
              productName: item.customName.trim(),
              quantity: item.quantity,
              unitPrice: item.priceAtAdd,
              productId: '',
              categoryId: null,
              brandId: null,
              sku: null,
              imageKey: null,
              variantName: '',
              attributes: [],
            });
            continue;
          }

          if (!item.variantId) {
            throw new BadRequestException('Each item needs a variantId or a customName');
          }

          const variant = await this.variantRepository.findVariantById(item.variantId, trx);
          if (!variant) {
            throw new NotFoundException(`Variant "${item.variantId}" not found`);
          }

          if (!variant.allowBackorder && variant.stockQuantity < item.quantity) {
            throw new BadRequestException(
              `Insufficient stock for variant "${variant.sku || variant.id}". Available: ${variant.stockQuantity}`
            );
          }

          const product = await this.variantRepository.findProductByVariantId(item.variantId, trx);

          if (product) {
            if (!productTiers.has(product.id)) {
              productTiers.set(product.id, (product as any).quantityTiers ?? null);
            }
            pooledQty.set(product.id, (pooledQty.get(product.id) ?? 0) + item.quantity);
          }

          const variantAttributes = variant.attributes || [];
          const variantName = variantAttributes.length > 0
            ? variantAttributes.map(a => `${a.attributeName}: ${a.attributeValue}`).join(', ')
            : (variant.sku || `SKU-${item.variantId.slice(0, 8)}`);

          const primaryImage = variant.images?.find(img => img.isPrimary) || variant.images?.[0];

          orderItems.push({
            variantId: item.variantId,
            discountAmount: lineDiscount,
            productName: product?.name || 'Unknown Product',
            quantity: item.quantity,
            unitPrice: item.priceAtAdd,
            productId: product?.id || '',
            categoryId: product?.categoryId || null,
            brandId: product?.brandId || null,
            sku: variant.sku || null,
            imageKey: primaryImage?.imageKey || null,
            variantName,
            attributes: variantAttributes.map(a => ({
              attributeName: a.attributeName,
              attributeValue: a.attributeValue,
            })),
          });
        }

        if (dto.source !== 'dashboard') {
          for (const line of orderItems) {
            if (!line.productId) continue;
            const tiers = productTiers.get(line.productId);
            if (!tiers || tiers.length === 0) continue;
            const qty = pooledQty.get(line.productId) ?? line.quantity;
            let best: number | null = null;
            for (const t of tiers) {
              if (qty >= t.minQty && (best === null || t.price < best)) best = t.price;
            }
            if (best !== null && best < line.unitPrice) {
              line.unitPrice = best;
            }
          }
        }

        // Calculate totals
        const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

        // Validate and apply coupon if provided
        let discountAmount = 0;
        let couponId: string | undefined;
        let couponRecord: any = null;

        if (dto.couponCode) {
          const coupon = await this.discountRepository.findByCode(dto.couponCode);
          if (!coupon) {
            throw new BadRequestException('Invalid coupon code');
          }

          const validation = await this.discountRepository.findByCode(dto.couponCode);
          if (!validation) {
            throw new BadRequestException('Invalid coupon code');
          }

          const now = new Date();
          if (!coupon.isActive) {
            throw new BadRequestException('This coupon is no longer active');
          }
          if (coupon.startsAt && now < coupon.startsAt) {
            throw new BadRequestException('This coupon is not yet active');
          }
          if (coupon.expiresAt && now > coupon.expiresAt) {
            throw new BadRequestException('This coupon has expired');
          }
          if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
            throw new BadRequestException('This coupon has reached its usage limit');
          }
          if (userId && coupon.perUserLimit !== null) {
            const userUsage = await this.discountRepository.countUserCouponUsage(userId, coupon.id);
            if (userUsage >= coupon.perUserLimit) {
              throw new BadRequestException('You have already used this coupon the maximum number of times');
            }
          }
          if (coupon.minOrderAmount !== null && subtotal < coupon.minOrderAmount / 100) {
            throw new BadRequestException(`Minimum order amount is NPR ${(coupon.minOrderAmount / 100).toLocaleString()}`);
          }

          const hasProductFilter = coupon.productIds && coupon.productIds.length > 0;
          const hasCategoryFilter = coupon.categoryIds && coupon.categoryIds.length > 0;
          const hasBrandFilter = coupon.brandIds && coupon.brandIds.length > 0;
          const hasAnyFilter = hasProductFilter || hasCategoryFilter || hasBrandFilter;

          let applicableSubtotal = subtotal;

          if (hasAnyFilter) {
            const filterLogic = coupon.filterLogic || 'and';
            const applicableItems = orderItems.filter(item => {
              const matchesProduct = !hasProductFilter || coupon.productIds!.includes(item.productId);
              const matchesCategory = !hasCategoryFilter || (item.categoryId && coupon.categoryIds!.includes(item.categoryId));
              const matchesBrand = !hasBrandFilter || (item.brandId && coupon.brandIds!.includes(item.brandId));

              if (filterLogic === 'and') {
                return matchesProduct && matchesCategory && matchesBrand;
              } else {
                return matchesProduct || matchesCategory || matchesBrand;
              }
            });

            if (applicableItems.length === 0) {
              throw new BadRequestException('This coupon is not applicable to any items in your cart');
            }

            applicableSubtotal = applicableItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
          }

          // Calculate discount
          switch (coupon.type) {
            case 'fixed':
              discountAmount = Math.min(coupon.value / 100, applicableSubtotal);
              break;
            case 'percentage':
              discountAmount = Math.floor((applicableSubtotal * coupon.value) / 100);
              if (coupon.maxDiscountAmount !== null) {
                discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount / 100);
              }
              break;
            case 'free_shipping':
              discountAmount = 0;
              break;
          }

          couponId = coupon.id;
          couponRecord = coupon;
        }

        // Per-item discounts and the manual order-level discount stack on
        // top of any coupon discount; the manual discount is capped so the
        // total can never go below the delivery charge.
        const itemDiscountTotal = orderItems.reduce((sum, item) => sum + item.discountAmount, 0);
        const manualDiscount = Math.max(
          0,
          Math.min(dto.manualDiscount || 0, subtotal - discountAmount - itemDiscountTotal),
        );
        discountAmount += itemDiscountTotal + manualDiscount;

        // Calculate delivery charge
        const deliveryCharge = dto.deliveryCharge || 0;
        const isFreeShipping = dto.couponCode && couponRecord?.type === 'free_shipping';
        const finalDeliveryCharge = isFreeShipping ? 0 : deliveryCharge;

        const totalAmount = subtotal - discountAmount + finalDeliveryCharge;

        // Generate order ID
        const orderId = `ORD-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

        // Create order
        const order = await this.orderRepository.createOrder({
          orderId,
          userId,
          subtotal,
          discountAmount,
          deliveryCharge: finalDeliveryCharge,
          totalAmount,
          paymentMethod: dto.paymentMethod,
          customerName: dto.customerName,
          customerEmail: dto.customerEmail,
          customerPhone: dto.customerPhone,
          shippingAddress: dto.shippingAddress,
          billingAddress: dto.billingAddress,
          landmark: dto.landmark,
          notes: dto.notes,
          couponId,
          courierProvider: dto.courierProvider,
          estimatedDeliveryDays: dto.estimatedDeliveryDays,
          district: dto.district,
          parcelWeightKg: dto.parcelWeightKg,
          deliveryType: dto.deliveryType,
          source: dto.source,
        }, trx);

        // Record coupon usage if a coupon was applied
        if (couponId && couponRecord) {
          await this.discountRepository.createOrderCoupon({
            orderId: order.id,
            couponId,
            couponCode: couponRecord.code,
            discountAmount,
          }, trx);
          await this.discountRepository.incrementUsageCount(couponId, trx);
        }

        // Create order items and decrement stock
        for (const item of orderItems) {
          await this.orderRepository.createOrderItem({
            orderId: order.id,
            variantId: item.variantId as string,
            productName: item.productName,
            variantName: item.variantName,
            sku: item.sku,
            imageKey: item.imageKey,
            attributes: item.attributes,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.unitPrice * item.quantity,
            discountAmount: item.discountAmount,
            totalAmount: item.unitPrice * item.quantity - item.discountAmount,
          }, trx);

          // Decrement stock (custom items have no variant to decrement)
          if (item.variantId) {
            await this.variantRepository.adjustStock(
              item.variantId,
              -item.quantity,
              orderId,
              `Order ${orderId}`,
              undefined,
              trx,
            );
          }
        }

        // Return order with items
        const createdItems = await this.orderRepository.findOrderItems(order.id, trx);
        return {
          ...order,
          items: createdItems,
        };
      });
    } catch (error) {
      this.logger.error(`Failed to create order: ${error.message}`, error.stack);
      throw error;
    }
  }

  /** Dashboard create-form helper: past-order history for a phone number. */
  async getCustomerLookup(phone: string) {
    if (!phone || phone.replace(/\D/g, '').length < 7) {
      return { found: false };
    }
    const result = await this.orderRepository.findCustomerByPhone(phone);
    return result ?? { found: false };
  }

  async getOrderById(id: string) {
    const order = await this.orderRepository.findOrderById(id);
    if (!order) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }

    const items = await this.orderRepository.findOrderItems(order.id);
    const orderCoupons = await this.orderRepository.findOrderCoupons(order.id);
    return {
      ...order,
      items,
      orderCoupons,
    };
  }

  async getOrderByOrderId(orderId: string) {
    const order = await this.orderRepository.findOrderByOrderId(orderId);
    if (!order) {
      throw new NotFoundException(`Order with id "${orderId}" not found`);
    }

    const items = await this.orderRepository.findOrderItems(order.id);
    const orderCoupons = await this.orderRepository.findOrderCoupons(order.id);
    return {
      ...order,
      items,
      orderCoupons,
    };
  }

  async getUserOrders(userId: string, page: number = 1, limit: number = 10) {
    // Claim guest orders (Step 133): orders placed as guest with the
    // same email or phone as this account become theirs on sign-in.
    try {
      const [account] = await this.db
        .select()
        .from(schema.user)
        .where(eq(schema.user.id, userId))
        .limit(1);
      if (account) {
        const digits = (account.phone || '').replace(/\D/g, '').slice(-10);
        await this.db
          .update(schema.orders)
          .set({ userId })
          .where(
            and(
              isNull(schema.orders.userId),
              or(
                sql`lower(${schema.orders.customerEmail}) = ${account.email.toLowerCase()}`,
                digits
                  ? sql`right(regexp_replace(coalesce(${schema.orders.customerPhone}, ''), '\D', '', 'g'), 10) = ${digits}`
                  : sql`false`,
              ),
            ),
          );
      }
    } catch (err) {
      this.logger.warn(`Guest order claim failed for ${userId}: ${err}`);
    }
    return this.orderRepository.findOrdersByUserId(userId, page, limit);
  }

  async getAllOrders(page: number = 1, limit: number = 10, filters?: {
    status?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    sort?: string;
    source?: string;
  }) {
    return this.orderRepository.findAllOrders(page, limit, filters);
  }


  /**
   * Dashboard order edit: replaces the order's items, reconciles variant
   * stock by delta, and recomputes totals. Any coupon/manual discount the
   * order already carries is preserved as a fixed amount (it cannot be
   * re-derived — the coupon may have expired or hit its usage limit since);
   * per-item discounts are recomputed from the submitted lines.
   */
  async updateAdminOrder(id: string, dto: {
    items: { variantId?: string; quantity: number; priceAtAdd: number; customName?: string; discountType?: string; discountValue?: number }[];
    paymentMethod: string;
    paymentStatus?: string;
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    shippingAddress: string;
    landmark?: string;
    notes?: string;
    deliveryCharge?: number;
    district?: string;
  }) {
    const existing = await this.orderRepository.findOrderById(id);
    if (!existing) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }
    if (existing.status === 'cancelled') {
      throw new BadRequestException('Cancelled orders cannot be edited');
    }
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('An order needs at least one item');
    }

    // Payment status goes through the guarded updater first, so a gateway
    // restriction aborts the edit before anything else changes.
    if (dto.paymentStatus) {
      const target = dto.paymentStatus === 'paid' ? 'completed' : 'pending';
      if (target !== existing.paymentStatus) {
        await this.updatePaymentStatus(id, dto.paymentStatus);
      }
    }

    await this.db.transaction(async (tx) => {
      const trx = tx as unknown as NodePgDatabase<typeof schema>;

      const oldItems = await this.orderRepository.findOrderItems(existing.id, trx);
      const oldQtyByVariant = new Map<string, number>();
      let oldItemDiscountTotal = 0;
      for (const item of oldItems) {
        oldItemDiscountTotal += Number((item as any).discountAmount || 0);
        if (item.variantId) {
          oldQtyByVariant.set(item.variantId, (oldQtyByVariant.get(item.variantId) || 0) + item.quantity);
        }
      }

      // Build the replacement lines (same rules as order creation).
      const newItems: {
        variantId: string | null;
        discountAmount: number;
        productName: string;
        quantity: number;
        unitPrice: number;
        sku: string | null;
        imageKey: string | null;
        variantName: string;
        attributes: { attributeName: string; attributeValue: string }[];
      }[] = [];

      for (const item of dto.items) {
        const lineGross = item.priceAtAdd * item.quantity;
        const lineDiscount =
          item.discountType === 'percent'
            ? Math.floor((lineGross * Math.min(item.discountValue || 0, 100)) / 100)
            : Math.min(item.discountValue || 0, lineGross);

        if (item.customName && item.customName.trim()) {
          newItems.push({
            variantId: null,
            discountAmount: lineDiscount,
            productName: item.customName.trim(),
            quantity: item.quantity,
            unitPrice: item.priceAtAdd,
            sku: null,
            imageKey: null,
            variantName: '',
            attributes: [],
          });
          continue;
        }

        if (!item.variantId) {
          throw new BadRequestException('Each item needs a variantId or a customName');
        }

        const variant = await this.variantRepository.findVariantById(item.variantId, trx);
        if (!variant) {
          throw new NotFoundException(`Variant "${item.variantId}" not found`);
        }

        // Stock available to this order = shelf stock + what the order
        // already holds for this variant.
        const alreadyHeld = oldQtyByVariant.get(item.variantId) || 0;
        const wantedTotal = newItems
          .filter((l) => l.variantId === item.variantId)
          .reduce((sum, l) => sum + l.quantity, 0) + item.quantity;
        if (!variant.allowBackorder && variant.stockQuantity + alreadyHeld < wantedTotal) {
          throw new BadRequestException(
            `Insufficient stock for variant "${variant.sku || variant.id}". Available: ${variant.stockQuantity + alreadyHeld}`,
          );
        }

        const product = await this.variantRepository.findProductByVariantId(item.variantId, trx);
        const variantAttributes = variant.attributes || [];
        const variantName = variantAttributes.length > 0
          ? variantAttributes.map(a => `${a.attributeName}: ${a.attributeValue}`).join(', ')
          : (variant.sku || `SKU-${item.variantId.slice(0, 8)}`);
        const primaryImage = variant.images?.find(img => img.isPrimary) || variant.images?.[0];

        newItems.push({
          variantId: item.variantId,
          discountAmount: lineDiscount,
          productName: product?.name || 'Unknown Product',
          quantity: item.quantity,
          unitPrice: item.priceAtAdd,
          sku: variant.sku || null,
          imageKey: primaryImage?.imageKey || null,
          variantName,
          attributes: variantAttributes.map(a => ({
            attributeName: a.attributeName,
            attributeValue: a.attributeValue,
          })),
        });
      }

      // Reconcile stock per variant by delta.
      const newQtyByVariant = new Map<string, number>();
      for (const item of newItems) {
        if (item.variantId) {
          newQtyByVariant.set(item.variantId, (newQtyByVariant.get(item.variantId) || 0) + item.quantity);
        }
      }
      const allVariants = new Set([...oldQtyByVariant.keys(), ...newQtyByVariant.keys()]);
      for (const variantId of allVariants) {
        const delta = (newQtyByVariant.get(variantId) || 0) - (oldQtyByVariant.get(variantId) || 0);
        if (delta !== 0) {
          await this.variantRepository.adjustStock(
            variantId,
            -delta,
            existing.orderId,
            `Order ${existing.orderId} edited`,
            undefined,
            trx,
          );
        }
      }

      // Totals: the order's existing coupon/manual discount is preserved as
      // a fixed amount; item discounts come from the new lines.
      const subtotal = newItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const itemDiscountTotal = newItems.reduce((sum, item) => sum + item.discountAmount, 0);
      const preservedDiscount = Math.max(0, Number(existing.discountAmount || 0) - oldItemDiscountTotal);
      const discountAmount = Math.min(subtotal, preservedDiscount + itemDiscountTotal);
      const deliveryCharge = dto.deliveryCharge ?? Number(existing.deliveryCharge || 0);
      const totalAmount = subtotal - discountAmount + deliveryCharge;

      // Replace the item rows.
      await trx.delete(schema.orderItems).where(eq(schema.orderItems.orderId, existing.id));
      for (const item of newItems) {
        await this.orderRepository.createOrderItem({
          orderId: existing.id,
          variantId: item.variantId as string,
          productName: item.productName,
          variantName: item.variantName,
          sku: item.sku,
          imageKey: item.imageKey,
          attributes: item.attributes,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.unitPrice * item.quantity,
          discountAmount: item.discountAmount,
          totalAmount: item.unitPrice * item.quantity - item.discountAmount,
        }, trx);
      }

      await trx
        .update(schema.orders)
        .set({
          customerName: dto.customerName,
          customerEmail: dto.customerEmail || null,
          customerPhone: dto.customerPhone,
          shippingAddress: dto.shippingAddress,
          landmark: dto.landmark,
          district: dto.district,
          notes: dto.notes,
          paymentMethod: dto.paymentMethod as 'cod' | 'khalti' | 'stripe' | 'cash',
          deliveryCharge,
          subtotal,
          discountAmount,
          totalAmount,
          updatedAt: new Date(),
        })
        .where(eq(schema.orders.id, existing.id));
    });

    return this.getOrderById(id);
  }

  async updateOrderStatus(id: string, status: string) {
    const order = await this.orderRepository.findOrderById(id);
    if (!order) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }

    const wasCancelled = order.status === 'cancelled';
    const willBeCancelled = status === 'cancelled';

    // Any other transition leaves stock untouched.
    if (wasCancelled === willBeCancelled) {
      return this.orderRepository.updateOrderStatus(id, status);
    }

    // Crossing the cancelled boundary moves stock: cancelling returns the
    // reserved units to the shelf; re-opening a cancelled order reserves
    // them again (and fails if they are no longer available).
    return await this.db.transaction(async (tx) => {
      const trx = tx as unknown as NodePgDatabase<typeof schema>;

      const items = await this.orderRepository.findOrderItems(order.id, trx);
      for (const item of items) {
        if (!item.variantId) continue;
        if (willBeCancelled) {
          await this.variantRepository.adjustStock(
            item.variantId,
            item.quantity,
            order.orderId,
            `Order ${order.orderId} cancelled - stock restored`,
            undefined,
            trx,
          );
        } else {
          const variant = await this.variantRepository.findVariantById(item.variantId, trx);
          if (variant && !variant.allowBackorder && variant.stockQuantity < item.quantity) {
            throw new BadRequestException(
              `Insufficient stock to re-open this order for variant "${variant.sku || variant.id}". Available: ${variant.stockQuantity}`,
            );
          }
          await this.variantRepository.adjustStock(
            item.variantId,
            -item.quantity,
            order.orderId,
            `Order ${order.orderId} re-opened - stock reserved`,
            undefined,
            trx,
          );
        }
      }

      const [updated] = await trx
        .update(schema.orders)
        .set({ status: status as any, updatedAt: new Date() })
        .where(eq(schema.orders.id, order.id))
        .returning();

      return updated;
    });
  }

  async updatePaymentStatus(id: string, paymentStatus: string, transactionId?: string) {
    const order = await this.orderRepository.findOrderById(id);
    if (!order) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }

    const isGatewayManagedMethod = !!order.paymentMethod && order.paymentMethod !== 'cod';
    if (isGatewayManagedMethod && ['completed', 'pending'].includes(paymentStatus)) {
      throw new BadRequestException(
        `Payment status for online payments is managed by the gateway. Only failed, expired, cancelled or refunded can be set manually for "${order.paymentMethod}".`,
      );
    }

    return this.orderRepository.updatePaymentStatus(id, paymentStatus, transactionId);
  }

  async deleteOrder(id: string) {
    const order = await this.orderRepository.findOrderById(id);
    if (!order) {
      throw new NotFoundException(`Order with id "${id}" not found`);
    }

    // Deleting a live order must return its reserved stock first (a
    // cancelled order already returned it when it was cancelled).
    if (order.status !== 'cancelled') {
      await this.db.transaction(async (tx) => {
        const trx = tx as unknown as NodePgDatabase<typeof schema>;
        const items = await this.orderRepository.findOrderItems(order.id, trx);
        for (const item of items) {
          if (!item.variantId) continue;
          await this.variantRepository.adjustStock(
            item.variantId,
            item.quantity,
            order.orderId,
            `Order ${order.orderId} deleted - stock restored`,
            undefined,
            trx,
          );
        }
      });
    }

    return this.orderRepository.deleteOrder(id);
  }

  async cancelOrder(orderId: string, userId?: string) {
    const order = await this.orderRepository.findOrderByOrderId(orderId);
    if (!order) {
      throw new NotFoundException(`Order "${orderId}" not found`);
    }

    if (userId && order.userId && order.userId !== userId) {
      throw new BadRequestException('You are not authorized to cancel this order');
    }

    if (order.status === 'cancelled') {
      return order;
    }

    return await this.db.transaction(async (tx) => {
      const trx = tx as unknown as NodePgDatabase<typeof schema>;

      const items = await this.orderRepository.findOrderItems(order.id, trx);
      for (const item of items) {
        if (item.variantId) {
          await this.variantRepository.adjustStock(
            item.variantId,
            item.quantity,
            orderId,
            `Order ${orderId} cancelled - stock restored`,
            undefined,
            trx,
          );
        }
      }

      const [updated] = await trx
        .update(schema.orders)
        .set({
          status: 'cancelled',
          paymentStatus: 'cancelled',
          updatedAt: new Date(),
        })
        .where(eq(schema.orders.id, order.id))
        .returning();

      this.logger.log(`Order ${orderId} cancelled, stock restored for ${items.length} items`);

      return updated;
    });
  }

  async getOrderStats() {
    return this.orderRepository.getOrderStats();
  }

  private resolveDistrict(
    district: string | null | undefined,
    shippingAddress: string | null | undefined,
  ): string | null {
    if (district && district.trim()) {
      return district.trim();
    }

    if (!shippingAddress) return null;

    // Address format: "street, localLevel, district, province, country"
    const parts = shippingAddress
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    return parts[2] || null;
  }

  async sendToCourier(orderId: string) {
    const order = await this.orderRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException(`Order with id "${orderId}" not found`);
    }

    // Idempotent: if a consignment already exists, return it without
    // creating a duplicate Pathao order.
    if (order.courierConsignmentId) {
      return {
        consignmentId: order.courierConsignmentId,
        deliveryFee: order.deliveryCharge ?? 0,
        status: order.status,
        trackingUrl: order.courierTrackingUrl ?? null,
        order,
        alreadySent: true,
      };
    }

    if (!order.courierProvider) {
      throw new BadRequestException('Order has no courier provider configured.');
    }

    const district = this.resolveDistrict(order.district, order.shippingAddress);
    if (!district) {
      throw new BadRequestException('Order has no shipping district to resolve a courier zone.');
    }

    const items = await this.orderRepository.findOrderItems(order.id);
    const itemQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    const itemWeight = order.parcelWeightKg ?? 1;
    const amountToCollect = order.paymentMethod === 'cod' ? order.totalAmount : 0;

    try {
      const result = await this.courierService.createShipment({
        provider: order.courierProvider,
        district,
        orderId: order.orderId,
        recipientName: order.customerName || 'Customer',
        recipientPhone: order.customerPhone || '',
        recipientAddress: order.shippingAddress || '',
        itemWeight,
        itemQuantity,
        amountToCollect,
        deliveryType: order.deliveryType ?? 'normal',
      });

      const nextStatus =
        order.status === 'pending' || order.status === 'confirmed'
          ? 'processing'
          : order.status;

      const trackingUrl = await this.courierService.buildTrackingUrl(
        result.consignmentId,
        order.customerPhone,
      );

      const updated = await this.orderRepository.updateCourierConsignment(order.id, {
        courierConsignmentId: result.consignmentId,
        deliveryType: order.deliveryType ?? 'normal',
        status: nextStatus,
        courierTrackingUrl: trackingUrl,
        courierStatus: result.status,
      });

      return {
        consignmentId: result.consignmentId,
        deliveryFee: result.deliveryFee,
        status: result.status,
        trackingUrl,
        order: updated,
        alreadySent: false,
      };
    } catch (error) {
      this.logger.error(`Failed to send order ${orderId} to courier: ${error.message}`);
      throw error;
    }
  }

  /**
   * Sequentially dispatch many eligible orders to the configured courier by
   * reusing the per-order `sendToCourier` flow. This keeps the adapter's
   * built-in request queue in control of Pathao rate limits and writes back
   * per-order consignment data exactly like the single-order endpoint.
   *
   * Only orders that still have no consignment are actually sent; already-sent
   * orders are reported as `skipped`, and any per-order failure is captured
   * without aborting the rest.
   */
  async bulkSendToCourier(orderIds: string[]) {
    const results: Array<{
      id: string;
      orderId: string | null;
      success: boolean;
      alreadySent?: boolean;
      consignmentId?: string | null;
      trackingUrl?: string | null;
      status?: string | null;
      error?: string | null;
    }> = [];

    let sent = 0;
    let skipped = 0;
    let failed = 0;

    for (const id of orderIds) {
      try {
        const result = await this.sendToCourier(id);
        const alreadySent = result.alreadySent === true;

        results.push({
          id,
          orderId: result.order?.orderId ?? null,
          success: true,
          alreadySent,
          consignmentId: result.consignmentId,
          trackingUrl: result.trackingUrl,
          status: result.status,
        });

        if (alreadySent) {
          skipped += 1;
        } else {
          sent += 1;
        }
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : 'Failed to send order to courier';
        results.push({
          id,
          orderId: null,
          success: false,
          error: message,
        });
        failed += 1;
      }
    }

    return {
      results,
      summary: {
        total: orderIds.length,
        sent,
        skipped,
        failed,
      },
    };
  }

  /**
   * Apply a Pathao status (event or slug) to an order, rank-aware and with COD
   * payment completion on delivery. Shared by the webhook receiver and the
   * manual sync button so both behave identically.
   */
  private async applyCourierStatus(
    orderId: string,
    pathaoSlug: string | null | undefined,
    meta?: { collectedAmount?: number },
  ) {
    const order = await this.orderRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException(`Order with id "${orderId}" not found`);
    }

    const target = mapPathaoEventToOrderStatus(pathaoSlug, order.status);

    const updateData: {
      courierConsignmentId: string;
      courierStatus: string | null;
      status?: string;
    } = {
      courierConsignmentId: order.courierConsignmentId!,
      courierStatus: pathaoSlug ?? null,
    };
    if (target) {
      updateData.status = target;
    }

    const updated = await this.orderRepository.updateCourierConsignment(order.id, updateData);

    if (decidePaymentOnDelivered(order, pathaoSlug)) {
      await this.orderRepository.updatePaymentStatus(order.id, 'completed');
      updated.paymentStatus = 'completed';
    }

    this.logger.log(
      `Applied courier status "${pathaoSlug}" to order ${order.orderId} -> ${target ?? order.status}` +
        (meta?.collectedAmount != null ? ` (collected ${meta.collectedAmount})` : ''),
    );

    return updated;
  }

  /**
   * Manually sync an order's status from Pathao's order-info endpoint.
   */
  async syncCourierStatus(orderId: string) {
    const order = await this.orderRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException(`Order with id "${orderId}" not found`);
    }
    if (!order.courierConsignmentId) {
      throw new BadRequestException('Order has not been sent to courier yet.');
    }

    const info = await this.courierService.getShipmentStatus(order.courierConsignmentId);
    const slug = info.orderStatusSlug || info.orderStatus || null;
    return this.applyCourierStatus(order.id, slug, {
      collectedAmount: undefined,
    });
  }

  /**
   * Webhook entry-point: apply a Pathao status to an order looked up by its
   * consignment id.
   */
  async applyCourierStatusByConsignment(
    consignmentId: string,
    pathaoSlug: string | null | undefined,
    meta?: { collectedAmount?: number },
  ) {
    const order = await this.orderRepository.findOrderByConsignmentId(consignmentId);
    if (!order) {
      this.logger.warn(`Courier webhook for unknown consignment ${consignmentId}`);
      return null;
    }
    return this.applyCourierStatus(order.id, pathaoSlug, meta);
  }
}
