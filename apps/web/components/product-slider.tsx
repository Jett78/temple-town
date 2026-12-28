"use client";

import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useRef, useState, useEffect } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Product } from "@/types/product";
import type { ActiveFlashSaleProduct } from "@/types/flash-sale";
import ProductCard from "@/components/product-card";
import { getActiveFlashSaleProducts } from "@/actions/flash-sale-action";

interface ProductSliderProps {
  products: Product[];
  title: string;
  subtitle?: string;
  titleClassName?: string;
}

const ProductSlider = ({ products, title, subtitle, titleClassName }: ProductSliderProps) => {
  const sliderRef = useRef<Slider | null>(null);
  const [flashSaleProducts, setFlashSaleProducts] = useState<
    ActiveFlashSaleProduct[]
  >([]);

  useEffect(() => {
    getActiveFlashSaleProducts().then(setFlashSaleProducts);
  }, []);

  if (products.length === 0) return null;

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
        <div className="mb-12 text-center">
          <h2 className={titleClassName ?? "text-2xl font-light uppercase tracking-[0.12em] text-gray-900 md:text-[28px]"}>
            {title}
          </h2>
        </div>

        {showSlider ? (
          <div className="relative">
            <Slider {...settings} ref={sliderRef}>
              {products.map((product) => {
                const productVariantIds =
                  product.variants?.map((v) => v.id) || [];
                const flashSale =
                  flashSaleProducts.find((fp) =>
                    productVariantIds.includes(fp.variantId),
                  ) || null;
                return (
                  <div key={product.id} className="px-2">
                    <ProductCard
                      product={product}
                      flashSalePrice={flashSale?.salePrice}
                      flashSaleOriginalPrice={flashSale?.originalPrice}
                      flashSaleName={flashSale?.flashSaleName}
                    />
                  </div>
                );
              })}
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
            {products.map((product, index) => {
              const productVariantIds =
                product.variants?.map((v) => v.id) || [];
              const flashSale =
                flashSaleProducts.find((fp) =>
                  productVariantIds.includes(fp.variantId),
                ) || null;
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  flashSalePrice={flashSale?.salePrice}
                  flashSaleOriginalPrice={flashSale?.originalPrice}
                  flashSaleName={flashSale?.flashSaleName}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductSlider;
