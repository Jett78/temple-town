import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB_CONNECTION } from '../../db/db.module';
import * as schema from '../../db/schema';
import { eq, ilike, desc, sql } from 'drizzle-orm';

@Injectable()
export class NewsletterRepository {
  constructor(
    @Inject(DB_CONNECTION)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  // ── Subscribers ──────────────────────────────────────────────
  async findSubscriberByEmail(email: string) {
    const [row] = await this.db
      .select()
      .from(schema.newsletterSubscribers)
      .where(eq(schema.newsletterSubscribers.email, email));
    return row || null;
  }

  async findSubscriberByToken(token: string) {
    const [row] = await this.db
      .select()
      .from(schema.newsletterSubscribers)
      .where(eq(schema.newsletterSubscribers.unsubscribeToken, token));
    return row || null;
  }

  async createSubscriber(email: string, source: string) {
    const [row] = await this.db
      .insert(schema.newsletterSubscribers)
      .values({ email, source })
      .returning();
    return row;
  }

  async updateSubscriber(id: string, data: Partial<typeof schema.newsletterSubscribers.$inferInsert>) {
    const [row] = await this.db
      .update(schema.newsletterSubscribers)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.newsletterSubscribers.id, id))
      .returning();
    return row || null;
  }

  async deleteSubscriber(id: string) {
    const [row] = await this.db
      .delete(schema.newsletterSubscribers)
      .where(eq(schema.newsletterSubscribers.id, id))
      .returning();
    return row || null;
  }

  async listSubscribers(params: { skip: number; take: number; search?: string }) {
    const where = params.search
      ? ilike(schema.newsletterSubscribers.email, `%${params.search}%`)
      : undefined;
    const data = await this.db
      .select()
      .from(schema.newsletterSubscribers)
      .where(where)
      .orderBy(desc(schema.newsletterSubscribers.createdAt))
      .offset(params.skip)
      .limit(params.take);
    const [countRow] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.newsletterSubscribers)
      .where(where);
    return { data, total: countRow?.count ?? 0 };
  }

  async subscriberStats() {
    const [row] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        active: sql<number>`count(*) filter (where ${schema.newsletterSubscribers.status} = 'subscribed')::int`,
      })
      .from(schema.newsletterSubscribers);
    return { total: row?.total ?? 0, active: row?.active ?? 0, unsubscribed: (row?.total ?? 0) - (row?.active ?? 0) };
  }

  async listActiveSubscribers() {
    return this.db
      .select()
      .from(schema.newsletterSubscribers)
      .where(eq(schema.newsletterSubscribers.status, 'subscribed'));
  }

  // ── Campaigns ────────────────────────────────────────────────
  async createCampaign(data: { subject: string; content: string }) {
    const [row] = await this.db.insert(schema.newsletterCampaigns).values(data).returning();
    return row;
  }

  async findCampaignById(id: string) {
    const [row] = await this.db
      .select()
      .from(schema.newsletterCampaigns)
      .where(eq(schema.newsletterCampaigns.id, id));
    return row || null;
  }

  async listCampaigns(params: { skip: number; take: number }) {
    const data = await this.db
      .select()
      .from(schema.newsletterCampaigns)
      .orderBy(desc(schema.newsletterCampaigns.createdAt))
      .offset(params.skip)
      .limit(params.take);
    const [countRow] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.newsletterCampaigns);
    return { data, total: countRow?.count ?? 0 };
  }

  async updateCampaign(id: string, data: Partial<typeof schema.newsletterCampaigns.$inferInsert>) {
    const [row] = await this.db
      .update(schema.newsletterCampaigns)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.newsletterCampaigns.id, id))
      .returning();
    return row || null;
  }

  async deleteCampaign(id: string) {
    const [row] = await this.db
      .delete(schema.newsletterCampaigns)
      .where(eq(schema.newsletterCampaigns.id, id))
      .returning();
    return row || null;
  }
}
