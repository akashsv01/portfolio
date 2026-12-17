import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, Expand, Images } from "lucide-react";
import type { Study } from "@/lib/studies";
import { Workflow } from "./Workflow";

type Presentation = {
  heading: string;
  start: number;
  ground: string;
  ink: string;
  side?: "left";
  evidence?: string;
  evidenceFirst?: boolean;
};

// The illustration bleeds into its own ground. Charts, photos and product
// screens always retain their original proportions, labels and colours.
const presentations: Record<string, Presentation> = {
  kickoff: {
    heading: "How a draw changes the bracket",
    start: 2,
    ground: "#06123c",
    ink: "#fafcff",
    evidence: "Product screen",
  },
  tidewell: {
    heading: "From a voice note to a follow-up",
    start: 1,
    ground: "#021e2d",
    ink: "#ecffff",
    evidence: "Product screen",
    side: "left",
  },
  terp: {
    heading: "How a course makes the plan",
    start: 2,
    ground: "#ffd5b6",
    ink: "#4d201d",
    evidence: "Product screen",
    side: "left",
  },
  snaptask: {
    heading: "From screenshot to calendar",
    start: 3,
    ground: "#b6dcff",
    ink: "#081934",
    evidence: "Product screen",
    evidenceFirst: true,
  },
  "movie-mania": {
    heading: "From catalogue to reservation",
    start: 2,
    ground: "#260608",
    ink: "#fff3df",
    evidence: "Product screen",
  },
  "delightful-drips": {
    heading: "The watering cycle",
    start: 1,
    ground: "#b5d68c",
    ink: "#102819",
    evidence: "Project photo",
    evidenceFirst: true,
  },
  poetry: {
    heading: "Reading the issue history",
    start: 1,
    ground: "#2c0f30",
    ink: "#fff1fb",
    evidence: "Project chart",
    evidenceFirst: true,
    side: "left",
  },
  biteright: {
    heading: "Reading a dish photo",
    start: 1,
    ground: "#005d39",
    ink: "#fffbe4",
    side: "left",
  },
  healthcare: {
    heading: "Routing a request to the right store",
    start: 2,
    ground: "#e9e6e9",
    ink: "#10243b",
  },
  phishing: {
    heading: "Two inputs, one decision",
    start: 2,
    ground: "#420506",
    ink: "#fff8e7",
  },
  "traffic-signs": {
    heading: "From examples to a class label",
    start: 2,
    ground: "#684773",
    ink: "#fffcff",
    side: "left",
  },
};

export function ProjectExhibit({
  study,
  quarter,
}: {
  study: Study;
  quarter?: string;
}) {
  const view = presentations[study.slug];
  const [showEvidence, setShowEvidence] = useState(!!view?.evidenceFirst);
  const evidence = showEvidence && study.screen;
  const [store, selectStore] = useState(0);
  if (!view) return null;

  const colors = {
    "--art-ground": view.ground,
    "--art-ink": view.ink,
  } as CSSProperties;
  const illustration = "Concept illustration";
  const label = [view.evidence, study.caption].filter(Boolean).join(" · ");
  return (
    <div
      className="dest-project"
      style={colors}
      data-side={view.side ?? "right"}
    >
      <section
        className="dest-cover"
        data-media={evidence ? "evidence" : "art"}
      >
        <div className="dest-lead">
          <h2>{study.name}</h2>
          <p className="dest-meta">
            {study.role} · {study.year} · {study.domain}
          </p>
          <p>{study.desc}</p>
          <div className="dest-actions">
            <a className="dest-primary" href={"/projects/" + study.slug}>
              Read case study <ArrowRight size={17} />
            </a>
            {study.demo && (
              <a href={study.demo} target="_blank" rel="noopener">
                Live demo <ArrowUpRight size={16} />
              </a>
            )}
            <a href={study.url} target="_blank" rel="noopener">
              Source <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <figure className="dest-visual">
          {evidence ? (
            <a
              href={evidence}
              target="_blank"
              rel="noopener"
              aria-label={"Open full size " + label}
            >
              <Image
                width={1440}
                height={900}
                unoptimized
                loading="eager"
                src={evidence}
                alt={label}
              />
              <span>
                <Expand size={16} />
                {label}
              </span>
            </a>
          ) : (
            <>
              <Image
                src={study.image}
                alt=""
                width={1200}
                height={800}
                unoptimized
                loading="eager"
              />
              <figcaption>{illustration}</figcaption>
            </>
          )}
        </figure>
      </section>

      <section
        className={
          "dest-section dest-process" + (study.screen ? "" : " dest-research")
        }
      >
        <div>
          <h3>{view.heading}</h3>
          <Workflow study={study} start={view.start} />
        </div>
        {study.screen ? (
          <button
            type="button"
            className="dest-switch"
            aria-label={"Show " + (evidence ? illustration : label)}
            onClick={(event) => {
              setShowEvidence(!showEvidence);
              const cover = event.currentTarget
                .closest(".dest-project")
                ?.querySelector(".dest-visual");
              if (cover && cover.getBoundingClientRect().top < 115) {
                cover.scrollIntoView({ block: "center", behavior: "instant" });
              }
            }}
          >
            <Image
              src={evidence ? study.image : study.screen}
              width={480}
              height={300}
              alt=""
              unoptimized
            />
            <span>
              <Images size={16} />
              {evidence ? illustration : label}
            </span>
          </button>
        ) : study.slug === "healthcare" ? (
          <div>
            <h4>Inside the Python CLI</h4>
            <div
              className="dest-options"
              role="group"
              aria-label="Choose a data type"
            >
              {["Records", "Notes", "Relationships"].map((name, index) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={index === store}
                  onClick={() => selectStore(index)}
                >
                  {name}
                </button>
              ))}
            </div>
            <p aria-live="polite">
              {
                [
                  "PostgreSQL stores structured records such as appointments.",
                  "MongoDB stores notes as documents whose fields can vary.",
                  "Neo4j supports graph queries across related records.",
                ][store]
              }
            </p>
          </div>
        ) : (
          <div>
            <h4>
              {study.slug === "biteright"
                ? "What a photo can tell us"
                : "What the evaluation covers"}
            </h4>
            <p>{study.outcome}</p>
          </div>
        )}
      </section>
      {quarter && (
        <div className="dest-address dest-meta">
          Project City <span aria-hidden="true">/</span> {quarter}{" "}
          <span aria-hidden="true">/</span> {study.name}
        </div>
      )}
    </div>
  );
}
