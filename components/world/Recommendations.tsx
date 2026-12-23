"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { testimonials } from "@/public/data/testimonials.json";
import "@/app/journey.css";

/**
 * One recommendation at a time, in the author's own words. The track is a native
 * scroller, so swiping works and every quote stays in the page. It never moves
 * by itself.
 */
export function Recommendations({ level = 3 }: { level?: 2 | 3 }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = testimonials.length;
  const Heading = level === 2 ? "h2" : "h3";

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const read = () =>
      setIndex(Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth))));
    el.addEventListener("scroll", read, { passive: true });
    return () => el.removeEventListener("scroll", read);
  }, [count]);

  const show = (to: number) => {
    const el = track.current;
    if (!el) return;
    const target = (to + count) % count;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * el.clientWidth, behavior: calm ? "instant" : "smooth" });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    show(to);
  };

  return (
    <div
      className="voices"
      role="group"
      aria-roledescription="carousel"
      aria-label="Recommendations"
    >
      <div className="voices-head">
        <Heading>Recommendations</Heading>
        <div className="voices-controls">
          <button type="button" aria-label="Previous recommendation" onClick={() => show(index - 1)}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <span role="status">
            {index + 1} of {count}
          </span>
          <button type="button" aria-label="Next recommendation" onClick={() => show(index + 1)}>
            <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        className="voices-track"
        ref={track}
        tabIndex={0}
        role="region"
        aria-label="Recommendations from colleagues at Cisco. Use the left and right arrow keys."
        onKeyDown={onKeyDown}
      >
        {testimonials.map((item, i) => (
          <figure
            key={item.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}, ${item.name}`}
          >
            <blockquote>{item.text}</blockquote>
          </figure>
        ))}
      </div>
      {/* Every author stays in view, so any recommendation is one press away. */}
      <ul className="voices-people">
        {testimonials.map((item, i) => (
          <li key={item.id} data-current={i === index}>
            <button
              type="button"
              aria-current={i === index}
              onClick={() => show(i)}
            >
              <Image width={56} height={56} src={item.image} alt="" />
              <span>
                <strong>{item.name}</strong>
                {item.title}
                {item.company && ", " + item.company}
                <small>{item.relationship}</small>
              </span>
            </button>
            <a
              href={item.linkedin}
              target="_blank"
              rel="noopener"
              aria-label={item.name + " on LinkedIn"}
            >
              LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
