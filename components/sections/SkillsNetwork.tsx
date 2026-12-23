"use client";
import { useState, useEffect } from "react";
import { studies } from "@/lib/studies";
import { experiences } from "@/lib/data";
import { Tile } from "@/components/world/Tile";
import { matchesSkill } from "@/lib/skillMatch";
import Image from "next/image";
import { skillsNetworkGroups as groups } from "@/lib/skills";
import Icon from "@/components/ui/Icon";

const paths: Record<string, string> = {
  database:
    "M4 6a8 3 0 1 0 16 0a8 3 0 1 0 -16 0M4 6v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
  rest: "M7 6L1 12l6 6m10-12 6 6-6 6M15 3 9 21",
  spark: "M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3M19 2v6m-3-3h6",
  chat: "M3 4h18v13H10l-6 5v-5H3ZM7 9h10M7 13h6",
  stack: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  cycle: "M12 12C-2 -4 -2 28 12 12S26 28 12 12Z",
  unit: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10",
  join: "M10 7H7a5 5 0 0 0 0 10h3m4-10h3a5 5 0 0 1 0 10h-3M7 12h10",
  api: "M3 5h18v14H3zM3 9h18m-14 5 3 2 6-4",
  route:
    "M7 5h10a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h12M7 5a2 2 0 1 0-4 0 2 2 0 1 0 4 0M16 16l3 3-3 3",
  speed: "M3 18a10 10 0 1 1 18 0zM12 14l5-6",
  check: "M3 3h18v14H11l-6 4v-4H3ZM7 10l3 3 6-6",
};
export default function SkillsNetwork() {
  const [index, select] = useState(0);
  const [tool, focus] = useState("");
  const [all, expand] = useState(false);
  useEffect(() => {
    function showAI() {
      if (location.hash === "#automation")
        select(groups.findIndex((g) => g.id === "ai"));
    }
    showAI();
    window.addEventListener("hashchange", showAI);
    return () => window.removeEventListener("hashchange", showAI);
  }, []);
  const active = groups[index];
  const jobs = experiences.filter((e) =>
    (tool ? [tool] : active.items).some((t) =>
      e.points.join(" ").toLowerCase().includes(t.toLowerCase()),
    ),
  );
  const links = studies.filter((p) =>
    tool
      ? matchesSkill(p, tool)
      : (active.slug === p.slug && active.id !== "network") ||
        active.items.some((t) => matchesSkill(p, t)),
  );
  return (
    <div id="automation" className="skillBrowser">
      <button className="skillMode" onClick={() => expand(!all)}>
        {all ? "Show connections" : "Full skills directory"}
      </button>
      {all ? (
        <div className="allSkills">
          {groups.map((g) => (
            <div key={g.id}>
              <h3>{g.label}</h3>
              <p>{g.items.join(" · ")}</p>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="domains" role="group" aria-label="Skill groups">
            {groups.map((g, i) => (
              <button
                key={g.id}
                aria-controls="toolset"
                aria-pressed={i === index}
                onClick={() => {
                  select(i);
                  focus("");
                }}
              >
                {g.label}
                <Icon name="arrow" size={18} />
              </button>
            ))}
          </div>
          <div id="toolset" aria-live="polite">
            <div key={active.id}>
              <ul className="symbols">
                {active.tools.map(([name, icon]) => (
                  <li key={name}>
                    <button
                      aria-pressed={tool === name}
                      onClick={() => focus(name === tool ? "" : name)}
                    >
                      {icon.startsWith("@") ? (
                        <svg
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="1.65"
                          fill="none"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          aria-hidden="true"
                        >
                          <path d={paths[icon.slice(1)]} />
                        </svg>
                      ) : (
                        <Image
                          width={34}
                          height={34}
                          src={"/skills/" + icon + ".svg"}
                          alt=""
                          unoptimized
                        />
                      )}
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="connections">
                <h3>{tool || active.label} in practice</h3>
                {jobs.map((e) => (
                  <a href={"#" + e.id} key={e.id}>
                    {e.company} · {e.role}
                    <Icon name="arrow" size={16} />
                  </a>
                ))}
                {links.map((p) => (
                  <a href={"/projects/" + p.slug} key={p.slug}>
                    <Tile slug={p.slug} />
                    {p.name} <Icon name="arrow" size={16} />
                  </a>
                ))}
                {!jobs.length && !links.length && (
                  <p>
                    Listed on my resume. I haven’t published a case study for
                    this tool.
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
