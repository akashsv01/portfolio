import Image from "next/image";
import { studies, type Study } from "@/lib/studies";
import { StoryLink } from "../ProjectNavigation";
import { presentations } from "./ProjectExhibit";

// Pair work by the engineering question, including projects in other districts.
const related: Record<string, string[]> = {
  "terrapin-events": ["healthcare", "movie-mania"],
  kickoff: ["omnipitch", "terrapin-events"],
  omnipitch: ["kickoff", "tidewell"],
  tidewell: ["snaptask", "healthcare"],
  terp: ["healthcare", "snaptask"],
  phishing: ["traffic-signs", "biteright"],
  healthcare: ["terrapin-events", "poetry"],
  snaptask: ["biteright", "terp"],
  poetry: ["healthcare", "phishing"],
  biteright: ["snaptask", "phishing"],
  "movie-mania": ["kickoff", "healthcare"],
  "delightful-drips": ["traffic-signs", "tidewell"],
  "traffic-signs": ["phishing", "delightful-drips"],
};

export function RelatedProjects({
  slug,
  story = false,
}: {
  slug: string;
  story?: boolean;
}) {
  const Heading = story ? "h2" : "h3";
  return (
    <nav className="project-related" aria-label="Related projects">
      <Heading>Related projects</Heading>
      {related[slug].map((id) => {
        const project = studies.find((item) => item.slug === id);
        if (!project) return null;
        const content = (
          <>
            <Image
              src={project.thumbnail}
              width={108}
              height={72}
              unoptimized
              alt=""
            />
            <span>
              <strong>{project.name}</strong>
              {project.domain}
            </span>
          </>
        );
        return story ? (
          <StoryLink key={id} slug={id}>
            {content}
          </StoryLink>
        ) : (
          <a href={"#" + id} key={id}>
            {content}
          </a>
        );
      })}
    </nav>
  );
}

/** The world inserts these notes immediately after the interactive exhibit. */
export function ProjectReading({
  p,
  story = false,
}: {
  p: Study;
  story?: boolean;
}) {
  const Heading = story ? "h2" : "h3";
  return (
    <div className="project-edition project-reading">
      <section
        className="project-notes"
        aria-label={p.name + " project details"}
      >
        <div>
          <Heading>My contribution</Heading>
          <p>{p.contribution}</p>
        </div>
        <div>
          <Heading>{presentations[p.slug].result}</Heading>
          <p>{p.outcome}</p>
        </div>
      </section>
      <RelatedProjects slug={p.slug} story={story} />
    </div>
  );
}
