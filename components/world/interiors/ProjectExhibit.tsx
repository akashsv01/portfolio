import Image from "next/image";
import Link from "next/link";
import { SeatQueue } from "./SeatQueue";
import { ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import type { CSSProperties } from "react";
import type { Study } from "@/lib/studies";
import { ProjectCapture } from "./ProjectCapture";
import { ProjectComparison, Workflow } from "./Workflow";

type Presentation = {
  ground: string;
  ink: string;
  heading: string;
  design: string;
  result: string;
  start?: number;
  comparison?: {
    title: string;
    options: [string, string, string][];
  };
};

export const presentations: Record<string, Presentation> = {
  "terrapin-events": {
    ground: "#071a3b",
    ink: "#fbfaff",
    heading: "From registration to waitlist",
    design: "The last seat problem",
    result: "One confirmation in every round",
    start: 1,
  },
  kickoff: {
    ground: "#06123c",
    ink: "#fafcff",
    heading: "How a draw changes the bracket",
    design: "Live scores and real-time fan rooms",
    result: "API load testing and automation",
    start: 2,
  },
  tidewell: {
    ground: "#021e2d",
    ink: "#ecffff",
    heading: "From a voice note to a follow-up",
    design: "Keeping parents in control",
    result: "What the prototype supports",
    start: 1,
  },
  omnipitch: {
    ground: "#df3806",
    ink: "#1c0b07",
    heading: "How a play becomes commentary",
    design: "Keeping the replay in sync",
    result: "Two views of the same play",
    start: 2,
  },
  terp: {
    ground: "#ffd5b6",
    ink: "#4d201d",
    heading: "How a course makes the plan",
    design: "Matching classes to a degree",
    result: "Reviewing a semester plan",
    start: 2,
  },
  snaptask: {
    ground: "#5da3f9",
    ink: "#07172e",
    heading: "From screenshot to calendar",
    design: "Turning an image into an event",
    result: "Review before export",
    start: 1,
  },
  "movie-mania": {
    ground: "#260608",
    ink: "#fff3df",
    heading: "Reserving a seat",
    design: "Connecting a film to a showing",
    result: "The booking record",
    start: 2,
  },
  "delightful-drips": {
    ground: "#b5d68c",
    ink: "#102819",
    heading: "The watering cycle",
    design: "When does the plant need water?",
    result: "What the prototype shows",
    start: 1,
  },
  poetry: {
    ground: "#2c0f30",
    ink: "#fff1fb",
    heading: "Reading Poetry’s issue history",
    design: "Looking beyond issue counts",
    result: "Interpreting the charts",
    start: 1,
  },
  healthcare: {
    ground: "#e9e6e9",
    ink: "#10243b",
    heading: "How the interface routes a query",
    design: "Working across three databases",
    result: "One environment for all three stores",
    start: 2,
    comparison: {
      title: "Which database handles it?",
      options: [
        [
          "Records",
          "PostgreSQL",
          "An appointment has a predictable set of fields. Rows and relational queries work well for that structure.",
        ],
        [
          "Notes",
          "MongoDB",
          "Clinical notes can vary from one entry to the next. A document keeps the fields for each note together.",
        ],
        [
          "Relationships",
          "Neo4j",
          "A graph query follows connections between records. The relationships are part of the data model.",
        ],
      ],
    },
  },
  phishing: {
    ground: "#420506",
    ink: "#fff8e7",
    heading: "Combining text and brand imagery",
    design: "Recognizing a misleading message",
    result: "Results on the project dataset",
    start: 2,
    comparison: {
      title: "Reading the evaluation",
      options: [
        [
          "Accuracy",
          "Correct predictions overall",
          "Accuracy counts the fraction of emails the classifier labeled correctly across both classes.",
        ],
        [
          "F1",
          "Precision and recall",
          "F1 balances how often a phishing flag is correct with how many phishing emails the classifier catches.",
        ],
        [
          "ROC AUC",
          "Ranking across thresholds",
          "ROC AUC measures how well the model ranks a phishing email above a legitimate one across decision thresholds.",
        ],
      ],
    },
  },
  biteright: {
    ground: "#005d39",
    ink: "#fffbe4",
    heading: "Reading a dish photo",
    design: "What a photo can tell a diner",
    result: "Limits of a visual check",
    start: 1,
    comparison: {
      title: "What needs a closer look?",
      options: [
        [
          "Visible ingredients",
          "What’s on the plate",
          "The image provides visual clues. A visible topping can prompt a specific question about what it contains.",
        ],
        [
          "Hidden ingredients",
          "What went into the recipe",
          "A photo can’t confirm what went into a sauce or broth. Those ingredients need a separate check with the kitchen.",
        ],
      ],
    },
  },
  "traffic-signs": {
    ground: "#684773",
    ink: "#fffcff",
    heading: "From examples to a sign label",
    design: "Taking a model out of the notebook",
    result: "Desktop predictions",
    start: 2,
    comparison: {
      title: "When does the model learn?",
      options: [
        [
          "Training",
          "Learning from many signs",
          "Keras uses labeled examples to adjust the network’s weights. The trained model can be saved for later use.",
        ],
        [
          "Prediction",
          "Recognizing one new sign",
          "The desktop app reuses the saved weights to classify a new photo. The prediction doesn’t change the model.",
        ],
      ],
    },
  },
};

export function ProjectActions({
  study,
  story = false,
}: {
  study: Study;
  story?: boolean;
}) {
  const report = study.reportURL;
  return (
    <div className="project-actions">
      {!story && (
        <Link
          className="primary"
          prefetch={false}
          href={"/projects/" + study.slug}
        >
          Read case study <ArrowRight size={17} aria-hidden="true" />
        </Link>
      )}
      {study.demo && (
        <a
          className={story ? "primary" : undefined}
          href={study.demo}
          target="_blank"
          rel="noopener"
        >
          Live demo <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      )}
      {report && (
        <a
          className={story ? "primary" : undefined}
          href={report}
          target="_blank"
          rel="noopener"
        >
          <FileText size={17} aria-hidden="true" /> Read report
        </a>
      )}
      {study.privateRepo ? (
        <span className="sourceStatus">Private team repository</span>
      ) : (
        <a
          className={story && !study.demo && !report ? "primary" : undefined}
          href={study.source}
          aria-label={"GitHub repository for " + study.name}
          target="_blank"
          rel="noopener"
        >
          GitHub <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

export function ProjectCover({
  study,
  story = false,
}: {
  study: Study;
  story?: boolean;
}) {
  const { ground, ink } = presentations[study.slug];
  const screen = story && study.screen;
  const Title = story ? "h1" : "h2";
  return (
    <header
      className="project-cover"
      data-media={screen ? "capture" : "art"}
      style={{ "--art-ground": ground, "--art-ink": ink } as CSSProperties}
    >
      <div className="project-lead">
        <Title>{study.name}</Title>
        <p className="project-meta">
          {study.role} · {study.year} · {study.domain}
        </p>
        <p className="project-intro">{study.desc}</p>
        <ProjectActions study={study} story={story} />
      </div>
      {screen ? (
        <ProjectCapture
          slug={study.slug}
          src={screen}
          caption={study.caption}
          eager
        />
      ) : (
        <figure className="project-art">
          <Image
            src={study.image}
            alt=""
            width={1200}
            height={800}
            unoptimized
            loading="eager"
          />
          <figcaption>Concept illustration</figcaption>
        </figure>
      )}
    </header>
  );
}

export function ProjectWalkthrough({
  study,
  story = false,
}: {
  study: Study;
  story?: boolean;
}) {
  const { heading, start, comparison } = presentations[study.slug];
  const Heading = story ? "h2" : "h3";
  return (
    <section className="project-walkthrough">
      <div>
        <Heading>{heading}</Heading>
        <Workflow
          study={{ name: study.name, flow: study.flow }}
          start={start}
        />
      </div>
      {study.slug === "terrapin-events" ? (
        <SeatQueue />
      ) : comparison ? (
        <div>
          <Heading>{comparison.title}</Heading>
          <ProjectComparison {...comparison} />
        </div>
      ) : story ? (
        <div>
          <Heading>Architecture &amp; technology</Heading>
          <p>{study.decision}</p>
          <p className="project-stack">{study.skills.join(" · ")}</p>
        </div>
      ) : (
        study.screen && (
          <ProjectCapture
            slug={study.slug}
            src={study.screen}
            caption={study.caption}
          />
        )
      )}
    </section>
  );
}

export function ProjectExhibit({ study }: { study: Study; quarter?: string }) {
  return (
    <div className="project-edition">
      <ProjectCover study={study} />
      <ProjectWalkthrough study={study} />
      <p className="project-stack">
        <strong>Technology</strong> {study.skills.join(" · ")}
      </p>
    </div>
  );
}
