import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { NewsletterRepository } from './newsletter.repository';
import { renderCampaignHtml, sendNewsletterEmail } from './newsletter-mailer';

@Injectable()
export class NewsletterService {
  private readonly logger = new Logger(NewsletterService.name);

  constructor(private readonly repository: NewsletterRepository) {}

  private apiBase() {
    return (process.env.API_PUBLIC_URL || process.env.BETTER_AUTH_URL || 'http://localhost:4000').replace(/\/$/, '');
  }

  // ── Public ───────────────────────────────────────────────────
  async subscribe(emailRaw: string, source = 'footer') {
    const email = (emailRaw || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Please enter a valid email address');
    }
    const existing = await this.repository.findSubscriberByEmail(email);
    if (existing) {
      if (existing.status === 'subscribed') {
        return { subscribed: true, alreadySubscribed: true, message: 'You are already subscribed.' };
      }
      await this.repository.updateSubscriber(existing.id, {
        status: 'subscribed',
        subscribedAt: new Date(),
        unsubscribedAt: null,
      });
      return { subscribed: true, alreadySubscribed: false, message: 'Welcome back — your subscription is active again.' };
    }
    await this.repository.createSubscriber(email, source || 'footer');
    return { subscribed: true, alreadySubscribed: false, message: 'Subscribed successfully. Welcome aboard!' };
  }

  async unsubscribeByToken(token: string) {
    if (!token) return null;
    const sub = await this.repository.findSubscriberByToken(token);
    if (!sub) return null;
    if (sub.status !== 'unsubscribed') {
      await this.repository.updateSubscriber(sub.id, { status: 'unsubscribed', unsubscribedAt: new Date() });
    }
    return sub.email;
  }

  // ── Admin: subscribers ───────────────────────────────────────
  async listSubscribers(params: { skip?: number; take?: number; search?: string }) {
    const { data, total } = await this.repository.listSubscribers({
      skip: params.skip ?? 0,
      take: params.take ?? 50,
      search: params.search,
    });
    const stats = await this.repository.subscriberStats();
    return { data, total, stats };
  }

  async deleteSubscriber(id: string) {
    const row = await this.repository.deleteSubscriber(id);
    if (!row) throw new NotFoundException('Subscriber not found');
    return { deleted: true };
  }

  // ── Admin: campaigns ─────────────────────────────────────────
  async createCampaign(dto: { subject: string; content: string }) {
    return this.repository.createCampaign({ subject: dto.subject.trim(), content: dto.content });
  }

  async listCampaigns(params: { skip?: number; take?: number }) {
    return this.repository.listCampaigns({ skip: params.skip ?? 0, take: params.take ?? 50 });
  }

  async getCampaign(id: string) {
    const row = await this.repository.findCampaignById(id);
    if (!row) throw new NotFoundException('Campaign not found');
    return row;
  }

  async updateCampaign(id: string, dto: { subject?: string; content?: string }) {
    const existing = await this.getCampaign(id);
    if (existing.status !== 'draft') {
      throw new BadRequestException('Only draft campaigns can be edited');
    }
    return this.repository.updateCampaign(id, {
      ...(dto.subject !== undefined ? { subject: dto.subject.trim() } : {}),
      ...(dto.content !== undefined ? { content: dto.content } : {}),
    });
  }

  async deleteCampaign(id: string) {
    const existing = await this.getCampaign(id);
    if (existing.status === 'sending') {
      throw new BadRequestException('A campaign that is sending cannot be deleted');
    }
    await this.repository.deleteCampaign(id);
    return { deleted: true };
  }

  async sendCampaign(id: string) {
    const campaign = await this.getCampaign(id);
    if (campaign.status !== 'draft') {
      throw new BadRequestException('Only draft campaigns can be sent');
    }
    const subscribers = await this.repository.listActiveSubscribers();
    if (subscribers.length === 0) {
      throw new BadRequestException('There are no active subscribers to send to yet');
    }
    await this.repository.updateCampaign(id, { status: 'sending' });

    let sent = 0;
    let failed = 0;
    const chunkSize = 10;
    for (let i = 0; i < subscribers.length; i += chunkSize) {
      const chunk = subscribers.slice(i, i + chunkSize);
      const results = await Promise.allSettled(
        chunk.map((sub) => {
          const unsubscribeUrl = `${this.apiBase()}/newsletter/unsubscribe?token=${sub.unsubscribeToken}`;
          return sendNewsletterEmail(sub.email, campaign.subject, renderCampaignHtml(campaign.content, unsubscribeUrl));
        }),
      );
      for (const r of results) {
        if (r.status === 'fulfilled') sent += 1;
        else {
          failed += 1;
          this.logger.warn(`Newsletter send failed: ${r.reason?.message || r.reason}`);
        }
      }
    }

    const updated = await this.repository.updateCampaign(id, {
      status: 'sent',
      sentCount: sent,
      failedCount: failed,
      sentAt: new Date(),
    });
    return { ...updated, recipients: subscribers.length };
  }
}
