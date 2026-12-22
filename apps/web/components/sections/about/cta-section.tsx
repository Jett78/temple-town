import Link from "next/link";

export default function CTASection() {
  return (
    <section className="bg-black py-20 text-center sm:py-24">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-gray-400">
          Just In
        </p>
        <h2 className="font-display mt-4 text-[34px] font-medium uppercase tracking-wide leading-none text-white md:text-[42px]">
          The New Drop Is Live
        </h2>
        <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-gray-400">
          Fresh tees and hoodies with original prints — designed and printed
          in Kathmandu, delivered to your door.
        </p>
        <Link
          href="/products?sortBy=newest"
          className="mt-9 inline-flex h-[52px] items-center bg-white px-9 text-[13px] font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-gray-200"
        >
          Shop the Drop
        </Link>
      </div>
    </section>
  );
}
