import Link from "next/link";
import type { Banner } from "@/types/banner";

/**
 * Title + call-to-action shown over a banner (Step 83).
 * - Title shows only when filled (optional in the dashboard, Step 94).
 * - Button shows only when both button text and a redirect link are set.
 * - With a link but no button text, the whole banner stays clickable
 *   (the previous behaviour), via a full-cover link under the title.
 */
export function BannerOverlay({
  banner,
  strongGradient = false,
  titleClassName,
}: {
  banner: Banner;
  titleClassName?: string;
  /** Stronger black gradient from the bottom (mid banner, Step 92) so
   *  the white title/button stay readable on bright images. */
  strongGradient?: boolean;
}) {
  const hasButton = Boolean(banner.buttonText?.trim() && banner.link?.trim());

  return (
    <>
      {banner.link && !hasButton && (
        <Link href={banner.link} className="absolute inset-0 z-10" aria-label={banner.title || "Banner"} />
      )}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex items-end justify-center bg-gradient-to-t ${
          strongGradient
            ? "from-black/75 via-black/30 to-transparent"
            : "from-black/40 via-transparent to-transparent"
        }`}
      >
        <div className="px-6 pb-14 text-center md:pb-20">
          {banner.title?.trim() && (
            <h2 className={titleClassName ?? "text-4xl font-bold uppercase leading-none tracking-wide text-white md:text-6xl"}>
              {banner.title}
            </h2>
          )}
          {hasButton && (
            <Link
              href={banner.link as string}
              className={`pointer-events-auto ${banner.title?.trim() ? "mt-6" : ""} inline-flex items-center rounded-xl border border-white px-8 py-3.5 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-white hover:text-gray-900`}
            >
              {banner.buttonText}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
