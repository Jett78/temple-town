import { BlogCard } from "@/components/blog-card";
import NoData from "@/components/no-data";
import type { Blog } from "@/types/blog";

export default function BlogList({ posts }: { posts: Blog[] }) {
  return (
    <section className="py-14 sm:py-20">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        {posts.length === 0 ? (
          <NoData title="blog posts" />
        ) : (
          <>
            {posts[0] && <BlogCard blog={posts[0]} featured />}

            <div className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {posts.slice(1).map((post) => (
                <BlogCard key={post.id} blog={post} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
