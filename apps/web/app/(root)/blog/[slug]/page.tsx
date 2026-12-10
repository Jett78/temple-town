import { notFound } from "next/navigation";
import Link from "next/link";
import { getBlogBySlug, getAllBlogSlugs, getBlogs } from "@/actions/blog-action";
import { getCompanyProfile } from "@/actions/company-profile-action";
import BackButton from "@/components/buttons/back-button";
import SocialShare from "@/components/buttons/social-share-button";
import type { Metadata } from "next";
import type { BlogPostPageProps } from "@/types/components";
import Image from "next/image";

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function readTime(html: string): string {
  const text = html.replace(/<[^>]*>/g, "");
  const words = text.split(/\s+/).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

function getImageSrc(path: string): string {
  if (path.startsWith("/") || path.startsWith("http")) return path;
  return `/${path}`;
}

export async function generateStaticParams() {
  const slugs = await getAllBlogSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);

  if (!blog) {
    return { title: "Blog Not Found" };
  }

  const metaTitle = blog.seoMeta?.metaTitle || blog.title;
  const metaDescription =
    blog.seoMeta?.metaDescription || blog.description || "";
  const ogImage = blog.seoMeta?.ogImageKey || blog.imageKey;

  return {
    title: metaTitle,
    description: metaDescription,
    openGraph: {
      title: blog.seoMeta?.ogTitle || metaTitle,
      description: blog.seoMeta?.metaDescription || metaDescription,
      images: ogImage ? [{ url: ogImage }] : [],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: blog.seoMeta?.ogTitle || metaTitle,
      description: blog.seoMeta?.metaDescription || metaDescription,
      images: ogImage ? [{ url: ogImage }] : [],
    },
    robots: blog.seoMeta?.metaRobots || "index, follow",
    alternates: blog.seoMeta?.canonicalUrl
      ? { canonical: blog.seoMeta.canonicalUrl }
      : undefined,
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);

  if (!blog) {
    notFound();
  }

  const imageUrl = blog.imageKey || blog.seoMeta?.ogImageKey;

  const [profile, latest] = await Promise.all([
    getCompanyProfile().catch(() => null),
    getBlogs({ take: 4, isActive: true }).catch(() => []),
  ]);
  const author = profile?.companyName?.trim() || "Admin";
  const related = latest.filter((post) => post.slug !== blog.slug).slice(0, 3);

  return (
    <article className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        {/* Header — minimal, left-aligned */}
        <div className="pt-10 sm:pt-12">
          <BackButton />

          <div className="border-b border-gray-200 pb-8 pt-8">
            <Link
              href="/blog"
              className="text-[11px] font-bold uppercase tracking-[0.25em] text-gray-400 transition-colors hover:text-gray-900"
            >
              Our Journal
            </Link>

            <h1 className="mt-4 text-3xl font-medium leading-[1.2] tracking-tight text-gray-900 sm:text-4xl">
              {blog.title}
            </h1>

            <div className="mt-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">
              <time dateTime={new Date(blog.createdAt).toISOString()}>
                {formatDate(blog.createdAt)}
              </time>
              <span className="h-0.5 w-0.5 rounded-full bg-gray-300" />
              <span>{readTime(blog.description || "")}</span>
            </div>
          </div>
        </div>

        {/* Cover — same narrow column, modest size */}
        {imageUrl && (
          <figure className="relative mt-8 aspect-[3/2] overflow-hidden bg-[#f6f6f6]">
            <Image
              src={imageUrl}
              alt={blog.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 672px"
              priority
            />
          </figure>
        )}

        {/* Content */}
        <div className="py-10 sm:py-12">
          <div
            className="prose prose-gray max-w-none prose-headings:font-medium prose-headings:tracking-tight prose-a:text-gray-900 prose-a:underline prose-a:underline-offset-4 prose-blockquote:border-l-0 prose-blockquote:pl-0 prose-blockquote:text-center prose-blockquote:font-display prose-blockquote:text-3xl prose-blockquote:font-semibold prose-blockquote:not-italic prose-blockquote:text-gray-900 prose-img:w-full"
            dangerouslySetInnerHTML={{
              __html: blog.description || "<p>No content available.</p>",
            }}
          />
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pb-14 pt-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
              Written by
            </p>
            <p className="mt-1 text-sm font-bold text-gray-900">{author}</p>
          </div>
          <SocialShare slug={blog.slug} title={blog.title} />
        </div>

        {/* More from the Journal — slim list, same column */}
        {related.length > 0 && (
          <section className="border-t border-gray-200 pb-20 pt-10">
            <h2 className="font-display text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
              More from the Journal
            </h2>

            <div className="mt-4 divide-y divide-gray-200">
              {related.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex items-center gap-4 py-4"
                >
                  <span className="relative size-16 shrink-0 overflow-hidden bg-[#f6f6f6]">
                    <Image
                      src={getImageSrc(post.imageKey || "/images/blog-placeholder.png")}
                      alt={post.title}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </span>
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-400">
                      {formatDate(post.createdAt)}
                    </span>
                    <span className="mt-1 block text-[15px] font-medium leading-snug text-gray-900 decoration-gray-900 underline-offset-4 line-clamp-2 group-hover:underline">
                      {post.title}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
