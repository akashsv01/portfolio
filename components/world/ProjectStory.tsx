import type { Study } from "@/lib/studies";
import { ProjectCover, ProjectWalkthrough, presentations } from "./interiors/ProjectExhibit";
import { ProjectReading } from "./interiors/ProjectReading";

export default function ProjectStory({ p }: { p: Study }) {
  const view = presentations[p.slug];
  return (
    <article>
      <ProjectCover study={p} story />
      <section className="project-challenge">
        <h2>{view.design}</h2>
        <div>
          <p>{p.problem}</p>
          {view.comparison && (
            <>
              <p>{p.decision}</p>
              <p className="project-stack">{p.skills.join(" · ")}</p>
            </>
          )}
        </div>
      </section>
      <ProjectWalkthrough study={p} story />
      <ProjectReading p={p} story />
    </article>
  );
}
