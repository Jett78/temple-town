import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB_CONNECTION } from '../../db/db.module';
import * as schema from '../../db/schema';
import { eq, sql, desc, asc, and, count, inArray, or } from 'drizzle-orm';

@Injectable()
export class OrderRepository {
  constructor(
    @Inject(DB_CONNECTION)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async createOrder(
    data: {
      orderId: string;
      userId: string;
      subtotal: number;
      discountAmount?: number;
      deliveryCharge?: number;
      taxAmount?: number;
      totalAmount: number;
      currency?: string;
      status?: string;
      paymentMethod?: string;
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
      shippingAddress?: string;
      billingAddress?: string;
      landmark?: string;
      notes?: string;
      metadata?: string;
      couponId?: string;
      courierProvider?: string;
      estimatedDeliveryDays?: number;
      district?: string;
      parcelWeightKg?: number;
      deliveryType?: string;
      source?: string;
    },
    tx?: NodePgDatabase<typeof schema>,
  ) {
    const db = tx ?? this.db;
    
    const isPosOrder = data.source === 'pos';
    const isPosPaymentMethod = ['cash', 'cod'].includes(data.paymentMethod || '');
    
    const [order] = await db
      .insert(schema.orders)
      .values({
        orderId: data.orderId,
        userId: data.userId,
        subtotal: data.subtotal,
        discountAmount: data.discountAmount ?? 0,
        deliveryCharge: data.deliveryCharge ?? 0,
        taxAmount: data.taxAmount ?? 0,
        totalAmount: data.totalAmount,
        currency: data.currency ?? 'NPR',
        status: (data.status as any) ?? (isPosOrder ? 'delivered' : 'pending'),
        paymentStatus: (isPosOrder && isPosPaymentMethod) ? 'completed' : 'pending',
        paymentMethod: (data.paymentMethod as any) ?? null,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        shippingAddress: data.shippingAddress,
        billingAddress: data.billingAddress,
        landmark: data.landmark,
        notes: data.notes,
        metadata: data.metadata,
        source: data.source ?? 'web',
        couponId: data.couponId ?? null,
        courierProvider: data.courierProvider ?? null,
        estimatedDeliveryDays: data.estimatedDeliveryDays ?? null,
        district: data.district ?? null,
        parcelWeightKg: data.parcelWeightKg ?? null,
        deliveryType: data.deliveryType ?? null,
      })
      .returning();

    return order;
  }

  async createOrderItem(
    data: {
      orderId: string;
      variantId: string | null;
      productName: string;
      variantName?: string;
      quantity: number;
      unitPrice: number;
      totalAmount: number;
      subtotal?: number;
      discountAmount?: number;
      sku?: string | null;
      imageKey?: string | null;
      attributes?: { attributeName: string; attributeValue: string }[] | null;
    },
    tx?: NodePgDatabase<typeof schema>,
  ) {
    const db = tx ?? this.db;
    const [item] = await db
      .insert(schema.orderItems)
      .values({
        orderId: data.orderId,
        variantId: data.variantId,
        productName: data.productName,
        variantName: data.variantName,
        quantity: data.quantity,
        unitPrice: data.unitPrice,
        subtotal: data.subtotal ?? data.totalAmount,
        discountAmount: data.discountAmount ?? 0,
        totalAmount: data.totalAmount,
        sku: data.sku,
        imageKey: data.imageKey,
        attributes: data.attributes,
      })
      .returning();

    return item;
  }

  /**
   * Order-history lookup for a phone number, used by the dashboard create
   * form: past-order counts plus the most recent order's details. Matching
   * is on the last 10 digits so +977 / 0 prefixes and spacing don't matter.
   */
  async findCustomerByPhone(phone: string) {
    const digits = phone.replace(/\D/g, '');
    const last10 = digits.slice(-10);
    if (last10.length < 7) return null;

    const rows = await this.db
      .select()
      .from(schema.orders)
      .where(
        sql`right(regexp_replace(coalesce(${schema.orders.customerPhone}, ''), '[^0-9]', '', 'g'), 10) = ${last10}`,
      )
      .orderBy(desc(schema.orders.createdAt));

    if (rows.length === 0) return null;

    const delivered = rows.filter((o) => o.status === 'delivered').length;
    const cancelled = rows.filter((o) => o.status === 'cancelled').length;
    const latest = rows[0];
    const earliest = rows[rows.length - 1];

    return {
      found: true,
      phone: latest.customerPhone,
      name: latest.customerName,
      email: latest.customerEmail,
      shippingAddress: latest.shippingAddress,
      district: latest.district,
      landmark: latest.landmark,
      totalOrders: rows.length,
      deliveredOrders: delivered,
      cancelledOrders: cancelled,
      successRate: Math.round((delivered / rows.length) * 100),
      customerSince: earliest.createdAt,
      lastOrderAt: latest.createdAt,
    };
  }

  async findOrderById(id: string) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, id));

    return order || null;
  }

  async findOrderByOrderId(orderId: string) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.orderId, orderId));

    return order || null;
  }

  async findOrderCoupons(orderId: string) {
    const records = await this.db
      .select()
      .from(schema.orderCoupons)
      .where(eq(schema.orderCoupons.orderId, orderId));

    return records;
  }

  async findOrderItems(orderId: string, tx?: NodePgDatabase<typeof schema>) {
    const db = tx ?? this.db;
    const rows = await db
      .select({
        item: schema.orderItems,
        product: {
          id: schema.products.id,
          name: schema.products.name,
          slug: schema.products.slug,
        },
        variant: {
          id: schema.productVariants.id,
          sku: schema.productVariants.sku,
        },
      })
      .from(schema.orderItems)
      .leftJoin(schema.productVariants, eq(schema.orderItems.variantId, schema.productVariants.id))
      .leftJoin(schema.products, eq(schema.productVariants.productId, schema.products.id))
      .where(eq(schema.orderItems.orderId, orderId));

    const variantIds = rows.filter((r) => r.variant?.id).map((r) => r.variant!.id);
    const productIds = rows.filter((r) => r.product?.id).map((r) => r.product!.id);

    const attributes = variantIds.length
      ? await db
          .select()
          .from(schema.variantAttributes)
          .where(inArray(schema.variantAttributes.variantId, variantIds))
          .orderBy(schema.variantAttributes.sortOrder)
      : [];

    const images = variantIds.length || productIds.length
      ? await db
          .select()
          .from(schema.productImages)
          .where(
            or(
              inArray(schema.productImages.variantId, variantIds),
              inArray(schema.productImages.productId, productIds),
            ),
          )
          .orderBy(schema.productImages.sortOrder)
      : [];

    const attributesByVariant = new Map<string, typeof attributes>();
    for (const attr of attributes) {
      const list = attributesByVariant.get(attr.variantId) || [];
      list.push(attr);
      attributesByVariant.set(attr.variantId, list);
    }

    const imagesByVariant = new Map<string, typeof images>();
    const imagesByProduct = new Map<string, typeof images>();
    for (const img of images) {
      if (img.variantId) {
        const list = imagesByVariant.get(img.variantId) || [];
        list.push(img);
        imagesByVariant.set(img.variantId, list);
      }
      if (img.productId) {
        const list = imagesByProduct.get(img.productId) || [];
        list.push(img);
        imagesByProduct.set(img.productId, list);
      }
    }

    return rows.map((row) => {
      let imageKey: string | null = null;
      let attributes: { attributeName: string; attributeValue: string }[] = [];

      if (row.item.imageKey) {
        imageKey = row.item.imageKey;
      } else if (row.variant?.id) {
        const variantImages = imagesByVariant.get(row.variant.id) || [];
        const imageRow =
          variantImages.find((i) => i.isPrimary) ||
          variantImages[0] ||
          (row.product?.id ? (imagesByProduct.get(row.product.id) || []).find((i) => i.isPrimary) : null) ||
          (row.product?.id ? (imagesByProduct.get(row.product.id) || [])[0] : null) ||
          null;
        imageKey = imageRow?.imageKey || null;
      } else if (row.product?.id) {
        const productImages = imagesByProduct.get(row.product.id) || [];
        const imageRow = productImages.find((i) => i.isPrimary) || productImages[0] || null;
        imageKey = imageRow?.imageKey || null;
      }

      if (row.item.attributes && Array.isArray(row.item.attributes)) {
        attributes = row.item.attributes;
      } else if (row.variant?.id) {
        attributes = (attributesByVariant.get(row.variant.id) || []).map((a) => ({
          attributeName: a.attributeName,
          attributeValue: a.attributeValue,
        }));
      }

      return {
        id: row.item.id,
        orderId: row.item.orderId,
        variantId: row.item.variantId,
        productName: row.item.productName,
        variantName: row.item.variantName,
        quantity: row.item.quantity,
        unitPrice: row.item.unitPrice,
        totalAmount: row.item.totalAmount,
        sku: row.item.sku,
        image: imageKey ? this.buildImageUrl(imageKey) : null,
        attributes,
        product: row.product ? {
          id: row.product.id,
          name: row.product.name,
          slug: row.product.slug,
        } : null,
        variant: row.variant ? {
          id: row.variant.id,
          sku: row.variant.sku,
        } : null,
      };
    });
  }

  private buildImageUrl(key: string): string {
    const cloudfrontUrl = process.env.AWS_CLOUDFRONT_URL || '';
    const bucketName = process.env.S3_BUCKET_NAME || '';
    const region = process.env.AWS_REGION || 'ap-south-1';

    if (cloudfrontUrl) {
      return `https://${cloudfrontUrl}/${key}`;
    }
    return `https://${bucketName}.s3.${region}.amazonaws.com/${key}`;
  }

  async deleteOrder(id: string) {
    await this.db.delete(schema.orderItems).where(eq(schema.orderItems.orderId, id));
    const [deleted] = await this.db
      .delete(schema.orders)
      .where(eq(schema.orders.id, id))
      .returning();
    return deleted;
  }

  async findOrdersByUserId(userId: string, page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const orders = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.userId, userId))
      .orderBy(desc(schema.orders.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ totalCount }] = await this.db
      .select({ totalCount: count() })
      .from(schema.orders)
      .where(eq(schema.orders.userId, userId));

    return {
      orders,
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
    };
  }

  async findAllOrders(page: number = 1, limit: number = 10, filters?: {
    status?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    sort?: string;
    source?: string;
  }) {
    const offset = (page - 1) * limit;
    const conditions: any[] = [];

    if (filters?.status) {
      conditions.push(eq(schema.orders.status, filters.status as any));
    }
    if (filters?.paymentMethod) {
      conditions.push(eq(schema.orders.paymentMethod, filters.paymentMethod as any));
    }
    if (filters?.paymentStatus) {
      conditions.push(eq(schema.orders.paymentStatus, filters.paymentStatus as any));
    }
    if (filters?.source) {
      conditions.push(eq(schema.orders.source, filters.source));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const orderBy =
      filters?.sort === 'asc'
        ? asc(schema.orders.createdAt)
        : desc(schema.orders.createdAt);

    const orders = await this.db
      .select()
      .from(schema.orders)
      .where(whereClause)
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    const [{ totalCount }] = await this.db
      .select({ totalCount: count() })
      .from(schema.orders)
      .where(whereClause);

    return {
      orders,
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
    };
  }

  async updateOrderStatus(id: string, status: string) {
    const [updated] = await this.db
      .update(schema.orders)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(schema.orders.id, id))
      .returning();

    return updated;
  }

  async updatePaymentStatus(id: string, paymentStatus: string, transactionId?: string) {
    const updateData: any = { paymentStatus: paymentStatus as any, updatedAt: new Date() };
    if (transactionId) {
      updateData.transactionId = transactionId;
    }

    const [updated] = await this.db
      .update(schema.orders)
      .set(updateData)
      .where(eq(schema.orders.id, id))
      .returning();

    return updated;
  }

  async updateCourierConsignment(
    id: string,
    data: {
      courierConsignmentId: string;
      deliveryType?: string | null;
      status?: string;
      courierTrackingUrl?: string | null;
      courierStatus?: string | null;
    },
  ) {
    const updateData: any = {
      courierConsignmentId: data.courierConsignmentId,
      updatedAt: new Date(),
    };
    if (data.deliveryType !== undefined) {
      updateData.deliveryType = data.deliveryType;
    }
    if (data.status !== undefined) {
      updateData.status = data.status as any;
    }
    if (data.courierTrackingUrl !== undefined) {
      updateData.courierTrackingUrl = data.courierTrackingUrl;
    }
    if (data.courierStatus !== undefined) {
      updateData.courierStatus = data.courierStatus;
    }

    const [updated] = await this.db
      .update(schema.orders)
      .set(updateData)
      .where(eq(schema.orders.id, id))
      .returning();

    return updated;
  }

  async findOrderByConsignmentId(consignmentId: string) {
    const [order] = await this.db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.courierConsignmentId, consignmentId))
      .limit(1);

    return order || null;
  }

  async getOrderStats() {
    // Total Orders counts EVERY order (Step 72) — it previously counted
    // only paid orders, so COD orders vanished from the card until their
    // payment was marked completed. Revenue stays paid-only, per Jeet.
    const [revenueStats] = await this.db
      .select({
        totalRevenue: sql<number>`coalesce(sum(${schema.orders.totalAmount}), 0)`,
      })
      .from(schema.orders)
      .where(eq(schema.orders.paymentStatus, 'completed'));

    const [allOrdersCount] = await this.db
      .select({ count: count() })
      .from(schema.orders);

    const [pendingCount] = await this.db
      .select({ count: count() })
      .from(schema.orders)
      .where(eq(schema.orders.status, 'pending'));

    const [confirmedCount] = await this.db
      .select({ count: count() })
      .from(schema.orders)
      .where(eq(schema.orders.status, 'confirmed'));

    const [shippedCount] = await this.db
      .select({ count: count() })
      .from(schema.orders)
      .where(eq(schema.orders.status, 'shipped'));

    // Source counts cover ALL orders (they sit under Total Orders);
    // source revenues stay paid-only (they sit under Total Revenue).
    const [webCount] = await this.db
      .select({ count: count() })
      .from(schema.orders)
      .where(eq(schema.orders.source, 'web'));

    const [posCount] = await this.db
      .select({ count: count() })
      .from(schema.orders)
      .where(eq(schema.orders.source, 'pos'));

    const [dashboardCount] = await this.db
      .select({ count: count() })
      .from(schema.orders)
      .where(eq(schema.orders.source, 'dashboard'));

    const [webStats] = await this.db
      .select({
        revenue: sql<number>`coalesce(sum(${schema.orders.totalAmount}), 0)`,
      })
      .from(schema.orders)
      .where(and(
        eq(schema.orders.paymentStatus, 'completed'),
        eq(schema.orders.source, 'web')
      ));

    const [posStats] = await this.db
      .select({
        revenue: sql<number>`coalesce(sum(${schema.orders.totalAmount}), 0)`,
      })
      .from(schema.orders)
      .where(and(
        eq(schema.orders.paymentStatus, 'completed'),
        eq(schema.orders.source, 'pos')
      ));

    return {
      totalOrders: allOrdersCount.count,
      totalRevenue: revenueStats.totalRevenue,
      allOrders: allOrdersCount.count,
      pendingOrders: pendingCount.count,
      confirmedOrders: confirmedCount.count,
      shippedOrders: shippedCount.count,
      webOrders: webCount.count,
      webRevenue: webStats.revenue,
      posOrders: posCount.count,
      posRevenue: posStats.revenue,
      dashboardOrders: dashboardCount.count,
    };
  }
}
