"use client";
import { useState } from "react";
import type { Project } from "@/lib/studies";
export default function Flow({ stages }: { stages: Project["flow"] }) {
  const [stage, set] = useState(0);
  return (
    <div className="flow">
      <div className="steps" role="group" aria-label="Explore the data flow">
        {stages.map(([label], i) => (
          <button key={label} aria-pressed={stage === i} onClick={() => set(i)}>
            <span>0{i + 1}</span>
            {label}
          </button>
        ))}
      </div>
      <div className="annotation" aria-live="polite">
        <p key={stage}>{stages[stage][1]}</p>
      </div>
    </div>
  );
}
