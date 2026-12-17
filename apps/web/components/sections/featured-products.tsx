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
     <div className="mb-14 mt-16 text-center">
          <Link
            href="/products?isFeatured=true"
            className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-900 underline underline-offset-4 transition-colors hover:text-gray-500"
          >
            Shop Collection
          </Link>
        </div>
   </div>
    
  );
}
