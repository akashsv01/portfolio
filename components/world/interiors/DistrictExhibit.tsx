import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { personal, experiences, education, story, teaching } from "@/lib/data";
import { certifications } from "@/lib/certifications";
import { academicAwards, hackathons, honors } from "@/lib/honors";
import { lab } from "@/lib/brand";
import { project } from "@/lib/world";
import { Enlarge } from "@/components/ui/Enlarge";
import { CareerPath } from "../CareerPath";
import { Mark } from "../Mark";
import { Recommendations } from "../Recommendations";
import { IntelligenceLab } from "./IntelligenceLab";
import { RouteMap } from "./RouteMap";
import { Room, type District } from "./Room";
import "@/app/journey.css";

type Props = {
  district: District;
  night: boolean;
  children?: ReactNode;
};

/** Where each part of the story leads next. */
const storyLinks: Record<string, [string, string] | undefined> = {
  background: ["experience", "See my experience"],
  work: ["projects", "Explore my projects"],
  next: ["contact", "Get in touch"],
};
/** Experience artwork runs left to right in time. The page reads newest first. */
const jobAt = (target: number) => experiences[experiences.length - 1 - target];
const labStops = ["lab-agents", "lab-multimodal", "lab-voice"];
const medal = honors.find((item) => item.id === "vce-gold-medal")!;
/** Projects made for a course, with the course code recorded in the repository. */
const coursework: Record<string, [slug: string, note: string][]> = {
  masters: [
    ["healthcare", "ENPM818T, Data Storage and Databases"],
    ["terrapin-events", "ENPM613"],
    ["phishing", "ENPM703, Fundamentals of AI and Deep Learning"],
    ["poetry", "ENPM611"],
  ],
  bachelors: [
    ["delightful-drips", "Theme-based project"],
    ["traffic-signs", "Neural networks"],
    ["movie-mania", "Web development"],
  ],
};
/** Intrinsic sizes keep the page still while the scans load. */
const certificateSize: Record<string, { width: number; height: number }> = {
  "vce-gold-medal": { width: 691, height: 1024 },
  "young-leader": { width: 678, height: 1024 },
  "csi-volunteer": { width: 687, height: 1024 },
};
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

export function DistrictExhibit({ district, night, children }: Props) {
  const [choice, select] = useState(
    district === "experience" ? experiences.length - 1 : 0,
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
          <Room {...scene} onSelect={lead(["work", "approach", "next"])}>
            <h2>Hi, I’m Akash.</h2>
            <p>
              I’m a software engineer and a graduate student at the University
              of Maryland. I like making complicated things easier to work with.
            </p>
            <div className="dest-actions">
              <a
                className="dest-primary"
                href={personal.resumePath}
                target="_blank"
                rel="noopener"
              >
                Resume <ArrowUpRight size={17} />
              </a>
              <a href="#contact">
                Contact me <ArrowRight size={17} />
              </a>
            </div>
          </Room>
          <div className="dest-section about-story">
            {story.map((part) => (
              <section key={part.id} id={part.id}>
                <h3>{part.title}</h3>
                <div>
                  {part.body.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                  {storyLinks[part.id] && (
                    <a href={"#" + storyLinks[part.id]![0]}>
                      {storyLinks[part.id]![1]} <ArrowRight size={17} />
                    </a>
                  )}
                </div>
              </section>
            ))}
          </div>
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
              I started by automating data work at S&amp;P Global. At Cisco I
              went from intern to engineer.
            </p>
            <div className="dest-actions">
              <button type="button" onClick={() => reveal("testimonials")}>
                Read recommendations <ArrowDown size={16} />
              </button>
            </div>
          </Room>
          <section className="dest-section" aria-label="Work history">
            <CareerPath ids />
          </section>
          <section className="dest-section" id="testimonials">
            <Recommendations />
          </section>
        </>
      );
    case "skills":
      return (
        <>
          <Room
            {...scene}
            onSelect={lead(skillAreas.map((area) => "skills-directory-" + area))}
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
    case "automation":
      return (
        <>
          <Room {...scene} onSelect={lead(labStops)}>
            <h2>{lab}</h2>
            <p>
              <strong>Making intelligence useful.</strong> I explore how
              intelligent systems can make complex information easier to
              understand, automate repetitive work, and help people make better
              decisions.
            </p>
          </Room>
          <IntelligenceLab />
        </>
      );
    case "education":
      return (
        <>
          <Room {...scene} onSelect={lead(education.map((d) => d.id))}>
            <h2>University Campus</h2>
            <p>
              Two degrees, two countries. I studied computer science in Hyderabad
              and moved to Maryland for software engineering.
            </p>
          </Room>
          <section className="dest-section" aria-label="From Hyderabad to Maryland">
            <RouteMap night={night} />
          </section>
          {[...education].reverse().map((degree) => (
            <section
              key={degree.id}
              id={degree.id}
              className="dest-section campus"
              data-medal={degree.id === "bachelors"}
            >
              <div className="campus-name">
                <Mark company={degree.company} />
                <div>
                  <h3>{degree.company}</h3>
                  <p className="path-meta">
                    {degree.period} · {degree.location}
                  </p>
                </div>
              </div>
              <div className="campus-body">
                <h4>{degree.role}</h4>
                {degree.points.map((point) => (
                  <p key={point}>{point}</p>
                ))}
                <h5>Projects from this chapter</h5>
                <ul>
                  {coursework[degree.id].map(([slug, note]) => (
                    <li key={slug}>
                      <a href={"#" + slug}>{project(slug)!.name}</a>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
                {degree.id === "masters" && (
                  <a href="#experience">
                    More about my work as a {teaching.role.toLowerCase()}{" "}
                    <ArrowRight size={16} />
                  </a>
                )}
              </div>
              {degree.id === "bachelors" && (
                <Enlarge
                  className="certificate"
                  src={medal.imageSrc!}
                  alt={"Certificate for the " + medal.title}
                  title={medal.title!}
                  {...certificateSize[medal.id]}
                />
              )}
            </section>
          ))}
        </>
      );
    case "honors":
      return (
        <>
          <Room {...scene} onSelect={lead(["certifications", "awards"])}>
            <h2>Hall of Distinction</h2>
            <p>Certifications, academic awards and hackathons.</p>
          </Room>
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
                  <h4>{item.name}</h4>
                  <p>{item.issuer}</p>
                  <span className="dest-meta">Issued {item.issued}</span>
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
              {academicAwards.map((item) => (
                <article key={item.id}>
                  <Enlarge
                    className="certificate"
                    src={item.imageSrc!}
                    alt={"Certificate for the " + item.title}
                    title={item.title!}
                    label="View certificate"
                    {...certificateSize[item.id]}
                  />
                  <div>
                    <h4>{item.title}</h4>
                    <strong>{item.organization}</strong>
                    <span className="dest-meta">{item.dateLine}</span>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <section className="dest-section" id="hackathons">
            <h3>Hackathons</h3>
            <div className="eventSpread">
              {hackathons.map((item) => (
                <article key={item.id}>
                  <h4>{item.organization}</h4>
                  <p className="dest-meta">
                    {item.title && <strong>{item.title} · </strong>}
                    {item.dateLine}
                  </p>
                  <p>{item.description}</p>
                  {item.projectSlug && (
                    <div className="dest-actions">
                      <a href={"#" + item.projectSlug}>
                        {project(item.projectSlug)?.name} <ArrowRight size={16} />
                      </a>
                      <a href={item.link} target="_blank" rel="noopener noreferrer">
                        LinkedIn post <ArrowUpRight size={16} />
                      </a>
                    </div>
                  )}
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
            <h2>Let’s talk.</h2>
            <p>
              I’m looking for full-time software and AI engineering roles
              starting in 2027. If you have one in mind, or a question about
              something you saw here, write to me.
            </p>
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
