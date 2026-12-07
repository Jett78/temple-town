import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { getCollectionBySlug } from "@/actions/collection-action";
import { getImageUrl } from "@/lib/utils";
import { getActiveFlashSaleProducts } from "@/actions/flash-sale-action";
import ProductCard from "@/components/product-card";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return { title: "Collection" };
  return {
    title: collection.name,
    description: `Shop the ${collection.name} at Temple Town.`,
  };
}

export default async function CollectionPage({ params }: PageProps) {
  const { slug } = await params;
  const [collection, flashSaleProducts] = await Promise.all([
    getCollectionBySlug(slug),
    getActiveFlashSaleProducts(),
  ]);

  if (!collection) notFound();

  const products = collection.products || [];

  return (
    <main className="py-14 sm:py-20">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        {collection.imageKey && (
          <div className="relative mb-12 aspect-[21/9] w-full overflow-hidden bg-gray-100">
            <Image
              src={getImageUrl(collection.imageKey)}
              alt={collection.name}
              fill
              className="object-cover"
              sizes="100vw"
              priority
            />
          </div>
        )}

        {/* Header */}
        <div className="mb-12 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-gray-400">
            Collection
          </p>
          <h1 className="mt-3 font-display text-[36px] font-semibold leading-none text-gray-900 md:text-[44px]">
            {collection.name}
          </h1>
          <p className="mt-4 text-sm text-gray-500">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => {
              const productVariantIds = product.variants?.map((v) => v.id) || [];
              const flashSale =
                flashSaleProducts.find((fp) =>
                  productVariantIds.includes(fp.variantId)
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
        ) : (
          <div className="py-16 text-center">
            <p className="text-sm text-gray-400">
              No products in this collection yet — check back soon.
            </p>
            <Link
              href="/products"
              className="mt-8 inline-block bg-black px-12 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-gray-800"
            >
              Shop All Products
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
