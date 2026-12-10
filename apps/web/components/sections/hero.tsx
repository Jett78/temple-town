import Link from "next/link";
import { getBanners } from "@/actions/banner-action";
import HeroBannerSlider from "./hero-banner-slider";
import { BannerMedia } from "./banner-media";

export async function Hero() {
  const allBanners = await getBanners();
  const heroBanners = allBanners.filter((b) => b.type === "hero");

  if (heroBanners.length === 0) {
    return null;
  }

  if (heroBanners.length === 1 && heroBanners[0]) {
    const banner = heroBanners[0];
    return (
      <section className="relative h-screen w-full md:h-[140vh]">
        {banner.link ? (
          <Link href={banner.link} className="block h-full w-full">
            <BannerMedia banner={banner} className="object-cover" priority />
          </Link>
        ) : (
          <BannerMedia banner={banner} className="object-cover" priority />
        )}
      </section>
    );
  }

  return <HeroBannerSlider banners={heroBanners} tall />;
}
