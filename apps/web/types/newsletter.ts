export interface NewsletterSubscriber {
  id: string;
  email: string;
  status: "subscribed" | "unsubscribed";
  source: string;
  subscribedAt: string;
  unsubscribedAt?: string | null;
  createdAt: string;
}

export interface NewsletterCampaign {
  id: string;
  subject: string;
  content: string;
  status: "draft" | "sending" | "sent" | "failed";
  sentCount: number;
  failedCount: number;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}
