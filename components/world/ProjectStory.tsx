import type { Study } from "@/lib/studies";
import { ProjectBody, ProjectCover } from "./interiors/ProjectExhibit";

export default function ProjectStory({ p }: { p: Study }) {
  return (
    <article>
      <ProjectCover study={p} story />
      <ProjectBody study={p} story />
    </article>
  );
}
