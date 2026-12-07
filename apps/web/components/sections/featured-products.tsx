import { getFeaturedProducts } from "@/actions/homepage-actions";
import ProductSlider from "@/components/product-slider";
import Link from "next/link";

export default async function FeaturedProducts() {
  const products = await getFeaturedProducts();

  if (products.length === 0) return null;

  return (
   <div>
     <ProductSlider
      products={products}
      title="Best Sellers"
      subtitle="Our Picks"
    />
     <div className="my-14 text-center">
          <Link
            href="/products?isFeatured=true"
            className="inline-block bg-black px-12 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-gray-800"
          >
            Shop Collection
          </Link>
        </div>
   </div>
    
  );
}
