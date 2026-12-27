"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

export interface CollectionTile {
  id: string;
  name: string;
  slug: string;
  coverUrl: string | null;
}

function Banner({ collection }: { collection: CollectionTile }) {
  return (
    <div className="relative h-[70vh] w-full overflow-hidden bg-gray-900">
      {collection.coverUrl ? (
        <Image
          src={collection.coverUrl}
          alt={collection.name}
          fill
          className="object-cover"
          sizes="100vw"
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-linear-to-br from-gray-700 to-gray-900 text-6xl font-bold text-white/20">
          {collection.name.charAt(0)}
        </div>
      )}

      {/* Left text: eyebrow + collection name */}
      <div className="absolute left-[4%] top-1/2 -translate-y-1/2 text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.35)]">
        <p className="text-[11px] font-medium uppercase tracking-[0.35em]">Collection</p>
        <h2 className="mt-2 font-display text-3xl font-medium uppercase leading-[0.95] tracking-[0.06em] sm:text-4xl lg:text-5xl">
          {collection.name}
        </h2>
      </div>

      {/* Bottom-centre outlined button */}
      <div className="absolute inset-x-0 bottom-10 flex justify-center">
        <Link
          href={`/collections/${collection.slug}`}
          className="border border-white bg-transparent px-10 py-3 text-[11px] font-medium uppercase tracking-[0.25em] text-white transition-colors hover:bg-white hover:text-black"
        >
          View Collection
        </Link>
      </div>
    </div>
  );
}

/**
 * Collection banner (Draft 1 p.9): full width, ~70vh, one collection at a
 * time. Swipe/drag, auto-advance every 5 seconds, small dots, no arrows.
 */
export default function CollectionSlider({
  collections,
}: {
  collections: CollectionTile[];
}) {
  const [active, setActive] = React.useState(0);
  const sliderRef = React.useRef<Slider>(null);

  if (collections.length === 1) {
    return (
      <div className="relative">
        <Banner collection={collections[0]!} />
        <div className="absolute inset-x-0 bottom-3 flex justify-center">
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
        </div>
      </div>
    );
  }

  const settings = {
    dots: false,
    beforeChange: (_: number, next: number) => setActive(next),
    infinite: true,
    slidesToShow: 1,
    slidesToScroll: 1,
    speed: 600,
    autoplay: true,
    autoplaySpeed: 5000,
    arrows: false,
    swipe: true,
    draggable: true,
  };

  return (
    <div className="relative">
      <Slider {...settings} ref={sliderRef}>
        {collections.map((collection) => (
          <div key={collection.id}>
            <Banner collection={collection} />
          </div>
        ))}
      </Slider>
      <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-2">
        {collections.map((c, i) => (
          <button
            key={c.id}
            type="button"
            aria-label={`Go to collection ${i + 1}`}
            onClick={() => sliderRef.current?.slickGoTo(i)}
            className={`h-1.5 w-1.5 rounded-full transition-colors ${i === active ? "bg-white" : "bg-white/40"}`}
          />
        ))}
      </div>
    </div>
  );
}
