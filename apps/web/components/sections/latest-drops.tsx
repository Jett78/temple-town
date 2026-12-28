import Link from "next/link";
import { getNewArrivals } from "@/actions/homepage-actions";
import ProductCard from "@/components/product-card";

/**
 * Latest Drops (Draft 1 p.10): newest products, 4 in a row on white,
 * small letter-spaced header, VIEW ALL underlined at right.
 */
export default async function LatestDrops() {
  const products = await getNewArrivals(4);
  if (products.length === 0) return null;

  return (
    <section className="bg-white px-4 py-14 sm:px-8 lg:px-12">
      <div className="flex items-baseline justify-between">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] sm:text-[13px] sm:tracking-[0.25em] text-gray-900">
          Latest Drops
        </h2>
        <Link
          href="/products"
          className="text-xs font-medium uppercase tracking-[0.2em] sm:text-[13px] sm:tracking-[0.25em] text-gray-900 underline underline-offset-4 hover:opacity-60"
        >
          View All
        </Link>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
