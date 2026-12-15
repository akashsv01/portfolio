"use client";
import { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  CodeXml,
  GraduationCap,
  Send,
  Settings,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import { places, height, width } from "@/lib/world";
import dynamic from "next/dynamic";
import { doors } from "./scene/coordinates";
import type { useCamera } from "./useCamera";
const icons: Record<string, typeof UserRound> = {
  about: UserRound,
  projects: CodeXml,
  experience: BriefcaseBusiness,
  education: GraduationCap,
  skills: Settings,
  contact: Send,
  automation: Sparkles,
  honors: Star,
};
export function DistrictIcon({ id, size = 16 }: { id: string; size?: number }) {
  const Glyph = icons[id] ?? UserRound;
  return <Glyph size={size} aria-hidden strokeWidth={2.3} />;
}
const LivingScene = dynamic(() => import("./scene/LivingScene"), {
  ssr: false,
});
function Activity({ paused, hidden }: { paused: boolean; hidden: boolean }) {
  const [ambient, ready] = useState(false);
  useEffect(() => {
    if (hidden || paused) return;
    if (typeof window.requestIdleCallback === "function") {
      const task = window.requestIdleCallback(() => ready(true));
      return () => window.cancelIdleCallback(task);
    }
    const task = window.setTimeout(() => ready(true), 250);
    return () => window.clearTimeout(task);
  }, [hidden, paused]);

  return ambient ? <LivingScene paused={paused || hidden} /> : null;
}
type Props = {
  cam: ReturnType<typeof useCamera>;
  active?: string;
  hot: string;
  hover: (id: string) => void;
  paused: boolean;
  hidden: boolean;
};
export function MapScene({ cam, active, hot, hover, paused, hidden }: Props) {
  const { frame, controls, w, cy, scale, scaleY, camera, moving } = cam;

  const [failed, mark] = useState(false);
  useEffect(() => {
    if (hidden) return;
    const viewport = matchMedia(
      "(max-width:900px),(max-width:1149px) and (max-aspect-ratio:5/4)",
    );
    const art = new Image();
    art.onload = () => mark(false);
    art.onerror = () => mark(true);
    const check = () => {
      art.src =
        "/world/" +
        (document.documentElement.dataset.theme === "dark" ? "night" : "day") +
        (viewport.matches ? "-small" : "") +
        ".webp";
    };
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    viewport.addEventListener("change", check);
    check();
    return () => {
      observer.disconnect();
      viewport.removeEventListener("change", check);
      art.onload = null;
      art.onerror = null;
    };
  }, [hidden]);
  const style = w
    ? {
        width: (width * scale) / camera.z,
        height: (height * scaleY) / camera.z,
        transform:
          camera.z === 1 && !moving
            ? "translate3d(" +
              (w - width * scale) +
              "px," +
              (cam.h - height * scaleY) +
              "px,0)"
            : "translate3d(" +
              (w / 2 - camera.x * scale) +
              "px," +
              (cy - camera.y * scaleY) +
              "px,0) scale(" +
              camera.z +
              ")",
      }
    : undefined;
  return (
    <div
      className={"viewfinder" + (moving ? " moving" : "")}
      role="region"
      aria-label="Island map. Use arrow keys to pan, plus or minus to zoom and Home to reset."
      inert={hidden}
      ref={frame}
      tabIndex={hidden ? -1 : 0}
      {...controls}
    >
      {failed ? (
        <div className="mapFallback">
          <p role="status">Island art unavailable. Choose a destination.</p>
          {places.map((p) => (
            <a key={p.id} href={"#" + p.id}>
              <DistrictIcon id={p.id} />
              {p.name}
            </a>
          ))}
        </div>
      ) : (
        <div className="terrain" style={style}>
          <div className="skyline">
            <Activity paused={paused} hidden={hidden} />
          </div>
          <svg
            viewBox={"0 0 " + width + " " + height}
            preserveAspectRatio="none"
            className="streets"
          >
            {(hot || active) && doors[hot || active!] && (
              <g
                pointerEvents="none"
                transform={"translate(" + doors[hot || active!].join(" ") + ")"}
                aria-hidden="true"
              >
                <ellipse
                  rx="13"
                  ry="5"
                  fill="#1268dd70"
                  stroke="#fff"
                  strokeWidth="1.7"
                />
                <ellipse rx="7" ry="2.8" fill="#8dffff" />
              </g>
            )}
            {places.map((p) => (
              <a
                key={p.id}
                href={"#" + p.id}
                className={
                  "lot" +
                  (hot === p.id ? " lit" : "") +
                  (active === p.id ? " selected" : "")
                }
                aria-label={p.name + " · " + p.site}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" && !moving) hover(p.id);
                }}
                onPointerLeave={() => hover("")}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) {
                    hover(p.id);
                    if (active || camera.z > 1.01)
                      cam.fly(p.x, p.y, 1.52, !!active);
                  }
                }}
                onBlur={() => hover("")}
              >
                <polygon points={p.area} />
              </a>
            ))}
          </svg>
          {places.map((p) => {
            const isHot = hot === p.id;
            if (active && !isHot && p.id !== active) return null;
            const [x, y] = p.label;
            return (
              <a
                tabIndex={-1}
                key={p.id}
                href={"#" + p.id}
                aria-hidden="true"
                draggable={false}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") hover(p.id);
                }}
                onPointerLeave={() => hover("")}
                className={
                  "pin pin-" + p.id + (isHot || active === p.id ? " hot" : "")
                }
                style={{
                  left: (x / width) * 100 + "%",
                  top: (y / height) * 100 + "%",
                  transform:
                    "translate(-50%,-100%) scale(" + 1 / camera.z + ")",
                }}
              >
                <DistrictIcon id={p.id} />
                <strong>{p.name}</strong>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
export function MiniMap({ cam }: { cam: Props["cam"] }) {
  const { w, h, scale, scaleY, camera, cy } = cam;
  return (
    <button
      className="mini"
      aria-label="Select a point on the minimap to zoom in. Press Enter to reset."
      onClick={(e) => {
        const bounds = e.currentTarget.getBoundingClientRect();
        if (!e.detail) cam.fly();
        else
          cam.fly(
            (width * (e.clientX - bounds.left)) / bounds.width,
            (height * (e.clientY - bounds.top)) / bounds.height,
            1.55,
          );
      }}
    >
      <svg viewBox="0 0 1200 675" aria-hidden>
        <path
          d="M287 370 387 213 541 128 680 175 932 90 1080 148 1180 257 1149 466 987 503 818 483 690 579 431 506 344 459Z"
          fill="#589ac3"
          stroke="#bdeaff"
          strokeWidth="15"
        />
        {places.map((p) => (
          <circle key={p.id} cx={p.x} cy={p.y} r={28} fill="#fff" />
        ))}
        <rect
          x={camera.x - (w * 0.5) / scale}
          y={camera.y - cy / scaleY}
          width={w / scale}
          height={h / scaleY}
          fill="#a1eaff30"
          stroke="#7efbff"
          strokeWidth="21"
        />
      </svg>
    </button>
  );
}
