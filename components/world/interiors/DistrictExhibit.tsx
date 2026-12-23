import Image from "next/image";
import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Mail,
} from "lucide-react";
import { personal, experiences, education } from "@/lib/data";
import { certifications } from "@/lib/certifications";
import { honors } from "@/lib/honors";
import { studies } from "@/lib/studies";
import { building, project } from "@/lib/world";
import { Room, type District } from "./Room";
import { Workflow } from "./Workflow";

type Props = {
  district: District;
  place: string;
  night: boolean;
  read: (id?: string) => void;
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
const jobs = [...experiences].reverse();
const observations = [
  {
    slug: "terp",
    label: "Course planning",
    ask: "How does a model know which courses count toward a degree?",
    start: 2,
  },
  {
    slug: "phishing",
    label: "Image classification",
    ask: "What can a familiar logo reveal that the email text alone might miss?",
    start: 2,
  },
  {
    slug: "tidewell",
    label: "Voice check-ins",
    ask: "How does a spoken check-in turn into a transcript and a follow-up?",
    start: 1,
  },
];
const events = honors.filter(item=>item.projectSlug);
const awards = honors.filter(item=>!item.projectSlug);

function Gallery({ credentials }: { credentials: boolean }) {
  const [index, select] = useState(0);
  const entries = credentials ? certifications : awards;
  const item = entries[index];
  const badge = "badgeImage" in item;
  const image = badge ? item.badgeImage : item.imageSrc;
  const name = badge ? item.name : item.title;
  const label = credentials ? "certification" : "award";
  return (
    <div className="dest-gallery">
      {image ? (
        <a
          className="dest-print"
          href={image}
          target="_blank"
          rel="noopener"
          aria-label={"Open full size " + name}
        >
          <Image width={560} height={380} src={image} alt={name} unoptimized />
        </a>
      ) : (
        !badge && (
          <div className="dest-inscription">
            <strong>{item.organization}</strong>
            <span>{item.dateLine}</span>
          </div>
        )
      )}
      <div>
        <div aria-live="polite" aria-atomic="true">
          <span className="dest-meta">
            {badge
              ? item.issuer + " · " + item.issued
              : item.organization + " · " + item.dateLine}
          </span>
          <h3>{name}</h3>
          <p>{badge ? item.skills.join(" · ") : item.description}</p>
          {(badge || image) && (
            <a
              href={badge ? item.credentialUrl : image!}
              target="_blank"
              rel="noopener"
            >
              {badge ? "Verify credential" : "View certificate"}{" "}
              <ArrowUpRight size={16} />
            </a>
          )}
        </div>
        <div className="dest-pager">
          <button
            type="button"
            aria-label={"Previous " + label}
            onClick={() =>
              select((index + entries.length - 1) % entries.length)
            }
          >
            <ChevronLeft size={18} />
          </button>
          <span className="dest-meta">
            {index + 1} / {entries.length}
          </span>
          <button
            type="button"
            onClick={() => select((index + 1) % entries.length)}
          >
            Next {label} <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function DistrictExhibit({ district, place, night, read }: Props) {
  const [choice, select] = useState(
    place === "certifications"
      ? 1
      : district === "experience"
        ? jobs.length - 1
        : 0,
  );
  const scene = { district, night, active: choice, onSelect: select };

  switch (district) {
    case "about": {
      const stop = profile[choice];
      return (
        <>
          <Room {...scene}>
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
          <section className="dest-section">
            <div className="dest-track" role="group" aria-label="About Akash">
              {profile.map((s, i) => (
                <button
                  key={s.label}
                  type="button"
                  aria-pressed={choice === i}
                  onClick={() => select(i)}
                >
                  <span className="dest-meta" aria-hidden="true">
                    0{i + 1}
                  </span>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="dest-spread" aria-live="polite">
              <h3>{stop.title}</h3>
              <div>
                <p>{stop.body}</p>
                <a href={"#" + stop.to}>
                  {stop.link} <ArrowRight size={17} />
                </a>
              </div>
            </div>
          </section>
        </>
      );
    }
    case "experience": {
      const job = jobs[choice];
      return (
        <>
          <Room {...scene}>
            <h2>Career Towers</h2>
            <p>
              From automating data processing at S&amp;P Global to
              troubleshooting production networks at Cisco.
            </p>
            <div className="dest-actions">
              <button type="button" onClick={() => read("testimonials")}>
                Read recommendations <ArrowDown size={16} />
              </button>
            </div>
          </Room>
          <section className="dest-section">
            <div
              className="dest-tenure"
              role="group"
              aria-label="Career timeline"
            >
              {jobs.map((e, i) => (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={choice === i}
                  onClick={() => select(i)}
                >
                  <strong>
                    {e.company}
                    {e.id === "cisco-intern" ? " internship" : ""}
                  </strong>
                  <span className="dest-meta">{e.period}</span>
                </button>
              ))}
            </div>
            <div className="dest-spread" aria-live="polite">
              <div>
                <h3>{job.role}</h3>
                <span className="dest-meta">{job.location}</span>
              </div>
              <div>
                <p>{job.points[0]}</p>
                {place === "testimonials" ? (
                  job.points.slice(1).map((point) => <p key={point}>{point}</p>)
                ) : (
                  <button type="button" onClick={() => read(job.id)}>
                    See all contributions <ArrowDown size={16} />
                  </button>
                )}
              </div>
            </div>
          </section>
        </>
      );
    }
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
              <Workflow key={topic.slug} study={study} start={topic.start} />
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
            </div>
          </section>
        </>
      );
    }
    case "education":
      return (
        <>
          <Room {...scene}>
            <h2>University Campus</h2>
            <p>
              Computer science in Hyderabad and graduate software engineering in
              College Park.
            </p>
          </Room>
          <section className="dest-section dest-degrees" aria-label="Degrees">
            {education.map((degree, i) => (
              <div key={degree.id}>
                <button
                  type="button"
                  aria-pressed={choice === i}
                  onClick={() => select(i)}
                >
                  <span className="dest-meta">{degree.period}</span>
                  <strong>{degree.role}</strong>
                </button>
                <p>{degree.company}</p>
                <strong>{degree.points[0]}</strong>
                {choice === i && <p aria-live="polite">{degree.points[1]}</p>}
                <a href={i ? "#honors" : "#terp"}>
                  {i ? "See recognition" : "Explore TerpPlanner"}{" "}
                  <ArrowRight size={16} />
                </a>
              </div>
            ))}
          </section>
        </>
      );
    case "honors":
      return (
        <>
          <Room {...scene}>
            <h2>Hall of Distinction</h2>
            <p>
              Explore my hackathon projects, academic awards and Cisco certifications.
            </p>
          </Room>
          <section className="dest-section">
            <div className="eventSpread">
              {events.map(item=><article key={item.id}>
                 <span className="dest-meta">{item.dateLine}</span>
                 <h3>{item.organization} <span>— {item.title}</span></h3>
                 <p>{item.description}</p>
                 <div className="dest-actions">
                  <a href={"#" + item.projectSlug}>{project(item.projectSlug!)?.name} <ArrowRight size={16}/></a>
                  <a href={item.link} target="_blank" rel="noopener noreferrer">{item.id === "devfest-dc" ? "My LinkedIn post" : "Tanmayee’s LinkedIn post"} <ArrowUpRight size={16}/></a>
                 </div>
              </article>)}
            </div>
            <div className="dest-options" role="group" aria-label="Collections">
              {["Awards", "Certifications"].map((label, index) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={choice === index}
                  onClick={() => select(index)}
                >
                  {label}
                </button>
              ))}
            </div>
            <Gallery key={choice} credentials={choice === 1} />
          </section>
        </>
      );
    case "contact":
      return (
        <Room {...scene}>
          <h2>Collaboration Harbour</h2>
          <p>{personal.status}</p>
          <div className="dest-actions">
            <a className="dest-primary" href={"mailto:" + personal.email}>
              {personal.email} <Mail size={17} />
            </a>
          </div>
          <div className="dest-actions">
            <a href={personal.linkedin} target="_blank" rel="noopener">
              LinkedIn <ArrowUpRight size={16} />
            </a>
            <a href={personal.github} target="_blank" rel="noopener">
              GitHub <ArrowUpRight size={16} />
            </a>
            <a href={personal.resumePath} target="_blank" rel="noopener">
              Resume <ArrowUpRight size={16} />
            </a>
          </div>
          <p className="dest-note" aria-live="polite">
            {choice === 0
              ? "Email me about a role or a collaboration."
              : "Find my work on GitHub or connect on LinkedIn."}
          </p>
        </Room>
      );
  }
}
