"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import type { Study } from "@/lib/studies";
type Entry = Pick<
  Study,
  "name" | "role" | "domain" | "year" | "slug" | "thumbnail"
>;
const filters: Record<string, (entry: Entry) => boolean> = {
  All: () => true,
  "AI & ML": (p) => /AI|learning|vision|understanding/i.test(p.domain),
  Systems: (p) => /systems|stack|tools/i.test(p.domain),
  Coursework: (p) => /UMD|Course/.test(p.role),
};
export default function Archive({ entries }: { entries: Entry[] }) {
  const [filter, set] = useState("All");
  const list = entries.filter(filters[filter]);
  return (
    <div className="archive" id="archive">
      <div className="sectionTop">
        <h3>Project archive</h3>
        <div className="filters" role="group" aria-label="Filter archive">
          {Object.keys(filters).map((key) => (
            <button
              key={key}
              onClick={() => set(key)}
              aria-pressed={filter === key}
            >
              {key}
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <span className="sr-only">{list.length} projects</span>
        {list.map((p) => (
          <Link
            prefetch={false}
            key={p.slug}
            href={"/projects/" + p.slug}
            className="record"
          >
            <Image
              src={p.thumbnail}
              alt=""
              width={108}
              height={72}
              unoptimized
            />
            <div>
              <strong>{p.name}</strong>
              <small>
                {p.role} · {p.year}
              </small>
            </div>
            <span>{p.domain}</span>
            <Icon name="arrow" size={20} />
          </Link>
        ))}
      </div>
    </div>
  );
}
