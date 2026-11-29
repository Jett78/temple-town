import { getRelatedProducts } from "@/actions/product-action";
import RelatedProducts from "@/components/product/related-products";

/**
 * Server component: fetches related products on its own and is rendered
 * inside a <Suspense> boundary, so the product page paints immediately
 * and this section streams in when its data is ready.
 */
export default async function RelatedProductsSection({ productId }: { productId: string }) {
  const products = await getRelatedProducts(productId, 8);
  return <RelatedProducts products={products} />;
}
