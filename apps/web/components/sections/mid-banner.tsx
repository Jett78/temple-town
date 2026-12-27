import { getBanners } from "@/actions/banner-action";
import MidBannerSlider, { BrandBannerTile } from "./mid-banner-slider";

/**
 * Brand banners (Draft 1 p.11), edge to edge, no gaps:
 * - 1 banner: full width
 * - 2 banners: side by side, half each
 * - more than 2: slider, 2 visible at a time, swipe/auto/dots
 */
export async function MidBanner() {
  const allBanners = await getBanners();
  const midBanners = allBanners
    .filter((b) => b.type === "mid")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (midBanners.length === 0) return null;

  if (midBanners.length === 1) {
    return (
      <section className="w-full">
        <BrandBannerTile banner={midBanners[0]!} />
      </section>
    );
  }

  if (midBanners.length === 2) {
    return (
      <section className="grid w-full grid-cols-1 md:grid-cols-2">
        {midBanners.map((banner) => (
          <BrandBannerTile key={banner.id} banner={banner} />
        ))}
      </section>
    );
  }

  return (
    <section className="w-full">
      <MidBannerSlider banners={midBanners} />
    </section>
  );
}
