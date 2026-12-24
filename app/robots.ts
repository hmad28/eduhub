// app/robots.ts
import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/dashboard", "/exam/result", "/exam/start", "/learn", "/settings", "/teacher"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
