import {
  getCategories,
  getNewArrivals,
  getProductsByCategory,
} from "@/actions/homepage-actions";
import { getActiveFlashSaleProducts } from "@/actions/flash-sale-action";
import ProductTabs, { type ProductTab } from "@/components/sections/product-tabs";

/**
 * "Shop by Category" — sits directly below the hero. Category tabs with
 * the products of the selected category below. Categories come from the
 * dashboard; only categories that actually have products get a tab (a
 * tab appears on its own once products are added to that category).
 */
export default async function CategoryProducts() {
  const [categories, allProducts, flashSaleProducts] = await Promise.all([
    getCategories(),
    getNewArrivals(8),
    getActiveFlashSaleProducts(),
  ]);

  const sorted = [...categories].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  );

  const perCategory = await Promise.all(
    sorted.map(async (category) => ({
      id: category.id,
      name: category.name,
      products: await getProductsByCategory(category.id, 8),
    }))
  );

  const tabs: ProductTab[] = [
    { id: "all", name: "All", products: allProducts },
    ...perCategory.filter((tab) => tab.products.length > 0),
  ];

  // Nothing to browse yet — hide the section entirely.
  if (tabs.length <= 1 && allProducts.length === 0) return null;
  if (perCategory.every((tab) => tab.products.length === 0)) return null;

  return (
    <ProductTabs
      title="Shop by Category"
      tabs={tabs}
      flashSaleProducts={flashSaleProducts}
      viewAllParam="categoryId"
    />
  );
}
