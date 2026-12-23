"use client";

import { useId, useState } from "react";
import type { Study } from "@/lib/studies";

type WorkflowProps = {
  study: Pick<Study, "name" | "flow">;
  start?: number;
};

/** Shared by Project City, the reading routes and the AI Observatory. */
export function Workflow({ study, start = 0 }: WorkflowProps) {
  const [step, select] = useState(start);
  const [expanded, showAll] = useState(false);
  const details = useId();
  const count = study.flow.length;
  if (!count) return null;
  const active = Math.max(0, Math.min(step, count - 1));
  const first = 50 / count;
  const last = 100 - first;

  return (
    <div className="project-flow">
      <div className="flowDiagram" role="group" aria-label="Explore the data flow">
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
          <line x1={first} x2={last} y1="5" y2="5" />
          <line
            className="project-trace"
            x1={first}
            x2={expanded ? last : first + (100 * active) / count}
            y1="5"
            y2="5"
          />
        </svg>
        {study.flow.map(([label], index) => (
          <button
            key={label}
            type="button"
            aria-pressed={!expanded && active === index}
            aria-controls={details}
            data-reached={expanded || index <= active}
            onClick={() => {
              select(index);
              showAll(false);
            }}
            onKeyDown={(event) => {
              const offsets: Record<string, number> = {
                ArrowLeft: index - 1,
                ArrowRight: index + 1,
                Home: 0,
                End: count - 1,
              };
              const next = offsets[event.key];
              if (next === undefined) return;
              event.preventDefault();
              const target = (next + count) % count;
              event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus();
              select(target);
              showAll(false);
            }}
          >
            <span aria-hidden="true">{index + 1}</span>
            {label}
          </button>
        ))}
      </div>
      <div id={details} aria-live="polite" aria-atomic="true">
        {expanded ? (
          <ol>
            {study.flow.map(([label, text]) => (
              <li key={label}>
                <strong>{label}</strong>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p key={active}>{study.flow[active][1]}</p>
        )}
      </div>
      <button
        type="button"
        className="project-flow-toggle"
        aria-expanded={expanded}
        aria-controls={details}
        onClick={() => showAll(!expanded)}
      >
        {expanded ? "One step at a time" : "Show all steps"}
      </button>
    </div>
  );
}

/** Compare the alternatives that matter for projects without a product capture. */
export function ProjectComparison({
  title,
  options,
}: {
  title: string;
  options: [string, string, string][];
}) {
  const [index, setIndex] = useState(0);
  const [, heading, detail] = options[index];

  return (
    <div className="project-comparison">
      <div role="group" aria-label={title}>
        {options.map(([name], i) => (
          <button
            key={name}
            type="button"
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <strong>{heading}</strong>
        <p>{detail}</p>
      </div>
    </div>
  );
}
