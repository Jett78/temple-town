import Image from "next/image";
import { getCompanyProfile } from "@/actions/company-profile-action";
import { getCategories } from "@/actions/homepage-actions";
import { getImageUrl } from "@/lib/utils";

/**
 * About — brand story. Copy is written for the Temple Town clothing
 * store; the company name and the panel image come from the live
 * profile / catalogue, like the rest of the storefront.
 */
export default async function StorySection() {
  const profile = await getCompanyProfile().catch(() => null);
  const companyName = profile?.companyName?.trim() || "Temple Town";

  const categories = await getCategories().catch(() => []);
  const panelImage = categories.find((c) => c.imageKey)?.imageKey;

  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Copy */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
              About {companyName}
            </p>
            <h1 className="font-display mt-4 text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
              Our Story
            </h1>
            <div className="mt-7 space-y-5 text-[15px] leading-relaxed text-gray-600">
              <p>
                {companyName}{" "}is a clothing studio from Kathmandu. We make
                graphic tees and hoodies with original prints — designs you
                won&apos;t find in every other store in the city.
              </p>
              <p>
                Every print starts as a sketch in our studio. Some carry
                stories from the streets and studios around us — our{" "}
                <span className="text-gray-900">Nothing Extra</span> series
                is exactly that — and each one is printed on soft,
                heavyweight fabric with a relaxed fit, in sizes M to 2XL.
              </p>
              <p>
                We keep the rest simple: honest prices, prints that survive
                the wash, and delivery to your door — cash on delivery,
                Khalti or card.
              </p>
            </div>
            <div className="mt-9 flex items-center gap-4 border-t border-gray-200 pt-6">
              <span className="font-display text-2xl leading-none text-gray-900">
                {companyName}
              </span>
              <span className="h-4 w-px bg-gray-300" />
              <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-500">
                Kathmandu, Nepal
              </span>
            </div>
          </div>

          {/* Image panel — first category photo from the catalogue,
              with a typographic fallback */}
          <div className="relative aspect-[4/5] overflow-hidden bg-[#f6f6f6]">
            {panelImage ? (
              <Image
                src={getImageUrl(panelImage)}
                alt={companyName}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                <span className="font-display text-6xl leading-tight text-gray-900">
                  {companyName}
                </span>
                <span className="mt-4 text-[11px] font-medium uppercase tracking-[0.25em] text-gray-500">
                  Tees · Hoodies · Original Prints
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
