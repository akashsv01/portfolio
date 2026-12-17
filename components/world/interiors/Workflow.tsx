import { useState } from "react";
import { ArrowRight, ArrowUpRight, CodeXml, FileText } from "lucide-react";
import type { Study } from "@/lib/studies";

/** Steps and source are from the same revision as the full case study. */
export function Workflow({
  study,
  start = 0,
}: {
  study: Study;
  start?: number;
}) {
  const [step, select] = useState(start);
  const report = study.path.endsWith(".pdf");
  return (
    <div className="dest-workflow">
      <ol aria-label={study.name + " workflow"}>
        {study.flow.map(([label], index) => (
          <li key={label}>
            <button
              type="button"
              aria-pressed={step === index}
              onClick={() => select(index)}
            >
              <span className="dest-meta" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              {label}
            </button>
            {index < study.flow.length - 1 && (
              <ArrowRight size={15} aria-hidden="true" />
            )}
          </li>
        ))}
      </ol>
      <p aria-live="polite" aria-atomic="true">
        {study.flow[step][1]}
      </p>
      <a
        className="dest-source"
        href={study.source}
        target="_blank"
        rel="noopener"
      >
        {report ? <FileText size={18} /> : <CodeXml size={18} />}
        <span>{report ? "Read project report" : study.path}</span>
        <ArrowUpRight size={16} />
      </a>
    </div>
  );
}
