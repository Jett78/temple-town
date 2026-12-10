import { Truck, Banknote, RefreshCcw, ShieldCheck } from "lucide-react";

const reasons = [
  {
    icon: Truck,
    title: "Fast, Fair Delivery",
    description:
      "1–2 working days inside Kathmandu Valley, 2–4 days outside — and delivery is free on every order over Rs 5,000.",
  },
  {
    icon: Banknote,
    title: "Pay Your Way",
    description:
      "Cash on delivery if you prefer to pay at your door, or Khalti and card when you want it done upfront.",
  },
  {
    icon: RefreshCcw,
    title: "7-Day Size Exchange",
    description:
      "Wrong size? Exchange it within 7 days of delivery — unused and with the tags on. One message is all it takes.",
  },
  {
    icon: ShieldCheck,
    title: "Prints That Last",
    description:
      "Every piece is checked before it leaves the studio, and our prints are cured to survive wash after wash.",
  },
];

export default function WhyChooseSection() {
  return (
    <section className="border-t border-gray-200 py-20 sm:py-24">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
          Good to Know
        </p>
        <h2 className="font-display mt-4 text-[26px] font-medium uppercase tracking-wide leading-none text-gray-900 md:text-[32px]">
          Shopping With Us
        </h2>

        <div className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
          {reasons.map((reason) => (
            <div key={reason.title} className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-gray-900 text-white">
                <reason.icon className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-gray-900">
                  {reason.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-500">
                  {reason.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
