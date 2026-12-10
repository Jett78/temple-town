import { getPageSeoForMetadata } from "@/actions/page-seo-action";
import type { Metadata } from "next";
import ContactInfo from "./contact-info";
import ContactForm from "./contact-form";
import { getCompanyProfile } from "@/actions/company-profile-action";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeoForMetadata("/contact");

  return {
    title: seo?.metaTitle ?? "Contact Us",
    description: seo?.metaDescription ?? "",
    openGraph: {
      title: seo?.ogTitle ?? seo?.metaTitle ?? "Contact Us",
      description: seo?.ogDescription ?? seo?.metaDescription ?? "",
      images: seo?.ogImageKey ? [{ url: seo.ogImageKey }] : [],
    },
  };
}

const ContactPage = async () => {
  let companyInfo = null;

  try {
    const data = await getCompanyProfile();
    if (data) {
      companyInfo = {
        ...data,
        createdAt: data.createdAt?.toString() || "",
        updatedAt: data.updatedAt?.toString() || "",
      };
    }
  } catch (error) {
    console.error("Error fetching company profile:", error);
    companyInfo = null;
  }

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="mx-auto max-w-screen px-4 pt-16 sm:px-6 sm:pt-20 lg:px-12">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
          Contact
        </p>
        <h1 className="font-display mt-4 text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
          Get in Touch
        </h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-gray-500">
          Questions about an order, a size, or a print? Send us a message —
          we reply within a working day.
        </p>
      </section>

      <section className="mx-auto max-w-screen px-4 py-12 sm:px-6 md:py-16 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-5 lg:gap-12">
          {/* Contact Form */}
          <div className="lg:col-span-3">
            <h2 className="border-b border-gray-200 pb-4 text-sm font-bold uppercase tracking-[0.12em] text-gray-900">
              Send us a Message
            </h2>
            <div className="pt-7">
              <ContactForm />
            </div>
          </div>

          {/* Contact Info Sidebar */}
          <div className="lg:col-span-2">
            <div className="bg-black p-7 md:p-8">
              <ContactInfo companyInfo={companyInfo} />
            </div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      {companyInfo?.googleMap && (
        <section className="w-full">
          <iframe
            src={
              companyInfo.googleMap.includes("src=")
                ? companyInfo.googleMap.match(/src="([^"]+)"/)?.[1]
                : companyInfo.googleMap
            }
            loading="lazy"
            className="h-[400px] w-full border-t border-gray-200 grayscale"
          ></iframe>
        </section>
      )}
    </div>
  );
};

export default ContactPage;
