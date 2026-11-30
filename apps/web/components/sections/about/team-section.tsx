import { getTeamMembers } from "@/actions/team-action";
import TeamCard from "./team-card";

export default async function TeamSection() {
  const teamMembers = await getTeamMembers();

  if (teamMembers.length === 0) return null;

  return (
    <section className="border-t border-gray-200 py-20 sm:py-24">
      <div className="mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
          Our Team
        </p>
        <h2 className="font-display mt-4 text-[30px] font-semibold leading-none text-gray-900 md:text-[36px]">
          The People Behind the Prints
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-gray-500">
          A small Kathmandu studio — designing, printing and packing every
          order ourselves.
        </p>

        <div className="mt-12 grid gap-px border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {teamMembers.map((member) => (
            <TeamCard key={member.id} member={member} />
          ))}
        </div>
      </div>
    </section>
  );
}
