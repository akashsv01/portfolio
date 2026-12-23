"use client";
import { useState, useRef, useEffect } from "react";
import { ArrowRight, LayoutGrid, List, Search, X } from "lucide-react";
import { studies } from "@/lib/studies";
import { domains, places } from "@/lib/world";
import { matchesSkill } from "@/lib/skillMatch";
import { brand } from "@/lib/brand";
import { toolsIn } from "@/lib/technology";
import { TechList } from "@/components/ui/Technology";
import { experiences, education, skillsNetworkGroups } from "@/lib/data";
import { honors } from "@/lib/honors";
import { certifications } from "@/lib/certifications";
import { Tile } from "./Tile";
const filters = ["All", ...domains.map(([name]) => name), "Team projects"];
const domainOf = (slug: string) =>
  domains.find(([, slugs]) => slugs.includes(slug))![0];
const matches = (s: string, q: string) =>
  q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((token) => s.toLowerCase().includes(token));
const entries = studies.map((p) => ({
  id: p.slug,
  title: p.name,
  type: p.domain,
  terms: [
    p.name,
    p.domain,
    domainOf(p.slug),
    ...toolsIn(p.slug),
    p.repo,
    ...p.skills,
    ...skillsNetworkGroups.flatMap((g) =>
      g.items.filter((t) => matchesSkill(p, t)),
    ),
    p.decision,
    p.desc,
  ].join(" "),
}));
const destinations = [
  ...places.map((p) => ({
    id: p.id,
    title: p.name,
    type: p.site,
    terms: p.name + " " + p.site,
  })),
  ...entries,
  ...experiences.map((e) => ({
    id: e.id,
    title: e.company,
    type: e.role,
    terms: [e.company, e.role, ...e.points].join(" "),
  })),
  ...honors.map((h) => ({
    id: "honors",
    title: [h.organization, h.title].filter(Boolean).join(" · "),
    type: "Achievements",
    terms: [
      h.title,
      h.organization,
      h.projectSlug,
      h.description,
      h.kind === "hackathon" ? "hackathon" : "academic award",
    ].join(" "),
  })),
  ...certifications.map((c) => ({
    id: "certifications",
    title: c.name,
    type: "Credential",
    terms: [c.name, c.issuer, "certification", ...c.skills].join(" "),
  })),
  ...education.map((e) => ({
    id: "education",
    title: e.company,
    type: e.role,
    terms: [e.company, e.role, ...e.points].join(" "),
  })),
  ...skillsNetworkGroups.map((g) => ({
    id: "skills",
    title: g.label,
    type: "Skills",
    terms: g.label + " " + g.items.join(" "),
  })),
  {
    id: "testimonials",
    title: "Recommendations",
    type: "Experience",
    terms: "Recommendations testimonials",
  },
  {
    id: "recruiter",
    title: "Recruiter view",
    type: "Resume",
    terms: "recruiter resume",
  },
];
export function Finder({
  close,
  go,
}: {
  close: () => void;
  go: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, type] = useState("");
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const results = destinations
    .filter((d) => matches(d.terms, query))
    .sort(
      (a, b) =>
        Number(matches(b.title, query)) - Number(matches(a.title, query)),
    );
  return (
    <dialog
      ref={ref}
      aria-label={"Search " + brand}
      className="finder"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="lookup">
          <Search size={20} />
          <input
            type="text"
            autoFocus
            placeholder="Search places, projects, tools…"
            aria-label="Search portfolio"
            value={query}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results.length) {
                go(results[0].id);
                close();
              }
            }}
          />
          <button aria-label="Close search" onClick={close}>
            <X />
          </button>
        </div>
        <div className="results">
          {!results.length && (
            <p role="status">No matches. Try Python, Cisco or CCNA.</p>
          )}
          {results.map((d, i) => (
            <a key={i} href={"#" + d.id} onClick={close}>
              <span>
                {d.title}
                <small>{d.type}</small>
              </span>
              <ArrowRight size={16} />
            </a>
          ))}
        </div>
      </div>
    </dialog>
  );
}
export function Directory({
  selected,
  journey,
}: {
  selected?: string;
  journey?: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!selected) ref.current?.focus({ preventScroll: true });
  }, [selected]);

  const [filter, pick] = useState("All");
  const [query, type] = useState("");
  const [list, change] = useState(false);
  const results = studies.filter(
    (p, i) =>
      (filter === "All" ||
        (filter === "Team projects"
          ? /team/i.test(p.role)
          : domainOf(p.slug) === filter)) &&
      matches(entries[i].terms, query),
  );
  return (
    <section
      ref={ref}
      className="district"
      tabIndex={-1}
      aria-label="Project directory"
    >
      <div className="districtTop">
        <a href="#projects">← Project City</a>
        <button onClick={() => change(!list)}>
          {list ? <LayoutGrid size={17} /> : <List size={18} />}
          {list ? "Buildings" : "List view"}
        </button>
      </div>
      {journey}
      <div className="districtTitle">
        <h2>Project directory</h2>
        <label className="lookup">
          <Search size={18} />
          <input
            type="search"
            aria-label="Find projects"
            placeholder="Project or technology"
            value={query}
            onChange={(e) => type(e.target.value)}
          />
        </label>
      </div>
      <div className="domainsFilter">
        {filters.map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => pick(f)}>
            {f}
          </button>
        ))}
      </div>
      <span className="sr-only" role="status">
        {results.length} projects
      </span>
      {!results.length && (
        <p>
          No projects found.{" "}
          <button
            onClick={() => {
              type("");
              pick("All");
            }}
          >
            Clear filters
          </button>
        </p>
      )}
      {domains.map(([name, slugs]) => {
        const group = results.filter((p) => slugs.includes(p.slug));
        if (!group.length) return null;
        return (
          <section key={name} className="domainGroup" aria-label={name}>
            <h3>{name}</h3>
            <div className={list ? "streetsList" : "blocks"}>
              {group.map((p) => (
                <a
                  key={p.slug}
                  href={"#" + p.slug}
                  aria-current={p.slug === selected ? "page" : undefined}
                >
                  <Tile slug={p.slug} />
                  <span>
                    {p.name}
                    <small>
                      {p.domain} · {p.year}
                    </small>
                    {list && <TechList names={toolsIn(p.slug).slice(0, 5)} />}
                  </span>
                  {list && <ArrowRight size={17} />}
                </a>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}
