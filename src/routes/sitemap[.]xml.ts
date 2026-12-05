import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "";

interface SitemapEntry {
  path: string;
  changefreq?: string;
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/write", changefreq: "weekly", priority: "0.9" },
          { path: "/image", changefreq: "weekly", priority: "0.9" },
          { path: "/video", changefreq: "weekly", priority: "0.8" },
          { path: "/tools", changefreq: "monthly", priority: "0.8" },
          { path: "/editor", changefreq: "monthly", priority: "0.8" },
          { path: "/ads", changefreq: "monthly", priority: "0.8" },
          { path: "/clothing", changefreq: "monthly", priority: "0.8" },
          { path: "/library", changefreq: "weekly", priority: "0.8" },
          { path: "/publish", changefreq: "weekly", priority: "0.8" },
          { path: "/schedule", changefreq: "weekly", priority: "0.8" },
          { path: "/analytics", changefreq: "weekly", priority: "0.7" },
          { path: "/settings", changefreq: "monthly", priority: "0.5" },
          { path: "/privacy", changefreq: "yearly", priority: "0.3" },
          { path: "/terms", changefreq: "yearly", priority: "0.3" },
        ];
        const urls = entries.map(
          (e) =>
            `  <url>\n    <loc>${BASE_URL}${e.path}</loc>\n${e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>\n` : ""}${e.priority ? `    <priority>${e.priority}</priority>\n` : ""}  </url>`,
        );
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
