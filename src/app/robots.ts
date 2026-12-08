import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/potvrda", "/admin", "/plati", "/hvala"] },
    sitemap: `${siteConfig.siteUrl}/sitemap.xml`,
  };
}
