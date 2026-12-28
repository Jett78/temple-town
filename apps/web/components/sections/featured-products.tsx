import Link from "next/link";
import { getFeaturedProducts } from "@/actions/homepage-actions";
import ProductCard from "@/components/product-card";

/**
 * Featured Products: same header style as Latest Drops (Draft 1) —
 * small letter-spaced title left, underlined VIEW ALL right.
 * Product card UI unchanged.
 */
export default async function FeaturedProducts() {
  const products = await getFeaturedProducts();
  if (products.length === 0) return null;

  return (
    <section className="bg-white px-4 py-14 sm:px-8 lg:px-12">
      <div className="flex items-baseline justify-between">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] sm:text-[13px] sm:tracking-[0.25em] text-gray-900">
          Featured Products
        </h2>
        <Link
          href="/products?isFeatured=true"
          className="text-xs font-medium uppercase tracking-[0.2em] sm:text-[13px] sm:tracking-[0.25em] text-gray-900 underline underline-offset-4 hover:opacity-60"
        >
          View All
        </Link>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {products.slice(0, 4).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
