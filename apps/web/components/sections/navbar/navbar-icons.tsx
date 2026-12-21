/**
 * Navbar icons drawn to match the client's reference exactly (Step 105):
 * magnifier, head-and-shoulders user, straight shopping bag with an
 * arc handle. Lucide's versions differ (trapezoid bag, squared
 * shoulders), so these are hand-drawn 24x24 stroke icons.
 */
function base(className: string) {
  return {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
}

export function SearchIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <line x1="15.5" y1="15.5" x2="20.5" y2="20.5" />
    </svg>
  );
}

export function UserIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20c1.2-3.6 3.8-5.4 7-5.4s5.8 1.8 7 5.4" />
    </svg>
  );
}

export function BagIcon({ className = "h-[18px] w-[18px]" }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <rect x="4.5" y="8" width="15" height="12.5" rx="1.5" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}
