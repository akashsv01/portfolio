import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { studies } from "@/lib/studies";
import { locate, places, project } from "@/lib/world";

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
  const order = study ? studies.map((s) => s.slug) : places.map((d) => d.id);
  const index = order.indexOf(study?.slug ?? district?.id ?? place);
  const back = study ? "Project City" : "island";
  const sibling = (step: number) => {
    const target = order[(index + order.length + step) % order.length];
    const label =
      (step < 0 ? "Previous" : "Next") +
      (study ? " project, " : " destination, ") +
      title(target);
    return (
      <a href={"#" + target} aria-label={label} title={label}>
        {step < 0 ? (
          <ChevronLeft size={18} />
        ) : (
          <>
            <span>{title(target)}</span>
            <ChevronRight size={18} />
          </>
        )}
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
      <div className="dest-crumb">
        <span>
          Akash World <ChevronRight size={14} />
        </span>
        {study ? "Project City" : district?.site} <ChevronRight size={14} />{" "}
        <strong aria-current="page">{title(place)}</strong>
      </div>
      <nav aria-label={study ? "Adjacent projects" : "Nearby destinations"}>
        {sibling(-1)}
        {sibling(1)}
      </nav>
    </div>
  );
}
