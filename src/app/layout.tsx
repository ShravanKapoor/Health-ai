import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import { headers } from "next/headers";
import { MotionConfig } from "motion/react";
import { PointerLight } from "@/components/pointer-light";
import { ErrorListener } from "@/components/error-listener";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Health.AI: calorie tracking that feels alive", template: "%s · Health.AI" },
  description: "Track calories and macros in seconds, see your day fill up, and build healthier habits. Free.",
  applicationName: "Health.AI",
  appleWebApp: { capable: true, title: "Health.AI", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eaf6f0" },
    { media: "(prefers-color-scheme: dark)", color: "#061719" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers renders every page per request, so each one gets a fresh CSP nonce.
  await headers();
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body>
        <div className="aurora" aria-hidden="true"><i /><i /><i /><i /></div>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
        <PointerLight />
        <ErrorListener />
      </body>
    </html>
  );
}
