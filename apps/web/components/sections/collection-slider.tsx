"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import Slider from "react-slick";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

export interface CollectionTile {
  id: string;
  name: string;
  slug: string;
  coverUrl: string | null;
}

function Tile({ collection }: { collection: CollectionTile }) {
  return (
    <Link
      href={`/collections/${collection.slug}`}
      className="group relative block aspect-[3/4] overflow-hidden bg-gray-900 lg:aspect-[3/5]"
    >
      {collection.coverUrl ? (
        <Image
          src={collection.coverUrl}
          alt={collection.name}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          sizes="(max-width: 1024px) 50vw, 25vw"
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-linear-to-br from-gray-700 to-gray-900 text-6xl font-bold text-white/20">
          {collection.name.charAt(0)}
        </div>
      )}

      {/* Soft shade at the bottom so the text stays readable */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/70 to-transparent" />
      <div className="absolute bottom-0 left-0 p-5 sm:p-7">
        <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-white sm:text-lg">
          {collection.name}
        </h3>
        <span className="mt-4 whitespace-nowrap inline-block border border-white sm:px-6 px-4 py-3 text-[8px] font-medium uppercase tracking-[0.18em] text-white transition-colors duration-300 group-hover:bg-white group-hover:text-black sm:text-xs">
          View Collection
        </span>
      </div>
    </Link>
  );
}

/**
 * Collection tiles: a plain grid up to four collections; beyond that a
 * slider showing four at a time, same behaviour as the product sliders.
 */
export default function CollectionSlider({
  collections,
}: {
  collections: CollectionTile[];
}) {
  const sliderRef = React.useRef<Slider>(null);

  if (collections.length <= 4) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {collections.map((collection) => (
          <Tile key={collection.id} collection={collection} />
        ))}
      </div>
    );
  }

  const settings = {
    dots: true,
    infinite: true,
    slidesToShow: 4,
    slidesToScroll: 1,
    speed: 500,
    autoplay: false,
    arrows: false,
    responsive: [
      { breakpoint: 1280, settings: { slidesToShow: 3 } },
      { breakpoint: 1023, settings: { slidesToShow: 2 } },
      { breakpoint: 640, settings: { slidesToShow: 2 } },
    ],
  };

  return (
    <div className="relative">
      <Slider {...settings} ref={sliderRef}>
        {collections.map((collection) => (
          <div key={collection.id}>
            <Tile collection={collection} />
          </div>
        ))}
      </Slider>

      <button
        type="button"
        aria-label="Previous collections"
        onClick={() => sliderRef.current?.slickPrev()}
        className="absolute left-3 top-1/2 z-10 -translate-y-1/2 border border-gray-200 bg-white p-2 transition-colors hover:border-gray-900 hover:bg-gray-50"
      >
        <ChevronLeft className="h-4 w-4 text-gray-900" />
      </button>
      <button
        type="button"
        aria-label="Next collections"
        onClick={() => sliderRef.current?.slickNext()}
        className="absolute right-3 top-1/2 z-10 -translate-y-1/2 border border-gray-200 bg-white p-2 transition-colors hover:border-gray-900 hover:bg-gray-50"
      >
        <ChevronRight className="h-4 w-4 text-gray-900" />
      </button>
    </div>
  );
}
