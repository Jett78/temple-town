"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useRef } from "react";
import Link from "next/link";
import CountdownTimer from "@/components/countdown-timer";
import type { FlashSale, ActiveFlashSaleProduct } from "@/types/flash-sale";
import ProductCard from "@/components/product-card";

interface FlashSaleSectionClientProps {
  sale: FlashSale;
  products: ActiveFlashSaleProduct[];
}

// Same UI as the Best Sellers section (ProductSlider): light section,
// centred display title, 4-across slider/grid — plus the countdown
// under the title (Step 75, at Jeet's request).
export default function FlashSaleSectionClient({
  sale,
  products,
}: FlashSaleSectionClientProps) {
  const sliderRef = useRef<Slider | null>(null);
  const showSlider = products.length > 4;

  const settings = {
    dots: false,
    infinite: products.length > 4,
    slidesToShow: 4,
    slidesToScroll: 1,
    speed: 1000,
    autoplay: true,
    autoplaySpeed: 3500,
    pauseOnHover: true,
    arrows: false,
    responsive: [
      {
        breakpoint: 1280,
        settings: { slidesToShow: 3 },
      },
      {
        breakpoint: 1023,
        settings: { slidesToShow: 2 },
      },
      {
        breakpoint: 640,
        settings: { slidesToShow: 2 },
      },
      {
        breakpoint: 480,
        settings: { slidesToShow: 2 },
      },
    ],
  };

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        {/* Header — same as Best Sellers, with the countdown added */}
        <div className="mb-12 text-center">
          <h2 className="font-display text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
            {sale.name}
          </h2>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500">
            Ends In
          </p>
          <div className="mt-2 flex justify-center">
            <CountdownTimer endsAt={sale.endsAt} />
          </div>
        </div>

        {/* Products */}
        {showSlider ? (
          <div className="relative">
            <Slider {...settings} ref={sliderRef}>
              {products.map((item) => (
                <div key={item.id} className="px-2">
                  <ProductCard activeFlashSaleProduct={item} />
                </div>
              ))}
            </Slider>

            <button
              onClick={() => sliderRef.current?.slickPrev()}
              className="absolute left-0 top-[40%] z-10 -translate-y-1/2 -translate-x-3 p-1 transition-opacity hover:opacity-60"
            >
              <ArrowLeft className="h-5 w-5 text-gray-900" strokeWidth={1.5} />
            </button>
            <button
              onClick={() => sliderRef.current?.slickNext()}
              className="absolute right-0 top-[40%] z-10 -translate-y-1/2 translate-x-3 p-1 transition-opacity hover:opacity-60"
            >
              <ArrowRight className="h-5 w-5 text-gray-900" strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {products.map((item) => (
              <ProductCard key={item.id} activeFlashSaleProduct={item} />
            ))}
          </div>
        )}

        {/* View All — plain small text, same as latest section (Step 93) */}
        <div className="mt-16 text-center">
          <Link
            href={`/flash-sale?sale=${sale.slug}`}
            className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-900 underline underline-offset-4 transition-colors hover:text-gray-500"
          >
            View All
          </Link>
        </div>
      </div>
    </section>
  );
}
