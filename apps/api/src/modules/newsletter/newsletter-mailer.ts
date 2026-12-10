import nodemailer from 'nodemailer';

// Same MAIL_* env the auth mailer uses (apps/api/src/lib/auth.ts).
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT),
  secure: process.env.MAIL_SECURE === 'true',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
});

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Admin content may be HTML or plain text; plain text gets paragraphs. */
export function renderCampaignHtml(content: string, unsubscribeUrl: string): string {
  const looksHtml = /<[a-z][\s\S]*>/i.test(content);
  const body = looksHtml
    ? content
    : content
        .split(/\n{2,}/)
        .map((para) => `<p style="margin:0 0 16px;line-height:1.6;">${escapeHtml(para).replace(/\n/g, '<br/>')}</p>`)
        .join('');
  return `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #18181b;">
    ${body}
    <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 32px 0 16px;" />
    <p style="font-size: 12px; color: #a1a1aa; line-height: 1.6;">
      You're receiving this email because you subscribed to our newsletter.
      <a href="${unsubscribeUrl}" style="color: #71717a; text-decoration: underline;">Unsubscribe</a>
    </p>
  </div>`;
}

export async function sendNewsletterEmail(to: string, subject: string, html: string) {
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    html,
  });
}
