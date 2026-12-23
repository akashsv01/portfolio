import Image from "next/image";
import { studies, type Study } from "@/lib/studies";
import { StoryLink, StoryReturn } from "../ProjectNavigation";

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

/** Named links, so nobody has to guess where an arrow goes. */
export function ProjectPager({ slug, story = false }: { slug: string; story?: boolean }) {
  const index = studies.findIndex((item) => item.slug === slug);
  const previous = studies[(index + studies.length - 1) % studies.length];
  const next = studies[(index + 1) % studies.length];
  const link = (to: Study, label: string) => {
    const content = (
      <>
        <span>{label}</span>
        <strong>{to.name}</strong>
      </>
    );
    return story ? (
      <StoryLink slug={to.slug}>{content}</StoryLink>
    ) : (
      <a href={"#" + to.slug}>{content}</a>
    );
  };
  return (
    <nav className="project-end" aria-label="Continue exploring projects">
      {link(previous, "Previous project")}
      {story ? (
        <StoryReturn slug={slug} />
      ) : (
        <a href="#projects">
          <span>All projects</span>
          <strong>Back to Project City</strong>
        </a>
      )}
      {link(next, "Next project")}
    </nav>
  );
}
