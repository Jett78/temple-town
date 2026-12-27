import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB_CONNECTION } from '../../db/db.module';
import * as schema from '../../db/schema';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { CreateStockNotificationDto } from './dto/create-stock-notification.dto';

@Injectable()
export class StockNotificationService {
  constructor(@Inject(DB_CONNECTION) private readonly db: NodePgDatabase<typeof schema>) {}

  async create(dto: CreateStockNotificationDto) {
    const email = dto.email?.trim().toLowerCase() || null;
    const phone = dto.phone?.trim() || null;
    if (!email && !phone) throw new BadRequestException('Enter your email or phone number');
    const [product] = await this.db.select().from(schema.products).where(eq(schema.products.id, dto.productId));
    if (!product) throw new NotFoundException('Product not found');
    const variantId = dto.variantId || null;
    // Duplicate guard: same contact + same variant updates the pending request
    const contactCond = email
      ? eq(schema.stockNotifications.email, email)
      : eq(schema.stockNotifications.phone, phone!);
    const [existing] = await this.db
      .select()
      .from(schema.stockNotifications)
      .where(
        and(
          eq(schema.stockNotifications.productId, dto.productId),
          variantId
            ? eq(schema.stockNotifications.variantId, variantId)
            : sql`${schema.stockNotifications.variantId} IS NULL`,
          contactCond,
          eq(schema.stockNotifications.status, 'pending'),
        ),
      );
    if (existing) {
      const [row] = await this.db
        .update(schema.stockNotifications)
        .set({ email: email ?? existing.email, phone: phone ?? existing.phone, sizeLabel: dto.sizeLabel || existing.sizeLabel, updatedAt: new Date() })
        .where(eq(schema.stockNotifications.id, existing.id))
        .returning();
      return row;
    }
    const [row] = await this.db
      .insert(schema.stockNotifications)
      .values({ productId: dto.productId, variantId, sizeLabel: dto.sizeLabel || null, email, phone })
      .returning();
    return row;
  }

  async list(skip = 0, take = 50, search?: string) {
    const where = search
      ? or(
          ilike(schema.stockNotifications.email, `%${search}%`),
          ilike(schema.stockNotifications.phone, `%${search}%`),
          ilike(schema.products.name, `%${search}%`),
        )
      : undefined;
    const items = await this.db
      .select({
        id: schema.stockNotifications.id,
        productId: schema.stockNotifications.productId,
        productName: schema.products.name,
        variantId: schema.stockNotifications.variantId,
        sizeLabel: schema.stockNotifications.sizeLabel,
        email: schema.stockNotifications.email,
        phone: schema.stockNotifications.phone,
        status: schema.stockNotifications.status,
        createdAt: schema.stockNotifications.createdAt,
      })
      .from(schema.stockNotifications)
      .leftJoin(schema.products, eq(schema.stockNotifications.productId, schema.products.id))
      .where(where)
      .orderBy(desc(schema.stockNotifications.createdAt))
      .limit(take)
      .offset(skip);
    const [{ count }] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.stockNotifications)
      .leftJoin(schema.products, eq(schema.stockNotifications.productId, schema.products.id))
      .where(where);
    return { items, total: count };
  }

  async markNotified(id: string) {
    const [row] = await this.db
      .update(schema.stockNotifications)
      .set({ status: 'notified', updatedAt: new Date() })
      .where(eq(schema.stockNotifications.id, id))
      .returning();
    if (!row) throw new NotFoundException('Request not found');
    return row;
  }

  async remove(id: string) {
    const [row] = await this.db
      .delete(schema.stockNotifications)
      .where(eq(schema.stockNotifications.id, id))
      .returning();
    if (!row) throw new NotFoundException('Request not found');
    return row;
  }
}
