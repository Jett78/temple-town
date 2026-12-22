import { getPageSeoForMetadata } from "@/actions/page-seo-action";
import type { Metadata } from "next";
import Link from "next/link";
import { getFaqs } from "@/actions/faq-action";
import { getCompanyProfile } from "@/actions/company-profile-action";
import FaqAccordion from "@/components/sections/faq-accordion";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeoForMetadata("/faq");

  return {
    title: seo?.metaTitle ?? "Help Center",
    description:
      seo?.metaDescription ??
      "Delivery, payments, sizing and exchanges — answers to the questions we hear most.",
    openGraph: {
      title: seo?.ogTitle ?? seo?.metaTitle ?? "Help Center",
      description: seo?.ogDescription ?? seo?.metaDescription ?? "",
      images: seo?.ogImageKey ? [{ url: seo.ogImageKey }] : [],
    },
  };
}

export default async function FaqPage() {
  const [faqs, profile] = await Promise.all([
    getFaqs().catch(() => []),
    getCompanyProfile().catch(() => null),
  ]);

  const phone = profile?.phoneNumber?.trim();
  const whatsapp = profile?.whatsappNumber?.trim() || phone;

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <section className="mx-auto max-w-screen px-4 pt-16 sm:px-6 sm:pt-20 lg:px-12">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
          Help Center
        </p>
        <h1 className="mt-4 text-2xl font-light uppercase tracking-[0.12em] text-gray-900 md:text-[28px]">
          Frequently Asked Questions
        </h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-gray-500">
          Delivery, payments, sizing and exchanges — the answers to the
          questions we hear most.
        </p>
      </section>

      {/* Questions — live from the dashboard FAQ module */}
      <section className="mx-auto max-w-screen px-4 py-12 sm:px-6 md:py-16 lg:px-12">
        <div className="max-w-3xl">
          {faqs.length > 0 ? (
            <FaqAccordion faqs={faqs} />
          ) : (
            <p className="border-t border-gray-200 pt-6 text-[15px] leading-relaxed text-gray-500">
              No questions published yet — send us a message and we will help
              you directly.
            </p>
          )}
        </div>
      </section>

      {/* Still need help? */}
      <section className="border-t border-gray-200">
        <div className="mx-auto flex max-w-screen flex-wrap items-center justify-between gap-6 px-4 py-12 sm:px-6 lg:px-12">
          <div>
            <h2 className="text-2xl font-light uppercase tracking-[0.12em] text-gray-900 md:text-[28px]">
              Still need help?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Message us and we will get back within a working day.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/contact"
              className="inline-flex h-[52px] items-center bg-black px-8 text-[13px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-gray-900"
            >
              Send a Message
            </Link>
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[52px] items-center border border-gray-900 px-8 text-[13px] font-medium uppercase tracking-[0.2em] text-gray-900 transition-colors hover:bg-gray-900 hover:text-white"
              >
                WhatsApp Us
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
