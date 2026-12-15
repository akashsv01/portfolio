import { ArrowUpRight, MapPin } from "lucide-react";
import { studies, type Study } from "@/lib/studies";
import { building } from "@/lib/world";

/** The reading surface under a project room: verified case notes. */
export function ProjectReading({ p }: { p: Study }) {
  const site = building(p.slug);
  const related = studies
    .filter((o) => o !== p && (building(o.slug).group === site.group || p.skills.some((s) => o.skills.includes(s))))
    .sort((a, b) => b.skills.filter((s) => p.skills.includes(s)).length - a.skills.filter((s) => p.skills.includes(s)).length)
    .slice(0, 3);
  return (
    <section className="caseNotes" aria-label={p.name + " case notes"}>
      <dl>
        <div>
          <dt>The problem</dt>
          <dd>{p.problem}</dd>
        </div>
        <div>
          <dt>The approach</dt>
          <dd>{p.decision}</dd>
        </div>
        <div>
          <dt>My contribution</dt>
          <dd>{p.contribution}</dd>
        </div>
        <div>
          <dt>Outcome</dt>
          <dd>{p.outcome}</dd>
        </div>
        <div>
          <dt>Stack</dt>
          <dd className="stack">{p.skills.join(" / ")}</dd>
        </div>
      </dl>
      <div className="caseLinks">
        <a href={"/projects/" + p.slug}>
          Full case study with architecture <ArrowUpRight size={16} />
        </a>
      </div>
      <h3>Next door</h3>
      <div className="neighbours">
        {related.map((o) => (
          <a href={"#" + o.slug} key={o.slug}>
            <MapPin size={16} />
            {o.name}
            <small>{o.domain}</small>
          </a>
        ))}
      </div>
    </section>
  );
}
