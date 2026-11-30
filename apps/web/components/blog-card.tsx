import { Blog } from "@/types/blog";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function getImageSrc(path: string): string {
  if (path.startsWith("/") || path.startsWith("http")) return path;
  return `/${path}`;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").trim();
}

function FeaturedCard({ blog }: { blog: Blog }) {
  const imageUrl = getImageSrc(blog.imageKey || "/images/blog-placeholder.png");

  return (
    <Link href={`/blog/${blog.slug}`} className="group block">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="relative aspect-[3/2] overflow-hidden bg-[#f6f6f6]">
          <Image
            src={imageUrl}
            alt={blog.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>

        <div>
          <div className="flex items-center gap-3">
            <time
              dateTime={new Date(blog.createdAt).toISOString()}
              className="text-[11px] font-bold uppercase tracking-widest text-gray-400"
            >
              {formatDate(blog.createdAt)}
            </time>
            <span className="bg-gray-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">
              Featured
            </span>
          </div>

          <h2 className="mt-4 text-2xl font-medium leading-snug tracking-tight text-gray-900 decoration-gray-900 underline-offset-4 group-hover:underline sm:text-3xl">
            {blog.title}
          </h2>

          {blog.description && (
            <p className="mt-4 text-[15px] leading-relaxed text-gray-500 line-clamp-3">
              {stripHtml(blog.description)}
            </p>
          )}

          <div className="mt-6 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-900">
            Read article
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function DefaultCard({ blog }: { blog: Blog }) {
  const imageUrl = getImageSrc(blog.imageKey || "/images/blog-placeholder.png");

  return (
    <Link href={`/blog/${blog.slug}`} className="group flex h-full flex-col">
      <div className="relative aspect-[3/2] overflow-hidden bg-[#f6f6f6]">
        <Image
          src={imageUrl}
          alt={blog.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>

      <div className="flex flex-1 flex-col pt-5">
        <time
          dateTime={new Date(blog.createdAt).toISOString()}
          className="text-[11px] font-bold uppercase tracking-widest text-gray-400"
        >
          {formatDate(blog.createdAt)}
        </time>

        <h3 className="mt-2.5 text-[17px] font-medium leading-snug text-gray-900 decoration-gray-900 underline-offset-4 line-clamp-2 group-hover:underline">
          {blog.title}
        </h3>

        {blog.description && (
          <p className="mt-2.5 text-sm leading-relaxed text-gray-500 line-clamp-2">
            {stripHtml(blog.description)}
          </p>
        )}

        <div className="mt-auto pt-5">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gray-900">
            Read more
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

const BlogCard = ({
  blog,
  featured = false,
}: {
  blog: Blog;
  featured?: boolean;
}) => {
  if (featured) {
    return <FeaturedCard blog={blog} />;
  }
  return <DefaultCard blog={blog} />;
};

export { BlogCard };
export default BlogCard;
