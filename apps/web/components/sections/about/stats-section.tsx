const stats = [
  { value: "11+", label: "Original designs", suffix: "in the current drop" },
  { value: "M–2XL", label: "Sizes", suffix: "on tees & hoodies" },
  { value: "1–2 days", label: "Delivery", suffix: "inside Kathmandu Valley" },
  { value: "7 days", label: "Size exchange", suffix: "unused, with tags on" },
];

export default function StatsSection() {
  return (
    <section className="border-y border-gray-200">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-14 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-4xl font-light tracking-tight text-gray-900 sm:text-5xl">
                {stat.value}
              </div>
              <div className="mt-2.5 text-[11px] font-bold uppercase tracking-widest text-gray-900">
                {stat.label}
              </div>
              <div className="mt-1 text-xs text-gray-400">{stat.suffix}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
