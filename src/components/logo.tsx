import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="Health.AI home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="12" fill="none" stroke="var(--line)" strokeWidth="5" />
        <circle cx="16" cy="16" r="12" fill="none" stroke="var(--mint)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray="75.4" strokeDashoffset="22" transform="rotate(-90 16 16)" />
      </svg>
      <span>Health<b>.AI</b></span>
    </Link>
  );
}
