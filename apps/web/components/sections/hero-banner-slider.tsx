"use client";

import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Banner } from "@/types/banner";
import { BannerMedia } from "./banner-media";
import { BannerOverlay } from "./banner-overlay";

const HeroBannerSlider = ({ banners, tall }: { banners: Banner[]; tall?: boolean }) => {
  const sliderRef = useRef<Slider | null>(null);

  const settings = {
    dots: true,
    infinite: true,
    slidesToShow: 1,
    slidesToScroll: 1,
    speed: 800,
    autoplay: true,
    autoplaySpeed: 4000,
    pauseOnHover: true,
    arrows: false,
    fade: false,
    cssEase: "linear",
  };

  return (
    <div className={tall ? "relative -mt-16 w-full" : "relative mt-10 w-full"}>
      <Slider {...settings} ref={sliderRef}>
        {banners.map((banner) => (
          <div
            key={banner.id}
            className={
              tall
                ? "relative h-screen w-full md:h-[140vh]"
                : "relative h-[380px] w-full sm:h-[460px] lg:h-[560px]"
            }
          >
            <BannerMedia banner={banner} className="object-cover" priority />
            <BannerOverlay banner={banner} strongGradient={!tall} />
          </div>
        ))}
      </Slider>

      {/* Custom Arrows */}
      <button
        onClick={() => sliderRef.current?.slickPrev()}
        className="absolute left-4 top-1/2 z-10 -translate-y-1/2 bg-white/90 border border-white/20 p-2.5 transition-colors hover:bg-white"
      >
        <ChevronLeft className="h-5 w-5 text-gray-900" />
      </button>
      <button
        onClick={() => sliderRef.current?.slickNext()}
        className="absolute right-4 top-1/2 z-10 -translate-y-1/2 bg-white/90 border border-white/20 p-2.5 transition-colors hover:bg-white"
      >
        <ChevronRight className="h-5 w-5 text-gray-900" />
      </button>
    </div>
  );
};

export default HeroBannerSlider;
