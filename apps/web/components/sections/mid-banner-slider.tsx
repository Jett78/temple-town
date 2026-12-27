"use client";

import * as React from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import type { Banner } from "@/types/banner";
import { BannerMedia } from "./banner-media";
import { BannerOverlay } from "./banner-overlay";

export function BrandBannerTile({ banner }: { banner: Banner }) {
  return (
    <div className="relative h-[380px] w-full sm:h-[460px] lg:h-[560px]">
      <BannerMedia banner={banner} className="object-cover" />
      <BannerOverlay banner={banner} strongGradient titleClassName="font-display text-3xl font-medium uppercase leading-[0.95] tracking-[0.06em] text-white sm:text-4xl lg:text-5xl" />
    </div>
  );
}

/** More than 2 brand banners: slider showing 2 edge-to-edge at a time. */
export default function MidBannerSlider({ banners }: { banners: Banner[] }) {
  const [active, setActive] = React.useState(0);
  const sliderRef = React.useRef<Slider>(null);
  const settings = {
    dots: false,
    infinite: true,
    slidesToShow: 2,
    slidesToScroll: 1,
    speed: 600,
    autoplay: true,
    autoplaySpeed: 5000,
    arrows: false,
    swipe: true,
    draggable: true,
    beforeChange: (_: number, next: number) => setActive(next),
    responsive: [{ breakpoint: 768, settings: { slidesToShow: 1 } }],
  };
  return (
    <div className="relative">
      <Slider {...settings} ref={sliderRef}>
        {banners.map((banner) => (
          <div key={banner.id}>
            <BrandBannerTile banner={banner} />
          </div>
        ))}
      </Slider>
      <div className="absolute inset-x-0 bottom-3 z-30 flex justify-center gap-2">
        {banners.map((b, i) => (
          <button
            key={b.id}
            type="button"
            aria-label={`Go to banner ${i + 1}`}
            onClick={() => sliderRef.current?.slickGoTo(i)}
            className={`h-1.5 w-1.5 rounded-full transition-colors ${i === active ? "bg-white" : "bg-white/40"}`}
          />
        ))}
      </div>
    </div>
  );
}
