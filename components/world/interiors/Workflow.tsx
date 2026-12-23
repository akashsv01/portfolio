"use client";

import { useState } from "react";
import type { Study } from "@/lib/studies";

/** Four stations on one path. Every step stays readable without a click. */
export function Workflow({ study }: { study: Pick<Study, "name" | "flow"> }) {
  return (
    <ol className="project-flow" aria-label={"How " + study.name + " works"}>
      {study.flow.map(([label, text], index) => (
        <li key={label}>
          <span aria-hidden="true">{index + 1}</span>
          <div>
            <strong>{label}</strong>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ol>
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
