import Icon from "@/components/ui/Icon";
import Evidence, { Demo } from "./Evidence";
import { building } from "@/lib/world";
import type { Study } from "@/lib/studies";
import Flow from "@/components/ui/Flow";
export default function ProjectStory({ p }: { p: Study }) {
  return (
    <article key={p.slug}>
      <div className="cover">
        <div>
          <small>
            {building(p.slug).site} / {p.domain} · {p.role} · {p.year}
          </small>
          <h1>{p.name}</h1>
          <p>{p.desc}</p>
          <ul className="stack">
            {p.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
          <div className="projectLinks">
            <a className="textLink" href={p.url}>
              <Icon name="github" />
              Repository
            </a>
            {p.demo ? (
              <Demo url={p.demo} />
            ) : (
              <small>Source available · No verified live demo</small>
            )}
          </div>
        </div>
        <Evidence image={p.image} screen={p.screen} caption={p.caption} />
      </div>
      <section className="split">
        <h2>The problem</h2>
        <p>{p.problem}</p>
      </section>
      <section className="split">
        <h2>System design</h2>
        <div>
          <p>{p.decision}</p>
          <a className="textLink" href={p.source}>
            {p.slug === "delightful-drips" ? "Read report" : "Inspect source"}{" "}
            <Icon name="external" size={16} />
          </a>
        </div>
      </section>
      <section className="architecture">
        <h2>Inside the system</h2>
        <Flow stages={p.flow} />
      </section>
      <section className="split">
        <h2>My role</h2>
        <div>
          <p>{p.contribution}</p>
          {p.change && (
            <a className="textLink" href={p.url + "/commit/" + p.change[0]}>
              Commit · {p.change[1]} <Icon name="external" size={15} />
            </a>
          )}
        </div>
      </section>
      <section className="split">
        <h2>Outcome</h2>
        <p>{p.outcome}</p>
      </section>
    </article>
  );
}
