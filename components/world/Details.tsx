import { studies, type Study } from "@/lib/studies";
import { personal } from "@/lib/data";
import { building } from "@/lib/world";
import Evidence, { Demo } from "./Evidence";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Download, Mail, MapPin } from "lucide-react";

export function Overview() {
  return (
    <section className="recruit">
      <small>Software & AI engineering · Class of 2027</small>
      <h2>{personal.name}</h2>
      <p>
        At Cisco, I built Python automation and a generative AI tool for log
        analysis. Average issue resolution time fell by 28%.
      </p>
      <p>
        I’m completing my M.S. in Software Engineering at the University of
        Maryland, with graduation expected in May 2027.
      </p>
      <div className="recruitActions">
        <a href={personal.resumePath} download>
          <Download size={17} />
          Résumé
        </a>
        <a href="#contact">
          <Mail size={17} />
          Contact
        </a>
      </div>
      <a className="fullLink" href="/recruiter">
        Read full portfolio <ArrowUpRight size={16} />
      </a>
      <h3>Selected work</h3>
      <Index featured />
      <div className="shortcuts">
        <a href="#experience">
          Experience <ArrowRight />
        </a>
        <a href="#skills">
          Technical skills <ArrowRight />
        </a>
        <a href="#education">
          Education <ArrowRight />
        </a>
        <a href="#honors">
          Achievements <ArrowRight />
        </a>
        <a href="#projects">
          All projects <ArrowRight />
        </a>
      </div>
    </section>
  );
}
export function Index({ featured = false }: { featured?: boolean }) {
  return (
    <div className="directory">
      {studies
        .filter((p) => !featured || p.featured)
        .map((p) => (
          <a href={"#" + p.slug} key={p.slug}>
            <Image
              width={88}
              height={62}
              unoptimized
              alt=""
              src={p.thumbnail}
            />
            <span>
              <b>{p.name}</b>
              <small>
                {p.domain} · {p.role}
              </small>
            </span>
            <ArrowRight size={18} />
          </a>
        ))}
    </div>
  );
}

export function CasePanel({ item: p }: { item: Study }) {
  const site = building(p.slug);
  const related = studies
    .filter(
      (other) =>
        other !== p &&
        (building(other.slug).group === site.group ||
          p.skills.some((s) => other.skills.includes(s))),
    )
    .sort(
      (a, b) =>
        b.skills.filter((s) => p.skills.includes(s)).length -
        a.skills.filter((s) => p.skills.includes(s)).length,
    );
  return (
    <div className="recruit preview">
      <small>
        {site.site} · {p.domain}
      </small>
      <h2>{p.name}</h2>
      <p>{p.desc}</p>
      <div className="recruitActions">
        <Link href={"/projects/" + p.slug}>
          Read case study <ArrowUpRight size={16} />
        </Link>
      </div>
      <Evidence
        key={p.slug}
        image={p.image}
        screen={p.screen}
        caption={p.caption}
        compact
      />
      <p>
        {p.role} · {p.year}
      </p>
      <p>{p.contribution}</p>
      <small>{p.skills.join(" · ")}</small>
      <div className="recruitActions">
        <a href={p.url}>
          GitHub <ArrowUpRight size={16} />
        </a>
        {p.demo && <Demo url={p.demo} />}
      </div>
      <h3>Related work</h3>
      <div className="shortcuts">
        {related.slice(0, 3).map((o) => (
          <a href={"#" + o.slug} key={o.slug}>
            <MapPin />
            {o.name}
          </a>
        ))}
      </div>
    </div>
  );
}
