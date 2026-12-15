import type { MetadataRoute } from "next";
import { studies } from "@/lib/studies";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/recruiter", ...studies.map((p) => "/projects/" + p.slug)].map(
    (path) => ({ url: "https://www.akashsvora.dev" + path }),
  );
}
