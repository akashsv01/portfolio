"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, X } from "lucide-react";
import { buildCity } from "@/lib/projectCity";
import { studies } from "@/lib/studies";
import { locate, places, project } from "@/lib/world";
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
  skills: "Complete skills directory",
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
  onClose: () => void;
};

export function Interior({
  place,
  night,
  origin,
  content,
  onBack,
  onClose,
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
  const order = study ? studies.map((s) => s.slug) : places.map((d) => d.id);
  const index = order.indexOf(study?.slug ?? district?.id ?? place);
  const previous = order[(index + order.length - 1) % order.length];
  const next = order[(index + 1) % order.length];
  const back = study ? "Project City" : "island";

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
      <div className="interiorBar">
        <button type="button" onClick={onBack} aria-label={"Back to " + back}>
          <ArrowLeft size={18} /> Back<span> to {back}</span>
        </button>
        <div className="dest-crumb">
          <span>
            Akash World <ChevronRight size={14} />
          </span>
          {area} <ChevronRight size={14} />{" "}
          <strong aria-current="page">{name}</strong>
        </div>
        <nav aria-label="Nearby destinations">
          <a
            href={"#" + previous}
            aria-label={"Previous destination, " + title(previous)}
          >
            <ChevronLeft size={18} />
          </a>
          <a href={"#" + next} aria-label={"Next destination, " + title(next)}>
            <span>{title(next)}</span>
            <ChevronRight size={18} />
          </a>
        </nav>
        <button
          className="closeRoom"
          type="button"
          onClick={onClose}
          aria-label="Leave building"
        >
          <X size={20} />
        </button>
      </div>
      {study ? (
        <ProjectExhibit key={place} study={study} quarter={address?.quarter} />
      ) : district && isDistrict(district.id) ? (
        <DistrictExhibit
          key={place}
          district={district.id}
          place={place}
          night={night}
          read={read}
        />
      ) : null}
      {content &&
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
      <nav className="dest-more" aria-label="Continue exploring">
        <a href={"#" + previous}>
          <ChevronLeft size={18} /> {title(previous)}
        </a>
        <a href={"#" + next}>
          {title(next)} <ChevronRight size={18} />
        </a>
      </nav>
    </article>
  );
}
