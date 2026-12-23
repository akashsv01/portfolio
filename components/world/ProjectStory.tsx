import type { Study } from "@/lib/studies";
import { ProjectCover, ProjectDemo, ProjectWalkthrough, presentations } from "./interiors/ProjectExhibit";
import { ProjectReading } from "./interiors/ProjectReading";

export default function ProjectStory({ p }: { p: Study }) {
  const view = presentations[p.slug];
  return (
    <article>
      <ProjectCover study={p} story />
      <section className="project-challenge">
        <h2>{view.design}</h2>
        <p>{p.problem}</p>
      </section>
      <ProjectWalkthrough study={p} story />
      <ProjectDemo study={p} story />
      <ProjectReading p={p} story />
    </article>
  );
}
