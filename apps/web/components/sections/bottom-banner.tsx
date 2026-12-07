import Link from "next/link";
import { getBanners } from "@/actions/banner-action";
import HeroBannerSlider from "./hero-banner-slider";
import { BannerMedia } from "./banner-media";

export async function BottomBanner() {
  const allBanners = await getBanners();
  const bottomBanners = allBanners.filter((b) => b.type === "bottom");

  if (bottomBanners.length === 0) {
    return null;
  }

  if (bottomBanners.length === 1 && bottomBanners[0]) {
    const banner = bottomBanners[0];
    return (
      <section className="w-full">
        <div className="relative h-screen md:h-[140vh] w-full ">
          <BannerMedia banner={banner} className="object-cover" />
          {banner.link && (
            <Link
              href={banner.link}
              className="absolute inset-0"
              aria-label={banner.title}
            />
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="w-full">
      <HeroBannerSlider banners={bottomBanners} />
    </section>
  );
}
