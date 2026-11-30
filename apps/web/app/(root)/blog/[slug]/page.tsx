import { notFound } from "next/navigation";
import Link from "next/link";
import { getBlogBySlug, getAllBlogSlugs, getBlogs } from "@/actions/blog-action";
import { getCompanyProfile } from "@/actions/company-profile-action";
import BackButton from "@/components/buttons/back-button";
import SocialShare from "@/components/buttons/social-share-button";
import { BlogCard } from "@/components/blog-card";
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

/** First ~190 characters of the article, used as the standfirst. */
function lede(html: string): string {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 190) return text;
  const cut = text.slice(0, 190);
  return cut.slice(0, cut.lastIndexOf(" ")) + "…";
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
  const standfirst = lede(blog.description || "");

  const [profile, latest] = await Promise.all([
    getCompanyProfile().catch(() => null),
    getBlogs({ take: 4, isActive: true }).catch(() => []),
  ]);
  const author = profile?.companyName?.trim() || "Admin";
  const related = latest.filter((post) => post.slug !== blog.slug).slice(0, 3);

  return (
    <article className="min-h-screen bg-white">
      {/* Header — centred, editorial */}
      <div className="mx-auto max-w-screen px-4 pt-12 sm:px-6 lg:px-12">
        <BackButton />

        <div className="mx-auto max-w-3xl pt-10 text-center sm:pt-14">
          <Link
            href="/blog"
            className="text-[11px] font-bold uppercase tracking-[0.25em] text-gray-400 transition-colors hover:text-gray-900"
          >
            Our Journal
          </Link>

          <h1 className="mt-5 text-4xl font-medium leading-[1.15] tracking-tight text-gray-900 sm:text-5xl">
            {blog.title}
          </h1>

          <div className="mt-6 flex items-center justify-center gap-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">
            <time dateTime={new Date(blog.createdAt).toISOString()}>
              {formatDate(blog.createdAt)}
            </time>
            <span className="h-0.5 w-0.5 rounded-full bg-gray-300" />
            <span>{readTime(blog.description || "")}</span>
          </div>

          {standfirst.length > 40 && (
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-500">
              {standfirst}
            </p>
          )}
        </div>
      </div>

      {/* Cover — wide, like a magazine */}
      {imageUrl && (
        <div className="mx-auto max-w-screen px-4 pt-10 sm:px-6 sm:pt-12 lg:px-12">
          <figure className="relative aspect-[16/9] overflow-hidden bg-[#f6f6f6]">
            <Image
              src={imageUrl}
              alt={blog.title}
              fill
              className="object-cover"
              sizes="100vw"
              priority
            />
          </figure>
        </div>
      )}

      {/* Content */}
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div
          className="prose prose-lg prose-gray max-w-none prose-headings:font-medium prose-headings:tracking-tight prose-a:text-gray-900 prose-a:underline prose-a:underline-offset-4 prose-blockquote:border-l-0 prose-blockquote:pl-0 prose-blockquote:text-center prose-blockquote:font-display prose-blockquote:text-3xl prose-blockquote:font-semibold prose-blockquote:not-italic prose-blockquote:text-gray-900 prose-img:w-full"
          dangerouslySetInnerHTML={{
            __html: blog.description || "<p>No content available.</p>",
          }}
        />
      </div>

      {/* Footer */}
      <div className="mx-auto max-w-2xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
              Written by
            </p>
            <p className="mt-1 text-sm font-bold text-gray-900">{author}</p>
          </div>
          <SocialShare slug={blog.slug} title={blog.title} />
        </div>
      </div>

      {/* More from the Journal */}
      {related.length > 0 && (
        <section className="border-t border-gray-200">
          <div className="mx-auto max-w-screen px-4 py-16 sm:px-6 sm:py-20 lg:px-12">
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
              Keep Reading
            </p>
            <h2 className="font-display mt-4 text-[30px] font-semibold leading-none text-gray-900 md:text-[36px]">
              More from the Journal
            </h2>

            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((post) => (
                <BlogCard key={post.id} blog={post} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
