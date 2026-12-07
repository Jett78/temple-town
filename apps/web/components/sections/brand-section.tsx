import { getBrands } from "@/actions/brand-action";
import { getProductsByBrand } from "@/actions/homepage-actions";
import { getActiveFlashSaleProducts } from "@/actions/flash-sale-action";
import ProductTabs, { type ProductTab } from "@/components/sections/product-tabs";

/**
 * "Shop by Brand" — brand tabs with the products of the selected brand
 * below, same pattern as Shop by Category. Every active brand from the
 * dashboard gets a tab; a brand with no products yet shows a short note
 * instead of a grid, so a newly added brand is visible right away.
 */
export default async function BrandSection() {
  const [brands, flashSaleProducts] = await Promise.all([
    getBrands(),
    getActiveFlashSaleProducts(),
  ]);

  if (brands.length === 0) return null;

  const tabs: ProductTab[] = await Promise.all(
    brands.map(async (brand) => ({
      id: brand.id,
      name: brand.name,
      products: await getProductsByBrand(brand.id, 8),
    }))
  );

  return (
    <ProductTabs
      title="Shop by Brand"
      tabs={tabs}
      flashSaleProducts={flashSaleProducts}
      viewAllParam="brandId"
      emptyText="No products in this brand yet — check back soon."
    />
  );
}
