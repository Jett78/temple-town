"use client";

import Link from "next/link";
import { Phone, Mail, MapPin, MessageCircle } from "lucide-react";

interface ContactInfoProps {
  companyInfo: {
    companyName?: string;
    address?: string;
    phoneNumber?: string;
    email?: string;
    whatsappNumber?: string;
    [key: string]: unknown;
  } | null;
}

const ContactInfo = ({ companyInfo }: ContactInfoProps) => {
  const phoneNumber = companyInfo?.phoneNumber || "+977-9800000000";
  const email = companyInfo?.email || "info@nextjs.com";
  const address = companyInfo?.address || "Kathmandu, Nepal";
  const whatsappNumber = companyInfo?.whatsappNumber || "+977-9800000000";

  const item = [
    {
      icon: <Phone className="h-5 w-5" strokeWidth={1.5} />,
      title: "Call Us",
      desc: phoneNumber,
      href: `tel:${phoneNumber.replace(/[^0-9+]/g, "")}`,
    },
    {
      icon: <Mail className="h-5 w-5" strokeWidth={1.5} />,
      title: "Email Us",
      desc: email,
      href: `mailto:${email}`,
    },
    {
      icon: <MapPin className="h-5 w-5" strokeWidth={1.5} />,
      title: "Visit Us",
      desc: address,
      href: null,
    },
    {
      icon: <MessageCircle className="h-5 w-5" strokeWidth={1.5} />,
      title: "WhatsApp",
      desc: whatsappNumber,
      href: `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}`,
    },
  ];

  return (
    <div className="text-white">
      <h2 className="font-display text-[26px] font-medium uppercase tracking-wide leading-none text-white md:text-[32px]">
        Contact Information
      </h2>
      <p className="mb-8 mt-3 text-sm leading-relaxed text-gray-400">
        Reach us through any of these channels — whichever is easiest for
        you.
      </p>

      <div className="divide-y divide-white/15">
        {item.map((info, index) => {
          const content = (
            <div className="group flex items-start gap-4 py-5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center bg-white/10 text-white transition-colors duration-200 group-hover:bg-white/20">
                {info.icon}
              </span>

              <div className="flex-1 pt-0.5">
                <h3 className="mb-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                  {info.title}
                </h3>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-white">
                  {info.desc}
                </p>
              </div>
            </div>
          );

          if (info.href) {
            return (
              <Link
                key={index}
                href={info.href}
                target={info.href.startsWith("http") ? "_blank" : undefined}
                rel={info.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="block"
              >
                {content}
              </Link>
            );
          }

          return <div key={index}>{content}</div>;
        })}
      </div>
    </div>
  );
};

export default ContactInfo;
