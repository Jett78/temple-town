import { getBanners } from "@/actions/banner-action";
import HeroBannerSlider from "./hero-banner-slider";
import { BannerMedia } from "./banner-media";
import { BannerOverlay } from "./banner-overlay";

export async function MidBanner() {
  const allBanners = await getBanners();
  const midBanners = allBanners.filter((b) => b.type === "mid");

  if (midBanners.length === 0) {
    return null;
  }

  if (midBanners.length === 1 && midBanners[0]) {
    const banner = midBanners[0];
    return (
      <section className="w-full ">
        <div className="relative h-[380px] w-full sm:h-[460px] lg:h-[560px]">
          <BannerMedia banner={banner} className="object-cover" />
          <BannerOverlay banner={banner} strongGradient />
        </div>
      </section>
    );
  }

  return (
    <section className="w-full">
      <HeroBannerSlider banners={midBanners} />
    </section>
  );
}
