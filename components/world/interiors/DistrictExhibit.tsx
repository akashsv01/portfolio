import Image from "next/image";
import { useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Mail,
} from "lucide-react";
import { personal, experiences, education } from "@/lib/data";
import { certifications } from "@/lib/certifications";
import { honors } from "@/lib/honors";
import { testimonials } from "@/public/data/testimonials.json";
import { studies } from "@/lib/studies";
import { building, project } from "@/lib/world";
import { Room, type District } from "./Room";
import { Workflow } from "./Workflow";

type Props = {
  district: District;
  place: string;
  night: boolean;
  children?: ReactNode;
};

const profile = [
  {
    label: "What I build",
    title: "Finding a starting point",
    body: "Where in thousands of lines of logs should an engineer start? At Cisco, I built Python scripts and a generative AI tool to help engineers find relevant evidence.",
    link: "Explore my work at Cisco",
    to: "experience",
  },
  {
    label: "How I work",
    title: "Tracing a claim to its source",
    body: "In OmniPitch, you can pause a replay and compare the commentary with the events behind it. I worked on the playback controls, commentary timing and Spanish interface.",
    link: "Visit the broadcast studio",
    to: "omnipitch",
  },
  {
    label: "What’s next",
    title: "From Maryland to my next team",
    body: personal.subTagline + ". " + personal.status,
    link: "Get in touch",
    to: "contact",
  },
];
/** Experience artwork runs left to right in time. The page reads newest first. */
const jobAt = (target: number) => experiences[experiences.length - 1 - target];
const observations = [
  {
    slug: "terp",
    label: "Course planning",
    ask: "How does a model know which courses count toward a degree?",
  },
  {
    slug: "phishing",
    label: "Image classification",
    ask: "What can a familiar logo reveal that the email text alone might miss?",
  },
  {
    slug: "tidewell",
    label: "Voice check-ins",
    ask: "How does a spoken check-in turn into a transcript and a follow-up?",
  },
];
const hackathons = honors.filter((item) => item.projectSlug || item.id === "sih");
const awards = honors.filter((item) => !hackathons.includes(item));
const skillAreas = ["data", "network", "api"];

/** Bring a section of the current page into view and move reading focus there. */
function reveal(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const focus = el.matches("a, input") ? el : (el.querySelector<HTMLElement>("h3, h4") ?? el);
  if (focus !== el || !el.matches("a, input")) focus.tabIndex = -1;
  focus.focus({ preventScroll: true });
  el.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" });
}

export function DistrictExhibit({ district, place, night, children }: Props) {
  const [choice, select] = useState(
    place === "certifications"
      ? 1
      : district === "experience"
        ? experiences.length - 1
        : 0,
  );
  const scene = { district, night, active: choice, onSelect: select };
  /** A landmark in the painting leads to the matching part of the page. */
  const lead = (ids: string[]) => (index: number) => {
    select(index);
    reveal(ids[index]);
  };

  switch (district) {
    case "about":
      return (
        <>
          <Room {...scene} onSelect={lead(profile.map((_, i) => "profile-" + i))}>
            <h2>{personal.name}</h2>
            <p>{personal.intro}</p>
            <div className="dest-actions">
              <a
                className="dest-primary"
                href={personal.resumePath}
                target="_blank"
                rel="noopener"
              >
                View resume <ArrowUpRight size={17} />
              </a>
              <a href="#contact">
                Get in touch <ArrowRight size={17} />
              </a>
            </div>
          </Room>
          <section className="dest-section dest-columns" aria-label="About Akash">
            {profile.map((item, i) => (
              <article key={item.label} id={"profile-" + i}>
                <span className="dest-meta">{item.label}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <a href={"#" + item.to}>
                  {item.link} <ArrowRight size={17} />
                </a>
              </article>
            ))}
          </section>
        </>
      );
    case "experience":
      return (
        <>
          <Room
            {...scene}
            onSelect={lead(experiences.map((_, i) => jobAt(i).id))}
          >
            <h2>Career Towers</h2>
            <p>
              From automating data processing at S&amp;P Global to
              troubleshooting production networks at Cisco.
            </p>
            <div className="dest-actions">
              <button type="button" onClick={() => reveal("testimonials")}>
                Read recommendations <ArrowDown size={16} />
              </button>
            </div>
          </Room>
          <section className="dest-section dest-roles" aria-label="Work history">
            {experiences.map((job) => (
              <article key={job.id} id={job.id}>
                <div>
                  <span className="dest-meta">{job.period}</span>
                  <h3>
                    {job.company}
                    {job.id === "cisco-intern" ? " internship" : ""}
                  </h3>
                  <strong>{job.role}</strong>
                  <span className="dest-meta">{job.location}</span>
                </div>
                <ul>
                  {job.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
          <section className="dest-section" id="testimonials">
            <h3>Recommendations</h3>
            <div className="dest-quotes">
              {testimonials.map((item) => (
                <figure key={item.id}>
                  <blockquote>{item.text}</blockquote>
                  <figcaption>
                    <Image width={48} height={48} src={item.image} alt="" />
                    <div>
                      <a href={item.linkedin} target="_blank" rel="noopener">
                        {item.name} <ArrowUpRight size={15} />
                      </a>
                      <span className="dest-meta">
                        {item.title}
                        {item.company && ", " + item.company}
                      </span>
                      <span className="dest-meta">{item.relationship}</span>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        </>
      );
    case "skills":
      return (
        <>
          <Room
            {...scene}
            onSelect={lead(skillAreas.map((area) => "skills-" + area))}
          >
            <h2>Technology District</h2>
            <p>
              The languages, frameworks and tools I use, each with an example
              from a project or a job.
            </p>
          </Room>
          {children}
        </>
      );
    case "automation": {
      const topic = observations[choice];
      const study = project(topic.slug)!;
      return (
        <>
          <Room {...scene}>
            <h2>AI Observatory</h2>
            <p>
              {topic.ask} Follow the steps in {study.name}.
            </p>
            <div className="dest-actions">
              <a href={"#" + study.slug}>
                Explore {study.name} <ArrowRight size={16} />
              </a>
            </div>
          </Room>
          <section className="dest-section">
            <div
              className="dest-options"
              role="group"
              aria-label="Research exhibit"
            >
              {observations.map((item, index) => (
                <button
                  key={item.slug}
                  type="button"
                  aria-pressed={choice === index}
                  onClick={() => select(index)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="dest-spread">
              <div aria-live="polite">
                <h3>{study.name}</h3>
                <p>{study.desc}</p>
              </div>
              <Workflow key={topic.slug} study={study} />
            </div>
            <div className="dest-index">
              <h4>More AI projects</h4>
              {studies
                .filter(
                  (s) =>
                    building(s.slug).group === "AI" &&
                    !observations.some((o) => o.slug === s.slug),
                )
                .map((s) => (
                  <a key={s.slug} href={"#" + s.slug}>
                    {s.name} <ArrowRight size={16} />
                  </a>
                ))}
              <a href="#skills">
                All technical skills <ArrowRight size={16} />
              </a>
            </div>
          </section>
        </>
      );
    }
    case "education":
      return (
        <>
          <Room {...scene} onSelect={lead(education.map((d) => d.id))}>
            <h2>University Campus</h2>
            <p>
              Computer science in Hyderabad and graduate software engineering in
              College Park.
            </p>
          </Room>
          <section className="dest-section dest-columns" aria-label="Degrees">
            {education.map((degree, i) => (
              <article key={degree.id} id={degree.id}>
                <span className="dest-meta">{degree.period}</span>
                <h3>{degree.role}</h3>
                <strong>{degree.company}</strong>
                {degree.points.map((point) => (
                  <p key={point}>{point}</p>
                ))}
                <a href={i ? "#honors" : "#terp"}>
                  {i ? "See recognition" : "Explore TerpPlanner"}{" "}
                  <ArrowRight size={16} />
                </a>
              </article>
            ))}
          </section>
        </>
      );
    case "honors":
      return (
        <>
          <Room {...scene} onSelect={lead(["awards", "certifications"])}>
            <h2>Hall of Distinction</h2>
            <p>
              My hackathon projects, certifications and academic awards.
            </p>
          </Room>
          <section className="dest-section" aria-label="Hackathons">
            <h3>Hackathons</h3>
            <div className="eventSpread">
              {hackathons.map((item) => (
                <article key={item.id}>
                  <span className="dest-meta">{item.dateLine}</span>
                  <h4>
                    {item.organization} <span>— {item.title}</span>
                  </h4>
                  <p>{item.description}</p>
                  {item.projectSlug && (
                    <div className="dest-actions">
                      <a href={"#" + item.projectSlug}>
                        {project(item.projectSlug)?.name} <ArrowRight size={16} />
                      </a>
                      <a href={item.link} target="_blank" rel="noopener noreferrer">
                        {item.id === "devfest-dc"
                          ? "My LinkedIn post"
                          : "Tanmayee’s LinkedIn post"}{" "}
                        <ArrowUpRight size={16} />
                      </a>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
          <section className="dest-section" id="certifications">
            <h3>Certifications</h3>
            <div className="dest-credentials">
              {certifications.map((item) => (
                <article key={item.id}>
                  <Image
                    width={240}
                    height={150}
                    src={item.badgeImage}
                    alt=""
                    unoptimized
                  />
                  <span className="dest-meta">
                    {item.issuer} · {item.issued}
                  </span>
                  <h4>{item.name}</h4>
                  <p>{item.skills.join(" · ")}</p>
                  <a
                    href={item.credentialUrl}
                    target="_blank"
                    rel="noopener"
                    aria-label={"Verify " + item.name}
                  >
                    Verify credential <ArrowUpRight size={16} />
                  </a>
                </article>
              ))}
            </div>
          </section>
          <section className="dest-section" id="awards">
            <h3>Academic awards</h3>
            <div className="dest-awards">
              {awards.map((item) => (
                <article key={item.id}>
                  {item.imageSrc && (
                    <a
                      href={item.imageSrc}
                      target="_blank"
                      rel="noopener"
                      aria-label={"View certificate for " + item.title}
                    >
                      <Image
                        width={112}
                        height={148}
                        src={item.imageSrc}
                        alt=""
                      />
                    </a>
                  )}
                  <div>
                    <span className="dest-meta">{item.dateLine}</span>
                    <h4>{item.title}</h4>
                    <strong>{item.organization}</strong>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      );
    case "contact":
      return (
        <>
          <Room {...scene} onSelect={lead(["contact-form", "contact-linkedin"])}>
            <h2>Collaboration Harbour</h2>
            <p>{personal.status}</p>
            <div className="dest-actions">
              <a className="dest-primary" href={"mailto:" + personal.email}>
                {personal.email} <Mail size={17} />
              </a>
            </div>
            <div className="dest-actions">
              <a
                id="contact-linkedin"
                href={personal.linkedin}
                target="_blank"
                rel="noopener"
              >
                LinkedIn <ArrowUpRight size={16} />
              </a>
              <a href={personal.github} target="_blank" rel="noopener">
                GitHub <ArrowUpRight size={16} />
              </a>
              <a href={personal.resumePath} target="_blank" rel="noopener">
                Resume <ArrowUpRight size={16} />
              </a>
            </div>
          </Room>
          {children}
        </>
      );
  }
}
