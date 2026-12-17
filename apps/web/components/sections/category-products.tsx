import { getNewArrivals } from "@/actions/homepage-actions";
import { getActiveFlashSaleProducts } from "@/actions/flash-sale-action";
import ProductTabs, { type ProductTab } from "@/components/sections/product-tabs";

/**
 * Latest products — sits directly below the hero (Step 84).
 * No heading and no category tabs: the newest products only,
 * 4 visible and the rest in the slider (8 fetched, as before).
 */
export default async function CategoryProducts() {
  const [latestProducts, flashSaleProducts] = await Promise.all([
    getNewArrivals(8),
    getActiveFlashSaleProducts(),
  ]);

  if (latestProducts.length === 0) return null;

  const tabs: ProductTab[] = [
    { id: "latest", name: "Latest", products: latestProducts },
  ];

  return (
    <ProductTabs
      tabs={tabs}
      flashSaleProducts={flashSaleProducts}
      viewAllParam={null}
      hideTabs
      plainViewAll
    />
  );
}
