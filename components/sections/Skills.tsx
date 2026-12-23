import Image from "next/image";
import Link from "next/link";
import {
  Bot,
  Box,
  Cable,
  Cloud,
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
  Triangle,
  type LucideIcon,
} from "lucide-react";
import { experiences, projects } from "@/lib/data";
import { skillsNetworkGroups } from "@/lib/skills";
import "@/app/professional.css";

const symbols: Record<string, LucideIcon> = {
  "@database": Database,
  "@rest": CodeXml,
  "@socket": Cable,
  "@spark": Bot,
  "@chat": MessageSquare,
  "@stack": Layers,
  "@cycle": Loop,
  "@deploy": Triangle,
  "@cloud": Cloud,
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
  const Symbol = symbols[icon];
  return (
    <li>
      {Symbol ? (
        <Symbol size={18} aria-hidden="true" />
      ) : (
        <Image
          alt=""
          src={`/skills/${icon}.svg`}
          width={20}
          height={20}
          unoptimized
        />
      )}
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
      {!embedded && <h2>Technical skills</h2>}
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
              {job && <strong>{job.company}</strong>}
              <p>{group.description}</p>
            </div>
          </div>
        );
      })}
      </div>
    </section>
  );
}
