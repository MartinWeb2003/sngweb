import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { landings } from "@/config/landings";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.siteUrl;
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...landings.map((l) => ({ url: `${base}/${l.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${base}/privatnost`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
