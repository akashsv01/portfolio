import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { studies } from "@/lib/studies";
import { atlasOrder, locate, project } from "@/lib/world";
import { brand } from "@/lib/brand";

const title = (key: string) =>
  key === "certifications"
    ? "Certifications"
    : key === "testimonials"
      ? "Recommendations"
      : key === "projects"
        ? "Project City"
        : (project(key)?.name ?? locate(key)?.name ?? key);

export function LocationBar({
  place,
  leave,
}: {
  place: string;
  leave: () => void;
}) {
  const study = project(place);
  const district = locate(place);
  const order = study ? studies.map((s) => s.slug) : atlasOrder;
  const index = order.indexOf(study?.slug ?? district?.id ?? place);
  const back = study ? "Project City" : "the island";
  const sibling = (step: number) => {
    const target = order[(index + order.length + step) % order.length];
    const label =
      (step < 0 ? "Previous" : "Next") +
      (study ? " project, " : " destination, ") +
      title(target);
    return (
      <a href={"#" + target} aria-label={label} title={label}>
        {step < 0 && <ChevronLeft size={18} aria-hidden="true" />}
        <span>{step < 0 ? "Previous" : "Next"}</span>
        {step > 0 && <ChevronRight size={18} aria-hidden="true" />}
      </a>
    );
  };
  return (
    <div className="interiorBar">
      <button
        type="button"
        onClick={leave}
        aria-label={"Back to " + back}
        title={"Back to " + back + " (Esc)"}
      >
        <ArrowLeft size={18} /> Back<span> to {back}</span>
      </button>
      <nav className="dest-crumb" aria-label="Breadcrumb">
        <a href="#home">{brand}</a>
        <ChevronRight size={14} aria-hidden="true" />
        {study ? (
          <a href="#projects">Project City</a>
        ) : (
          district && title(place) !== district.name && (
            <a href={"#" + district.id}>{district.name}</a>
          )
        )}
        {(study || (district && title(place) !== district.name)) && (
          <ChevronRight size={14} aria-hidden="true" />
        )}
        <strong aria-current="page">{title(place)}</strong>
      </nav>
      <nav className="dest-siblings" aria-label={study ? "Adjacent projects" : "Nearby destinations"}>
        {sibling(-1)}
        {sibling(1)}
      </nav>
    </div>
  );
}
