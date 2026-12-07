import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/supabase/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/onboarding", "/api/", "/auth/", "/reset-password", "/preview"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
