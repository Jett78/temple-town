const pieces = [
  {
    index: "01",
    title: "Graphic Tees",
    description:
      "Soft cotton tees with prints that carry a story — birds, helmets, street scenes. Relaxed fit, made for everyday wear.",
  },
  {
    index: "02",
    title: "Hoodies",
    description:
      "Heavyweight fleece hoodies with the same original artwork. Warm, clean-lined, and easy to throw on with anything.",
  },
  {
    index: "03",
    title: "The Print Stories",
    description:
      "Series like Nothing Extra start as sketches in the studio and end as prints that still look new after many washes.",
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
          The Collection
        </p>
        <h2 className="font-display mt-4 text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
          What We Make
        </h2>

        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
          {pieces.map((piece) => (
            <div key={piece.title} className="border-t border-gray-900 pt-6">
              <span className="text-xs font-medium tracking-[0.2em] text-gray-400">
                {piece.index}
              </span>
              <h3 className="mt-3 text-sm font-bold uppercase tracking-[0.12em] text-gray-900">
                {piece.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-gray-500">
                {piece.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
