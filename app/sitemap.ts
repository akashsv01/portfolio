import type { MetadataRoute } from "next";
import { studies } from "@/lib/studies";
import { site } from "@/lib/brand";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/recruiter", ...studies.map((p) => "/projects/" + p.slug)].map(
    (path) => ({ url: site + path }),
  );
}
