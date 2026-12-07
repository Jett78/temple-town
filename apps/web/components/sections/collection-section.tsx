import Link from "next/link";
import Image from "next/image";
import { getActiveCollections } from "@/actions/collection-action";
import { getImageUrl } from "@/lib/utils";

/**
 * Collections showcase: full-bleed image tiles in the same style as the
 * category tiles. A collection's tile image is the primary photo of its
 * first product (collections have no banner of their own). Only
 * collections that actually have products get a tile.
 */
export default async function CollectionSection() {
  const collections = (await getActiveCollections()).filter(
    (collection) => (collection.productsCount ?? 0) > 0
  );

  if (collections.length === 0) return null;

  return (
    <section className="pt-14 sm:pt-20">
      <div className="mx-auto max-w-screen px-4 pb-10 text-center sm:px-6 lg:px-12">
        <h2 className="font-display text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
          Shop by Collection
        </h2>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4">
        {collections.map((collection) => (
          <Link
            key={collection.id}
            href={`/collections/${collection.slug}`}
            className="group relative block aspect-[3/4] overflow-hidden bg-gray-900 lg:aspect-[3/5]"
          >
            {collection.coverImageKey ? (
              <Image
                src={getImageUrl(collection.coverImageKey)}
                alt={collection.name}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                sizes="(max-width: 1024px) 50vw, 25vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-gray-700 to-gray-900 text-6xl font-bold text-white/20">
                {collection.name.charAt(0)}
              </div>
            )}

            {/* Soft shade at the bottom so the text stays readable */}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />

            <div className="absolute bottom-0 left-0 p-5 sm:p-7">
              <h3 className="text-base font-semibold uppercase tracking-[0.08em] text-white sm:text-lg">
                {collection.name}
              </h3>
              <span className="mt-4 inline-block border border-white px-6 py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-white transition-colors duration-300 group-hover:bg-white group-hover:text-black sm:text-xs">
                View Collection
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
