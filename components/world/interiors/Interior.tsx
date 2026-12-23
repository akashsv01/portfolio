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

const readingTitles: Record<string, string> = {
  about: "More about Akash",
  experience: "Full work history and recommendations",
  testimonials: "Recommendations",
  automation: "Explore the technical skills behind the projects",
  education: "Academic record",
  contact: "Contact details and message form",
  honors: "All awards and certifications",
  certifications: "Academic awards",
};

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
  const reading = useRef<HTMLDetailsElement>(null);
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

  function read(id?: string) {
    const section = reading.current;
    if (!section) return;
    section.open = true;
    const target =
      (id && section.querySelector<HTMLElement>("#" + id)) || section;
    if (target instanceof HTMLDetailsElement) target.open = true;
    const focus = target.querySelector<HTMLElement>("summary, h2") ?? target;
    if (focus.tagName !== "SUMMARY") focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
    focus.scrollIntoView({ block: "start", behavior: "instant" });
  }

  useEffect(() => {
    const el = article.current;
    if (!el) return;
    el.scrollTop = 0;
    el.focus({ preventScroll: true });
    // A direct link to the credentials opens on the credentials.
    if (place === "certifications")
      el.querySelector(".dest-options")?.scrollIntoView({
        block: "start",
        behavior: "instant",
      });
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
      {place === "skills" ? content : study ? (
        <ProjectExhibit key={place} study={study} night={night} />
      ) : district && isDistrict(district.id) ? (
        <DistrictExhibit
          key={place}
          district={district.id}
          place={place}
          night={night}
          read={read}
        />
      ) : null}
      {place !== "skills" && content &&
        (study ? (
          <div className="dest-reading reading chapter">{content}</div>
        ) : (
          <details
            key={"reading-" + place}
            className="dest-appendix"
            ref={reading}
            open={place === "testimonials"}
          >
            <summary>{readingTitles[place] ?? "Read more"}</summary>
            <div className="dest-reading reading chapter">{content}</div>
          </details>
        ))}

    </article>
  );
}
