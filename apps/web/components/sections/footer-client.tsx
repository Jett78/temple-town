"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CompanyProfile } from "@/types/company-profile";
import { API_ROUTES } from "@/config/api-routes";
import type { Category } from "@/types/category";

interface SocialLink {
  label: string;
  url: string;
}

interface FooterClientProps {
  company: CompanyProfile | null;
  categories: Category[];
  socialLinks: SocialLink[];
}

const LINK_CLASS =
  "text-sm text-gray-400 transition-colors hover:text-white";
const HEADING_CLASS = "font-sans font-semibold text-[15px] leading-tight tracking-wider uppercase text-white";

function ColumnHeading({ children }: { children: React.ReactNode }) {
  return <h3 className={HEADING_CLASS}>{children}</h3>;
}

function LinkList({ links }: { links: { label: string; href: string }[] }) {
  return (
    <ul className="mt-5 space-y-3.5">
      {links.map((link) => (
        <li key={link.label}>
          <Link href={link.href} className={LINK_CLASS}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Newsletter subscribe strip (Step 64) — posts to the public
 *  /newsletter/subscribe endpoint; subscribers are managed in the
 *  dashboard under Newsletter. */
function NewsletterSubscribe() {
  const [email, setEmail] = React.useState("");
  const [state, setState] = React.useState<
    { kind: "idle" } | { kind: "busy" } | { kind: "done"; message: string } | { kind: "error"; message: string }
  >({ kind: "idle" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setState({ kind: "error", message: "Please enter a valid email address." });
      return;
    }
    setState({ kind: "busy" });
    try {
      const res = await fetch(API_ROUTES.NEWSLETTER_SUBSCRIBE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value, source: "footer" }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.message || "Something went wrong. Please try again.");
      }
      setState({ kind: "done", message: json?.message || "Subscribed successfully. Welcome aboard!" });
      setEmail("");
    } catch (err: any) {
      setState({ kind: "error", message: err?.message || "Something went wrong. Please try again." });
    }
  };

  return (
    <div className="mb-8 grid items-center gap-6 border-b border-gray-800 pb-8 lg:grid-cols-2">
      <p className="max-w-md text-sm leading-relaxed text-gray-400">
        New drops, special offers and stories — straight to your inbox. No spam, unsubscribe anytime.
      </p>
      <div className="w-full max-w-md lg:ml-auto">
        <form onSubmit={submit} className="flex">
          <input
            type="text"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (state.kind !== "idle" && state.kind !== "busy") setState({ kind: "idle" });
            }}
            placeholder="Your email address"
            aria-label="Email address for newsletter"
            className="h-11 min-w-0 flex-1 border border-gray-700 bg-transparent px-4 text-sm text-white outline-none transition-colors placeholder:text-gray-500 focus:border-white"
          />
          <button
            type="submit"
            disabled={state.kind === "busy"}
            className="h-11 shrink-0 bg-white px-5 text-[11px] font-medium uppercase tracking-[0.14em] text-black transition-colors hover:bg-gray-200 disabled:opacity-50"
          >
            {state.kind === "busy" ? "Joining…" : "Subscribe to our newsletter"}
          </button>
        </form>
        {state.kind === "done" && <p className="mt-2.5 text-sm text-emerald-600">{state.message}</p>}
        {state.kind === "error" && <p className="mt-2.5 text-sm text-red-500">{state.message}</p>}
      </div>
    </div>
  );
}

/**
 * Footer: "Follow Us" socials at the top, newsletter strip, then link
 * columns. The old bottom row (socials | big logo | copyright) was
 * removed in Step 87. All content is dynamic — categories from the
 * catalogue, contact details and socials from the company profile.
 */
export function FooterClient({
  company,
  categories,
  socialLinks,
}: FooterClientProps) {
  const [contactOpen, setContactOpen] = React.useState(false);
  const companyName = company?.companyName || "Your Brand";

  const shopLinks = [
    { label: "All Products", href: "/products" },
    ...categories.slice(0, 5).map((c) => ({
      label: c.name,
      href: `/products?categoryId=${c.id}`,
    })),
  ];

  const hasContactDetails =
    !!company?.phoneNumber || !!company?.email || !!company?.address;

  return (
    <footer className="bg-black text-white">
      <div className="pb-8 pt-10 mx-auto max-w-screen px-4 sm:px-6 lg:px-12">
        {/* Socials at the top of the footer (Step 87) */}
        {socialLinks.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-[13px] text-gray-500">Follow Us</span>
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-gray-300 transition-colors hover:text-white"
              >
                {social.label}
              </a>
            ))}
          </div>
        )}
        <NewsletterSubscribe />
        {/* Link columns */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Shop — live categories */}
          <div>
            <ColumnHeading>Shop</ColumnHeading>
            <LinkList links={shopLinks} />
          </div>

          {/* Client Services — Contact expands to the profile details */}
          <div>
            <ColumnHeading>Client Services</ColumnHeading>
            <ul className="mt-5 space-y-3.5">
              {hasContactDetails && (
                <li>
                  <button
                    onClick={() => setContactOpen((v) => !v)}
                    className={cn(
                      LINK_CLASS,
                      "inline-flex items-center gap-2",
                    )}
                    aria-expanded={contactOpen}
                  >
                    Contact
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform duration-300",
                        contactOpen && "rotate-180",
                      )}
                    />
                  </button>
                  <div
                    className={cn(
                      "grid transition-all duration-300",
                      contactOpen
                        ? "mt-3 grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="space-y-2 overflow-hidden text-sm text-gray-400">
                      {company?.address && <p>{company.address}</p>}
                      {company?.phoneNumber && (
                        <p>
                          <a
                            href={`tel:${company.phoneNumber.replace(/[^\d+]/g, "")}`}
                            className="hover:text-white"
                          >
                            {company.phoneNumber}
                          </a>
                        </p>
                      )}
                      {company?.email && (
                        <p>
                          <a
                            href={`mailto:${company.email}`}
                            className="hover:text-white"
                          >
                            {company.email}
                          </a>
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              )}
              <li>
                <Link href="/track-order" className={LINK_CLASS}>
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/faq" className={LINK_CLASS}>
                  Help Center
                </Link>
              </li>
              <li>
                <Link href="/contact" className={LINK_CLASS}>
                  Get in Touch
                </Link>
              </li>
            </ul>
          </div>

          {/* The company */}
          <div>
            <ColumnHeading>{companyName}</ColumnHeading>
            <LinkList
              links={[
                { label: "Home", href: "/" },
                { label: "About Us", href: "/about" },
                { label: "Blog", href: "/blog" },
                { label: "Contact", href: "/contact" },
              ]}
            />
          </div>

          {/* Legal */}
          <div>
            <ColumnHeading>Legal Terms</ColumnHeading>
            <LinkList
              links={[
                { label: "Privacy Policy", href: "/privacy" },
                { label: "Terms of Service", href: "/terms" },
              ]}
            />
          </div>
        </div>

      </div>
    </footer>
  );
}
