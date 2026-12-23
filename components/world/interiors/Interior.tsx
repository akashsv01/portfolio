"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { LocationBar } from "./LocationBar";
import { buildCity } from "@/lib/projectCity";
import { locate, project } from "@/lib/world";
import { DistrictExhibit } from "./DistrictExhibit";
import { ProjectExhibit } from "./ProjectExhibit";
import { isDistrict } from "./Room";

const addresses = buildCity().buildings;
const title = (id: string) =>
  project(id)?.name ??
  (id === "projects" ? "Project City" : (locate(id)?.name ?? id));

type InteriorProps = {
  place: string;
  night: boolean;
  origin: { x: number; y: number } | null;
  content?: ReactNode;
  onBack: () => void;
};

export function Interior({
  place,
  night,
  origin,
  content,
  onBack,
}: InteriorProps) {
  const article = useRef<HTMLElement>(null);
  const study = project(place);
  const district = locate(place);
  const address = study && addresses.find((b) => b.slug === place);
  const name =
    study?.name ??
    (place === "certifications"
      ? "Certifications"
      : place === "testimonials"
        ? "Recommendations"
        : title(place));
  const area = study ? "Project City" : district?.site;

  useEffect(() => {
    const el = article.current;
    if (!el) return;
    el.scrollTop = 0;
    el.focus({ preventScroll: true });
    // Links such as #certifications or #sp open on that part of the page.
    const locateSection = () => {
      const id = location.hash.slice(1);
      const section = id && el.querySelector("#" + CSS.escape(id));
      if (section) section.scrollIntoView({ block: "start", behavior: "instant" });
    };
    locateSection();
    window.addEventListener("hashchange", locateSection);
    return () => window.removeEventListener("hashchange", locateSection);
  }, [place]);

  return (
    <article
      ref={article}
      className="interior destination open"
      data-destination={place}
      data-light={night ? "night" : "day"}
      aria-label={name + " · " + (address?.name ?? area)}
      tabIndex={-1}
      style={
        origin
          ? ({
              "--dest-origin": origin.x + "px " + origin.y + "px",
            } as CSSProperties)
          : undefined
      }
    >
      <LocationBar place={place} leave={onBack} />
      {study ? (
        <>
          <ProjectExhibit key={place} study={study} night={night} />
          {content && (
            <div className="dest-reading reading chapter">{content}</div>
          )}
        </>
      ) : district && isDistrict(district.id) ? (
        <DistrictExhibit
          key={place}
          district={district.id}
          place={place}
          night={night}
        >
          {content}
        </DistrictExhibit>
      ) : null}
    </article>
  );
}
