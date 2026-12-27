"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { ProductImage } from "@/types/product";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface ProductImagesProps {
  images: ProductImage[];
  productName: string;
  isInStock: boolean;
}

export default function ProductImages({ images, productName, isInStock }: ProductImagesProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);

  // Mobile gallery is a CSS scroll-snap carousel, not react-slick: slick
  // measures the container on mount, and this gallery is display:none on
  // desktop (lg:hidden) — mounted hidden, it computed a ~33,000,000px track
  // width, so shrinking the window made the images overflow the screen.
  // Scroll-snap has no measured state, so it is correct at any size.
  const scrollToSlide = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = (index + images.length) % images.length;
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    setCurrentSlide(Math.min(Math.max(index, 0), images.length - 1));
  };

  const handleThumbClick = (index: number) => {
    scrollToSlide(index);
  };

  if (images.length === 0) {
    return (
      <div className="relative aspect-square overflow-hidden bg-transparent">
        <div className="flex items-center justify-center h-full text-8xl font-bold text-gray-100">
          {productName.charAt(0)}
        </div>
      </div>
    );
  }

  const goToSlide = (index: number) => {
    const clamped = (index + images.length) % images.length;
    setCurrentSlide(clamped);
    scrollToSlide(clamped);
  };

  return (
    <div>
      {/* Desktop: one main image with a thumbnail row below it —
          clicking a thumbnail swaps the main image */}
      <div className="hidden lg:block">
        <div className="group relative aspect-square overflow-hidden bg-transparent">
          <Image
            key={images[currentSlide]?.id}
            src={images[currentSlide]?.url || ""}
            alt={images[currentSlide]?.altText || productName}
            fill
            className="object-contain p-8"
            sizes="50vw"
            priority
          />
          {!isInStock && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40">
              <div className="text-center">
                <X size={40} className="mx-auto mb-3 text-red-400" />
                <span className="text-sm font-bold tracking-widest text-white">OUT OF STOCK</span>
              </div>
            </div>
          )}
        </div>

        {images.length > 1 && (
          <div className="mt-6 flex justify-center gap-6">
            {images.map((img, index) => (
              <button
                key={img.id}
                onClick={() => goToSlide(index)}
                aria-label={`View image ${index + 1}`}
                className={`relative aspect-square w-16 overflow-hidden bg-transparent transition-colors ${
                  currentSlide === index ? "border border-black" : "border border-transparent"
                }`}
              >
                <Image
                  src={img.url}
                  alt={`${productName} ${index + 1}`}
                  fill
                  loading="lazy"
                  className="object-contain p-0.5"
                  sizes="10vw"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mobile / tablet: scroll-snap carousel + thumbnails */}
      <div className="space-y-3 lg:hidden">
      {/* Main Image Carousel */}
      <div className="relative aspect-square overflow-hidden bg-transparent group">
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="flex h-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, index) => (
            <div key={img.id} className="relative aspect-square w-full shrink-0 snap-center">
              <Image
                src={img.url}
                alt={img.altText || productName}
                fill
                className="object-contain p-8"
                sizes="(max-width: 768px) 100vw, 50vw"
                priority={index === 0}
                loading={index === 0 ? undefined : "lazy"}
              />
            </div>
          ))}
        </div>

        {/* Out of Stock Overlay */}
        {!isInStock && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-20">
            <div className="text-center">
              <X size={40} className="mx-auto mb-3 text-red-400" />
              <span className="text-white text-sm font-bold tracking-widest">OUT OF STOCK</span>
            </div>
          </div>
        )}
      </div>

      {/* Thumbnail Grid */}
      {images.length > 1 && (
        <div className="flex justify-center gap-6">
          {images.slice(0, 4).map((img, index) => (
            <button
              key={img.id}
              onClick={() => handleThumbClick(index)}
              className={`aspect-square w-16 bg-transparent border overflow-hidden transition-colors ${
                currentSlide === index ? "border-black" : "border-transparent"
              }`}
            >
              <Image
                src={img.url}
                alt={`${productName} ${index + 1}`}
                width={100}
                height={100}
                loading="lazy"
                className="w-full h-full object-contain p-0.5"
              />
            </button>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
