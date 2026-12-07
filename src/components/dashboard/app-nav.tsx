"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Logo } from "@/components/logo";
import { signOut } from "@/app/(auth)/actions";

const LINKS = [
  { href: "/dashboard", label: "Today", soon: false, d: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M12 8v4l3 2" },
  { href: "/dashboard/diary", label: "Diary", soon: false, d: "M6 4h10a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2zM9 8h6M9 12h6" },
  { href: "/dashboard/progress", label: "Progress", soon: false, d: "M4 18l5-6 4 3 7-9" },
  { href: "/dashboard/insights", label: "Insights", soon: false, d: "M12 3l2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5z" },
  { href: "/dashboard/settings", label: "Settings", soon: false, d: "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4" },
];

export function AppNav({ name }: { name: string }) {
  const path = usePathname();
  return (
    <nav className="app-nav glass" aria-label="App">
      <div className="app-logo"><Logo href="/dashboard" /></div>
      <ul>
        {LINKS.map((l) => {
          const active = l.href === "/dashboard" ? path === l.href : path.startsWith(l.href);
          return (
            <li key={l.label}>
              {l.soon ? (
                <span className="app-link soon" aria-disabled="true" title="Coming in the next update">
                  <Icon d={l.d} /><span>{l.label}</span><small>Soon</small>
                </span>
              ) : (
                <Link href={l.href} className="app-link" aria-current={active ? "page" : undefined}>
                  {active && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
                  <Icon d={l.d} /><span>{l.label}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <div className="app-user">
        <span className="avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <span className="app-name">{name}</span>
        <form action={signOut}><button className="btn sign-out" type="submit">Log out</button></form>
      </div>
    </nav>
  );
}

function Icon({ d }: { d: string }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
