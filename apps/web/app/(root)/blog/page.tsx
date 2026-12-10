import { getPageSeoForMetadata } from "@/actions/page-seo-action";
import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { getBlogs } from "@/actions/blog-action";
import BlogList from "@/components/sections/blog-list";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeoForMetadata("/blog");

  return {
    title: seo?.metaTitle ?? "Blog",
    description: seo?.metaDescription ?? "",
    openGraph: {
      title: seo?.ogTitle ?? seo?.metaTitle ?? "Blog",
      description: seo?.ogDescription ?? seo?.metaDescription ?? "",
      images: seo?.ogImageKey ? [{ url: seo.ogImageKey }] : [],
    },
  };
}

export default async function BlogPage() {
  const posts = await getBlogs({ take: 50, isActive: true });

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="border-b border-gray-100 bg-white pt-16 pb-12 sm:pt-20 sm:pb-14">
        <div className="relative mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 bg-gray-100 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-gray-500">
              <BookOpen className="h-3 w-3" />
              Blog
            </span>

            <h1 className="font-display mt-4 text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">Our Journal</h1>

            <p className="mt-4 text-base leading-7 text-gray-500">Stories, styling notes and care guides — from the studio, for your everyday rotation.</p>
          </div>
        </div>
      </section>

      <BlogList posts={posts} />
    </div>
  );
}
