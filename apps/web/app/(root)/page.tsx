import { Hero } from "@/components/sections/hero";
import { Testimonials } from "@/components/sections/testimonials";
import { FaqSection } from "@/components/sections/faq-section";
import BlogSection from "@/components/sections/blog-section";
import { MidBanner } from "@/components/sections/mid-banner";
import { getBlogs } from "@/actions/blog-action";
import FeaturedProducts from "@/components/sections/featured-products";
import BestSellers from "@/components/sections/best-seller-products";
import BrandSection from "@/components/sections/brand-section";
import CategoryProducts from "@/components/sections/category-products";
import CollectionSection from "@/components/sections/collection-section";
import LatestDrops from "@/components/sections/latest-drops";
import TrustFeatures from "@/components/sections/trust-features";
import WhyChooseUs from "@/components/sections/why-choose-us";
import FlashSaleSection from "@/components/sections/flash-sale-section";
export default async function Home() {
  // const posts = await getBlogs({ take: 3, isActive: true });

  return (
    <>
      <Hero />
      <FeaturedProducts />
      {/* <CategoryProducts /> */}
      <FlashSaleSection />
      <MidBanner />
      {/* <BestSellers /> — retired: Best Sellers are now the dashboard-flagged products in the section below */}
      {/* <WhyChooseUs /> */}
      <BrandSection />
      <CollectionSection />
      <LatestDrops />
      {/* <BlogSection posts={posts} />
      <TrustFeatures />
      <Testimonials />
      <FaqSection /> */}
    </>
  );
}
