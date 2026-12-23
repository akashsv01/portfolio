import Link from "next/link";
import {
  Bot,
  Box,
  Cable,
  CodeXml,
  Database,
  Gauge,
  Infinity as Loop,
  Layers,
  Link2,
  MessageSquare,
  Network,
  Router,
  Search,
  Server,
  SquareCheck,
  type LucideIcon,
} from "lucide-react";
import { experiences, projects } from "@/lib/data";
import { skillsNetworkGroups } from "@/lib/skills";
import { TechIcon } from "@/components/ui/Technology";
import "@/app/professional.css";

const symbols: Record<string, LucideIcon> = {
  "@database": Database,
  "@rest": CodeXml,
  "@socket": Cable,
  "@spark": Bot,
  "@chat": MessageSquare,
  "@stack": Layers,
  "@cycle": Loop,
  "@route": Router,
  "@network": Network,
  "@search": Search,
  "@unit": Box,
  "@join": Link2,
  "@api": Server,
  "@speed": Gauge,
  "@check": SquareCheck,
};

function Tool({ name, icon }: { name: string; icon: string }) {
  return (
    <li>
      <TechIcon name={name} symbol={symbols[icon]} size={22} />
      {name}
    </li>
  );
}

export default function Skills({
  id = "skills",
  recruiter = false,
  embedded = false,
}: {
  id?: string;
  recruiter?: boolean;
  /** The district page already carries the title. */
  embedded?: boolean;
}) {
  return (
    <section
      className="techDirectory"
      id={id}
      tabIndex={-1}
      aria-label="Technical skills"
    >
      {!embedded && <h2>Skills</h2>}
      <div className="techDomains">
      {skillsNetworkGroups.map((group) => {
        const project = projects.find((p) => p.slug === group.slug);
        const job = experiences.find((e) => e.id === group.experience);
        return (
          <div className="techDomain" id={`${id}-${group.id}`} key={group.id}>
            <h3>{group.label}</h3>
            <ul>
              {group.tools.map(([name, icon]) => (
                <Tool key={name} name={name} icon={icon} />
              ))}
            </ul>
            <div className="techPractice">
              {project &&
                (recruiter ? (
                  <Link
                    href={`/projects/${project.slug}?from=recruiter`}
                    prefetch={false}
                  >
                    {project.name}
                  </Link>
                ) : (
                  <a href={`#${project.slug}`}>{project.name}</a>
                ))}
              {job &&
                (recruiter ? (
                  <strong>{job.company}</strong>
                ) : (
                  <a href={`#${job.id}`}>{job.company}</a>
                ))}
              <p>{group.description}</p>
            </div>
          </div>
        );
      })}
      </div>
    </section>
  );
}
