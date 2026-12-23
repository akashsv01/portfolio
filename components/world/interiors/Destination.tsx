import type { ReactNode } from "react";
import { project } from "@/lib/world";
import { Interior } from "./Interior";
import { ProjectReading } from "./ProjectReading";
import "@/app/project-edition.css";

type Props = {
  place: string;
  night: boolean;
  origin: { x: number; y: number } | null;
  pages: Record<string, ReactNode>;
  onBack: () => void;
};

export default function Destination({
  place,
  night,
  origin,
  pages,
  onBack,
}: Props) {
  const study = project(place);
  const section =
    place === "automation"
      ? "skills"
      : place === "certifications"
        ? "honors"
        : place;
  const content = study ? (
    <ProjectReading p={study} />
  ) : (
    <>
      {pages[section]}
      {place === "honors" && pages.certifications}
      {place === "experience" && pages.testimonials}
    </>
  );
  return (
    <Interior
      place={place}
      night={night}
      origin={origin}
      content={content}
      onBack={onBack}
    />
  );
}
