import { MessageCircle, Calendar } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import type { TeamMember } from "@/types/team";

interface TeamCardProps {
  member: TeamMember;
}

export default function TeamCard({ member }: TeamCardProps) {
  return (
    <Link
      href={`/about/team/${member.slug}`}
      className="group block bg-white p-7 transition-colors hover:bg-gray-50"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative">
          {member.avatar ? (
            <Image
              src={member.avatar}
              alt={member.name}
              width={96}
              height={96}
              className="size-24 rounded-full object-cover"
            />
          ) : (
            <div className="flex size-24 items-center justify-center rounded-full bg-gray-900 text-3xl font-bold text-white">
              {member.name.charAt(0).toUpperCase()}
            </div>
          )}
          {member.whatsappUrl && (
            <span className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full bg-gray-900 text-white">
              <MessageCircle className="size-4" />
            </span>
          )}
        </div>

        <h3 className="mt-5 text-base font-bold text-gray-900 group-hover:underline group-hover:underline-offset-4">
          {member.name}
        </h3>

        {member.designation && (
          <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
            {member.designation}
          </p>
        )}

        {member.joinedDate && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-400">
            <Calendar className="size-3.5" />
            <span>
              Joined{" "}
              {new Date(member.joinedDate).toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
