import { getBanners } from "@/actions/banner-action";
import HeroBannerSlider from "./hero-banner-slider";
import { BannerMedia } from "./banner-media";
import { BannerOverlay } from "./banner-overlay";

export async function Hero() {
  const allBanners = await getBanners();
  const heroBanners = allBanners.filter((b) => b.type === "hero");

  if (heroBanners.length === 0) {
    return null;
  }

  if (heroBanners.length === 1 && heroBanners[0]) {
    const banner = heroBanners[0];
    return (
      <section className="relative -mt-16 h-screen w-full md:h-[140vh]">
        <BannerMedia banner={banner} className="object-cover" priority />
        <BannerOverlay banner={banner} />
      </section>
    );
  }

  return <HeroBannerSlider banners={heroBanners} tall />;
}
