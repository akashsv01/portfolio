"use client";
import { useEffect, useRef, useState } from "react";
import { ridges, sendSignal } from "@/lib/landscape";
import Icon from "@/components/ui/Icon";
import { mount } from "./surface";

export default function Terrain() {
  const field = useRef<HTMLDivElement>(null);
  const [paused, pause] = useState(false);
  useEffect(() => mount(field.current!), []);
  return (
    <div ref={field} className="field" data-paused={paused ? "" : undefined}>
      <div className="raster" aria-hidden="true" />
      <nav aria-label="Explore the landscape">
        {ridges.map((n) => (
          <a
            key={n.id}
            className={"peak " + n.id + (n.layer === 2 ? " summit" : "")}
            href={"#" + n.id}
            aria-label={n.layer === 2 ? undefined : n.label + " " + n.preview}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") sendSignal(n.id);
            }}
            onFocus={() => sendSignal(n.id)}
            onClick={() => {
              sendSignal(n.id);
              const target = document.getElementById(n.id);
              if (target instanceof HTMLDetailsElement) target.open = true;
            }}
          >
            <span className="flag">
              <strong>{n.label}</strong>
              <span>{n.hint}</span>
              <em>{n.preview}</em>
            </span>
            {n.layer === 2 && <span className="sr-only"> {n.hint}</span>}
            <i />
          </a>
        ))}
      </nav>
      <button
        className="motionSwitch"
        aria-label={paused ? "Play landscape" : "Pause landscape"}
        onClick={() => pause(!paused)}
      >
        <Icon name={paused ? "play" : "pause"} size={16} />
      </button>
    </div>
  );
}
