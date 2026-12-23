import { experiences, teaching } from "@/lib/data";
import { TechList } from "@/components/ui/Technology";
import { Mark } from "./Mark";
import "@/app/journey.css";

type Job = (typeof experiences)[number];

function Role({ job, ids }: { job: Job; ids: boolean }) {
  return (
    <article id={ids ? job.id : undefined} className="path-role">
      <h4>{job.role}</h4>
      <p className="path-meta">
        {job.period} · {job.location}
      </p>
      <ul>
        {job.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <TechList names={job.tools} label={"Technology used as " + job.role} />
    </article>
  );
}

/** Newest first. The two Cisco roles share one stop because one led to the other. */
export function CareerPath({
  ids = false,
  assistantship = true,
}: {
  ids?: boolean;
  /** Recruiter View lists the course assistant role with the degree instead. */
  assistantship?: boolean;
}) {
  const cisco = experiences.filter((job) => job.company === "Cisco");
  const earlier = experiences.filter((job) => job.company !== "Cisco");
  return (
    <ol className="path">
      {assistantship && <li>
        <Mark company={teaching.company} />
        <div>
          <h3>{teaching.company}</h3>
          <article className="path-role" id={ids ? teaching.id : undefined}>
            <h4>{teaching.role}</h4>
            <p className="path-meta">
              {teaching.period} · {teaching.location}
            </p>
            <p>{teaching.course}.</p>
          </article>
        </div>
      </li>}
      <li>
        <Mark company="Cisco" />
        <div>
          <h3>Cisco</h3>
          <p className="path-lead">From intern to engineer, Jan 2023 – Jul 2025</p>
          {cisco.map((job) => (
            <Role key={job.id} job={job} ids={ids} />
          ))}
        </div>
      </li>
      {earlier.map((job) => (
        <li key={job.id}>
          <Mark company={job.company} />
          <div>
            <h3>{job.company}</h3>
            <Role job={job} ids={ids} />
          </div>
        </li>
      ))}
    </ol>
  );
}
