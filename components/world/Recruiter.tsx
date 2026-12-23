"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, ArrowUpRight, Download, Mail } from "lucide-react";
import Skills from "@/components/sections/Skills";
import Icon from "@/components/ui/Icon";
import { education, personal, projects, story } from "@/lib/data";
import { certifications } from "@/lib/certifications";
import { academicAwards, hackathons } from "@/lib/honors";
import { toolsIn } from "@/lib/technology";
import { TechList } from "@/components/ui/Technology";
import { Enlarge } from "@/components/ui/Enlarge";
import { CareerPath } from "./CareerPath";
import { Mark } from "./Mark";
import { Recommendations } from "./Recommendations";
import "@/app/professional.css";

const sections = [
  ["about", "About"],
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["skills", "Skills"],
  ["education", "Education"],
  ["certifications", "Certifications"],
  ["awards", "Awards"],
  ["hackathons", "Hackathons"],
  ["testimonials", "Recommendations"],
  ["contact", "Contact"],
];

function Jump({
  to,
  embedded,
  children,
}: {
  to: string;
  embedded: boolean;
  children: ReactNode;
}) {
  if (!embedded) return <a href={`#${to}`}>{children}</a>;

  function jump() {
    const section = document.getElementById(to);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <button type="button" onClick={jump} aria-controls={to}>
      {children}
    </button>
  );
}

function SectionNav({
  embedded,
  prefix,
}: {
  embedded: boolean;
  prefix: string;
}) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState("");

  useEffect(() => {
    const bar = nav.current!;
    const surface = bar.closest(".recruiterSurface");
    const scroller = surface ?? document;
    const page = surface ?? document.documentElement;
    const targets = sections.map(([id]) =>
      document.getElementById(prefix + id)!,
    );
    function update() {
      const top =
        (surface?.getBoundingClientRect().top ?? 0) + bar.offsetHeight + 32;
      const atEnd = page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
      const active = targets.findLast(
        (target) => target.getBoundingClientRect().top <= top,
      );
      setCurrent(atEnd ? prefix + "contact" : (active?.id ?? ""));
    }
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      scroller.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [prefix]);

  return (
    <nav className="profileNav" aria-label="Recruiter sections" ref={nav}>
      <ul>
        {sections.map(([id, label]) => (
          <li
            key={id}
            aria-current={current === prefix + id ? "location" : undefined}
          >
            <Jump embedded={embedded} to={prefix + id}>
              {label}
            </Jump>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ProfileLinks() {
  return (
    <div className="profileLinks">
      <a className="profileResume" href={personal.resumePath} download>
        <Download aria-hidden="true" size={17} /> Resume
      </a>
      <a href={`mailto:${personal.email}`}>
        <Mail aria-hidden="true" size={18} /> Email
      </a>
      <a href={personal.linkedin} target="_blank" rel="noopener">
        <Icon name="linkedin" /> LinkedIn
      </a>
      <a href={personal.github} target="_blank" rel="noopener">
        <Icon name="github" /> GitHub
      </a>
    </div>
  );
}

function ProjectLink({ project }: { project: (typeof projects)[number] }) {
  return (
    <Link href={`/projects/${project.slug}?from=recruiter`} prefetch={false}>
      {project.name}
    </Link>
  );
}

function Projects() {
  return (
    <>
      {projects
        .filter((p) => p.featured)
        .map((project) => (
          <article
            key={project.slug}
            id={"project-" + project.slug}
            className="profileEntry profileFeature"
          >
            <Image
              src={project.screen ?? project.image}
              alt={project.caption ?? "Illustration of the campus event pavilion"}
              width={1440}
              height={900}
              unoptimized
            />
            <div>
              <h3>
                <ProjectLink project={project} />
              </h3>
              <p className="profileMeta">
                {project.role} · {project.year}
              </p>
              <p>{project.desc}</p>
              <p>{project.contribution}</p>
              <TechList names={toolsIn(project.slug).slice(0, 6)} />
            </div>
          </article>
        ))}
      <ul className="profileIndex">
        {projects
          .filter((p) => !p.featured)
          .map((project) => (
            <li key={project.slug} id={"project-" + project.slug}>
              <Image
                src={project.thumbnail}
                alt=""
                width={108}
                height={72}
                unoptimized
              />
              <div>
                <ProjectLink project={project} />
                <span className="profileMeta">
                  {project.role} · {project.year}
                </span>
              </div>
              <p>{project.desc}</p>
            </li>
          ))}
      </ul>
    </>
  );
}

function Certifications() {
  return (
    <ul className="profileCertificates">
      {certifications.map((credential) => (
        <li key={credential.id}>
          <a href={credential.credentialUrl} target="_blank" rel="noopener">
            <Image
              src={credential.badgeImage}
              width={64}
              height={64}
              alt=""
              unoptimized
            />
            <span>
              <strong>{credential.name}</strong>
              <span className="profileDate">
                {credential.issuer} · Issued {credential.issued}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Awards() {
  return (
    <ul className="profileAwards">
      {academicAwards.map((award) => (
        <li key={award.id}>
          <Enlarge
            className="certificate"
            src={award.imageSrc!}
            alt={"Certificate for the " + award.title}
            title={award.title!}
            label="View certificate"
            width={687}
            height={1024}
          />
          <div>
            <h3>{award.title}</h3>
            <p className="profileMeta">
              {award.organization} · {award.dateLine}
            </p>
            <p>{award.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Hackathons() {
  return hackathons.map((event) => {
    const project = projects.find((p) => p.slug === event.projectSlug);
    return (
      <article key={event.id} className="profileEntry profileHonor">
        <div>
          <h3>{event.organization}</h3>
          <p className="profileDate">{event.dateLine}</p>
        </div>
        <div>
          {event.title && <h4>{event.title}</h4>}
          <p>{event.description}</p>
          <div className="profileEvidence">
            {project && <ProjectLink project={project} />}
            {event.link && (
              <a href={event.link} target="_blank" rel="noopener">
                LinkedIn post <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </article>
    );
  });
}

export default function Recruiter({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const prefix = embedded ? "recruiter-" : "";
  return (
    <article
      className="profileReader"
      data-embedded={embedded}
      aria-labelledby={prefix + "name"}
    >
      <header className="profileIntro" id={prefix + "about"} tabIndex={-1}>
        <div>
          <h1 id={prefix + "name"}>{personal.name}</h1>
          <p className="profileRole">
            {personal.title} <span>{personal.location}</span>
          </p>
          <p>
            I’m looking for full-time software and AI engineering roles starting
            in 2027. I spent two years at Cisco building automation and AI
            tools for engineers, after internships at Cisco and S&amp;P Global.
          </p>
          <p>
            M.S. in Software Engineering, University of Maryland. Expected May
            2027.
          </p>
          <ProfileLinks />
        </div>
      </header>
      <SectionNav embedded={embedded} prefix={prefix} />
      <div className="profileBody">
        <section id={prefix + "about"} tabIndex={-1}>
          <h2>About</h2>
          {story
            .find((part) => part.id === "work")!
            .body.map((text) => (
              <p key={text}>{text}</p>
            ))}
        </section>
        <section id={prefix + "experience"} tabIndex={-1}>
          <h2>Experience</h2>
          <CareerPath assistantship={false} />
        </section>
        <section id={prefix + "projects"} tabIndex={-1}>
          <h2>Projects</h2>
          <Projects />
        </section>
        <Skills id={prefix + "skills"} recruiter />
        <section id={prefix + "education"} tabIndex={-1}>
          <h2>Education</h2>
          {education.map((degree) => (
            <article className="profileEntry profileDegree" key={degree.id}>
              <div className="profileSchool">
                <Mark company={degree.company} />
                <div>
                  <h3>{degree.company}</h3>
                  <p className="profileDate">{degree.period}</p>
                </div>
              </div>
              <div>
                <h4>{degree.role}</h4>
                {degree.points.map((point) => (
                  <p key={point}>{point}</p>
                ))}
              </div>
            </article>
          ))}
        </section>
        <section id={prefix + "certifications"} tabIndex={-1}>
          <h2>Certifications</h2>
          <Certifications />
        </section>
        <section id={prefix + "awards"} tabIndex={-1}>
          <h2>Academic awards</h2>
          <Awards />
        </section>
        <section id={prefix + "hackathons"} tabIndex={-1}>
          <h2>Hackathons</h2>
          <Hackathons />
        </section>
        <section id={prefix + "testimonials"} tabIndex={-1}>
          <Recommendations level={2} />
        </section>
        <footer
          className="profileContact"
          id={prefix + "contact"}
          tabIndex={-1}
        >
          <h2>Contact</h2>
          <p>{personal.status}</p>
          <a className="profileEmail" href={`mailto:${personal.email}`}>
            {personal.email}
          </a>
          <ProfileLinks />
          <Jump embedded={embedded} to={prefix + "about"}>
            <ArrowUp aria-hidden="true" size={16} /> Back to top
          </Jump>
        </footer>
      </div>
    </article>
  );
}
