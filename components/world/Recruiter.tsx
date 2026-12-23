"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, Download, Mail } from "lucide-react";
import Skills from "@/components/sections/Skills";
import Icon from "@/components/ui/Icon";
import { education, experiences, personal, projects } from "@/lib/data";
import { certifications } from "@/lib/certifications";
import { honors } from "@/lib/honors";
import "@/app/professional.css";

const sections = [
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["skills", "Skills"],
  ["education", "Education"],
  ["recognition", "Recognition"],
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
      <a href={personal.github}>
        <Icon name="github" /> GitHub
      </a>
      <a href={personal.linkedin}>
        <Icon name="linkedin" /> LinkedIn
      </a>
    </div>
  );
}

function Experience() {
  return experiences.map((job) => (
    <article key={job.id} className="profileEntry">
      <div>
        <h3>{job.company}</h3>
        <p className="profileDate">{job.period}</p>
        <p>{job.location}</p>
      </div>
      <div>
        <h4>{job.role}</h4>
        <ul>
          {job.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
    </article>
  ));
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
          <article key={project.slug} className="profileEntry profileFeature">
            {(project.screen || project.slug === "terrapin-events") && (
              <Image
                src={project.screen ?? project.image}
                alt={
                  project.caption ?? "Illustration of the campus event pavilion"
                }
                width={1440}
                height={900}
                unoptimized
              />
            )}
            <div>
              <h3>
                <ProjectLink project={project} />
              </h3>
              <p className="profileMeta">
                {project.role} · {project.skills.join(" · ")}
              </p>
              <p>{project.desc}</p>
              <p>{project.contribution}</p>
            </div>
          </article>
        ))}
      <ul className="profileIndex">
        {projects
          .filter((p) => !p.featured)
          .map((project) => (
            <li key={project.slug}>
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

function Recognition({ prefix }: { prefix: string }) {
  return (
    <>
      <h2 id={prefix + "certifications"}>Certifications</h2>
      <ul className="profileCertificates">
        {certifications.map((credential) => (
          <li key={credential.id}>
            <a href={credential.credentialUrl}>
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
                  {credential.issuer} · {credential.issued}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <h2 id={prefix + "honors"}>Hackathons &amp; achievements</h2>
      {honors.map((honor) => {
        const project = projects.find((p) => p.slug === honor.projectSlug);
        return (
          <article key={honor.id} className="profileEntry profileHonor">
            <div>
              <h3>{honor.organization}</h3>
              <p className="profileDate">{honor.dateLine}</p>
            </div>
            <div>
              <h4>{honor.title}</h4>
              <p>{honor.description}</p>
              <div className="profileEvidence">
                {project && <ProjectLink project={project} />}
                {honor.link && (
                  <a href={honor.link}>
                    {honor.projectSlug === "omnipitch"
                      ? "Tanmayee Maram’s LinkedIn post"
                      : "LinkedIn post"}
                  </a>
                )}
                {honor.imageSrc && (
                  <a
                    href={honor.imageSrc}
                    aria-label={`View certificate for ${honor.title}`}
                  >
                    View certificate
                  </a>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </>
  );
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
            I built AI tools to help Cisco engineers diagnose network issues and
            automated data processing at S&amp;P Global.
          </p>
          <p>{personal.subTagline}</p>
          <ProfileLinks />
        </div>
      </header>
      <SectionNav embedded={embedded} prefix={prefix} />
      <div className="profileBody">
        <section id={prefix + "experience"} tabIndex={-1}>
          <h2>Experience</h2>
          <Experience />
          <Link
            className="profileRecommendations"
            id={prefix + "testimonials"}
            href="/#testimonials"
            prefetch={false}
          >
            Read recommendations from Cisco colleagues
          </Link>
        </section>
        <section id={prefix + "projects"} tabIndex={-1}>
          <h2>Engineering projects</h2>
          <Projects />
        </section>
        <Skills id={prefix + "skills"} recruiter />
        <section id={prefix + "education"} tabIndex={-1}>
          <h2>Education</h2>
          {education.map((degree) => (
            <article className="profileEntry profileDegree" key={degree.id}>
              <div>
                <h3>{degree.company}</h3>
                <p className="profileDate">{degree.period}</p>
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
        <section id={prefix + "recognition"} tabIndex={-1}>
          <Recognition prefix={prefix} />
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
