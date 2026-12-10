import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductDetailClient from "@/components/product-detail-client";
import { Suspense } from "react";
import { getProductBySlug, getAllActiveProductSlugs } from "@/actions/product-action";
import RelatedProductsSection from "@/components/product/related-products-section";
import { getActiveFlashSaleProducts } from "@/actions/flash-sale-action";
import { getCompanyProfile } from "@/actions/company-profile-action";

export async function generateStaticParams() {
  const slugs = await getAllActiveProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  return {
    title: product.name,
    description: product.description?.replace(/<[^>]*>/g, "").slice(0, 100),
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;

  // Flash sales do not depend on the product, so start that fetch NOW and
  // let it run in parallel with the product fetch instead of after it.
  const flashSalePromise = getActiveFlashSaleProducts();
  const profilePromise = getCompanyProfile();

  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const flashSaleProducts = await flashSalePromise;
  const profile = await profilePromise;

  const productVariantIds = product.variants?.map((v) => v.id) || [];
  const flashSale = flashSaleProducts.find((fp) =>
    productVariantIds.includes(fp.variantId)
  ) || null;

  return (
    <ProductDetailClient
      product={product}
      sizeGuide={profile?.sizeGuide ?? null}
      sizeGuideImageUrl={profile?.sizeGuideImageUrl ?? null}
      flashSale={flashSale}
      relatedSlot={
        // Related products are below the fold: they no longer block the
        // page — the product renders first and this streams in when ready.
        <Suspense fallback={null}>
          <RelatedProductsSection productId={product.id} />
        </Suspense>
      }
    />
  );
}
