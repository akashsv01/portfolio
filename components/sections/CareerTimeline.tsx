import { experiences, education } from "@/lib/data";
import { GitBranch, GitCommitHorizontal } from "lucide-react";
import Icon from "@/components/ui/Icon";
export default function CareerTimeline({
  academic = false,
}: {
  academic?: boolean;
}) {
  return (
    <section id={academic ? "education" : "experience"} className="wrap split">
      <div>
        <h2>{academic ? "Education" : "Experience"}</h2>
        <div className="branch">
          <a aria-current={!academic ? "page" : undefined} href="#experience">
            <GitBranch size={16} />
            Work
          </a>
          <a aria-current={academic ? "page" : undefined} href="#education">
            <GitCommitHorizontal size={16} />
            Education
          </a>
        </div>
      </div>
      <div className="timeline">
        {(academic ? education : experiences).map((item) => (
          <details
            id={item.id}
            key={item.id}
            open={item.id === "cisco-fte" || academic}
          >
            <summary>
              <small>{item.period}</small>
              <strong>{item.company}</strong>
              {item.role}
              <Icon name="plus" size={22} />
            </summary>
            <div>
              <small>{item.location}</small>
              <ul>
                {item.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
