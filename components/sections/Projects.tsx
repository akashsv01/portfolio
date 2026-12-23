import Link from "next/link";
import Image from "next/image";
import { studies } from "@/lib/studies";
import Icon from "@/components/ui/Icon";
import Archive from "./Archive";
import { personal } from "@/lib/data";

export default function Projects() {
  return (
    <section id="projects" className="band">
      <div className="wrap">
        <div className="sectionTop">
          <h2>Engineering projects</h2>
          <a className="textLink" href={personal.github}>
            GitHub activity <Icon name="external" />
          </a>
        </div>
        {studies
          .filter((p) => p.featured)
          .map((p, i) => (
            <article className="feature" key={p.slug}>
              <Link
                className="art"
                href={"/projects/" + p.slug}
                tabIndex={-1}
                aria-label={p.name + " case study"}
              >
                <Image
                  src={p.image}
                  alt=""
                  width={1200}
                  height={800}
                  unoptimized
                />
              </Link>
              <div>
                <small>
                  0{i + 1} / {p.domain} · {p.role}
                </small>
                <h3>{p.name}</h3>
                <p>{p.desc}</p>
                <ul className="stack">
                  {p.skills.slice(0, 4).map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
                <div className="projectLinks">
                  <Link className="textLink study" href={"/projects/" + p.slug}>
                    Read case study <Icon name="arrow" />
                  </Link>
                  {p.demo && (
                    <a href={p.demo} className="textLink">
                      Demo <Icon name="external" size={15} />
                    </a>
                  )}
                  <a
                    href={p.url}
                    className="repo"
                    aria-label={p.name + " on GitHub"}
                  >
                    <Icon name="github" size={21} />
                  </a>
                </div>
              </div>
            </article>
          ))}
        <Archive
          entries={studies
            .filter((p) => !p.featured)
            .map(({ name, role, domain, year, slug, thumbnail }) => ({
              name,
              role,
              domain,
              year,
              slug,
              thumbnail,
            }))}
        />
      </div>
    </section>
  );
}
