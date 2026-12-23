"use client";
/* eslint-disable react-hooks/refs -- imperative canvas renderer: the camera object exposes callbacks and DOM binders, not render data. */
import { memo, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { places, height, width } from "@/lib/world";
import { islandOccluders } from "@/lib/islandNav";
import { islandNodes as doors } from "@/lib/islandNav";
import { debugPaths } from "../engine/debugPaths";
import { DistrictIcon } from "../MapScene";
import type { WorldCamera, Fit } from "../engine/camera";
import { drawGuide } from "../engine/guide";
import { guide, stepGuide } from "../engine/walker";
import { useLatest } from "../engine/useLatest";

const LivingScene = dynamic(() => import("../scene/LivingScene"), {
  ssr: false,
});

const compactArt =
  "(max-width:900px),(max-width:1149px) and (max-aspect-ratio:5/4)";

// Match PreloadIsland and the CSS on the very first effect. The React theme
// observer may still be hydrating, especially on a dark-mode phone.
function watchPainting(image: HTMLImageElement) {
  const media = matchMedia(compactArt);
  const update = () => {
    const tone =
      document.documentElement.dataset.theme === "dark" ? "night" : "day";
    image.src = "/world/" + tone + (media.matches ? "-small" : "") + ".webp";
  };
  update();
  media.addEventListener("change", update);
  return () => {
    media.removeEventListener("change", update);
    image.onload = image.onerror = null;
  };
}

export const isPhone = (w: number, h: number) =>
  w <= 900 || (w < 1150 && (h <= 370 || h > w * 0.75));
/** Island framing: right/bottom aligned rest view, uniform scale. */
export const fitIsland: Fit = (w, h) => {
  if (isPhone(w, h)) {
    const s = Math.max((w * 1.31) / width, h / height);
    return {
      s,
      home: {
        x: Math.min(width - w / 2 / s, Math.max(785, width - w / 2 / s - 6)),
        y: height / 2,
        z: 1,
      },
      minZ: 1,
      maxZ: 2.6,
    };
  }
  // Preserve the clear western sky for the headline on taller desktops.
  const s = w / width;
  return {
    s,
    home: { x: width - w / 2 / s, y: height - h / 2 / s, z: 1 },
    minZ: 1,
    maxZ: 2.6,
  };
};

function Ambient({ paused }: { paused: boolean }) {
  const [ready, set] = useState(false);
  useEffect(() => {
    if (paused) return;
    const ric = window.requestIdleCallback;
    if (typeof ric === "function") {
      const id = ric(() => set(true));
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => set(true), 250);
    return () => window.clearTimeout(id);
  }, [paused]);
  return ready ? <LivingScene paused={paused} /> : null;
}

/** Viewport-sized canvas that draws the guide crisply at any zoom. */
function Actors({ cam, night }: { cam: WorldCamera; night: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const camRef = useLatest(cam);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = el.getContext("2d");
    if (!c) return;
    const art = new Image();
    const unwatch = watchPainting(art);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0,
      visible = true,
      last = performance.now();
    let previous = "";
    const fit = () => {
      previous = "";
      const { clientWidth, clientHeight } = el;
      const dpr = Math.min(window.devicePixelRatio || 1, clientWidth < 900 ? 1.5 : 2);
      const w = Math.round(clientWidth * dpr), h = Math.round(clientHeight * dpr);
      if (el.width !== w) el.width = w;
      if (el.height !== h) el.height = h;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (guide.scene === "island") stepGuide(reduce.matches ? 0 : dt, false);
      const m = camRef.current.metrics;
      const view = camRef.current.getView();
      if (!guide.moving && m) {
        const key = [
          view.x,
          view.y,
          view.z,
          m.s,
          guide.scene,
          guide.visible,
          guide.alpha,
          guide.x,
          guide.y,
          guide.pose,
          guide.facing,
          guide.frame,
          art.complete,
        ].join("/");
        if (previous === key) {
          if (!document.hidden && visible) raf = requestAnimationFrame(frame);
          return;
        }
        previous = key;
      } else previous = "";
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, el.width, el.height);
      if (m && guide.scene === "island" && guide.visible) {
        const v = camRef.current.getView();
        const dpr = el.width / Math.max(1, el.clientWidth);
        const sz = m.s * v.z;
        c.setTransform(
          dpr * sz,
          0,
          0,
          dpr * sz,
          dpr * (el.clientWidth / 2 - v.x * sz),
          dpr * (el.clientHeight / 2 - v.y * sz),
        );
        c.globalAlpha = guide.alpha;
        drawGuide(
          c,
          guide.x,
          guide.y,
          Math.max(31, (guide.moving ? 50 : 36) / sz),
          guide.facing,
          guide.pose,
          guide.frame,
          night,
          0.9,
        );
        c.globalAlpha = 1;
        // Redraw painted occluders over the guide when it walks behind them.
        if (art.complete && art.naturalWidth)
          for (const o of islandOccluders) {
            if (guide.y >= o.base) continue;
            const xs = o.poly.map((p) => p[0]),
              ys = o.poly.map((p) => p[1]);
            const gx0 = Math.min(...xs),
              gx1 = Math.max(...xs);
            if (guide.x < gx0 - 12 || guide.x > gx1 + 12) continue;
            c.save();
            c.beginPath();
            o.poly.forEach(([x, y], k) =>
              k ? c.lineTo(x, y) : c.moveTo(x, y),
            );
            c.closePath();
            c.clip();
            // Keep a visible silhouette through foreground foliage.
            c.globalAlpha = 0.46;
            const kx = art.naturalWidth / width,
              ky = art.naturalHeight / height;
            const y0 = Math.min(...ys);
            c.drawImage(
              art,
              gx0 * kx,
              y0 * ky,
              (gx1 - gx0) * kx,
              (o.base - y0) * ky,
              gx0,
              y0,
              gx1 - gx0,
              o.base - y0,
            );
            c.restore();
          }
        if (process.env.NODE_ENV === "development") debugPaths(c, false);
      }
      if (!document.hidden && visible) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const vis = () => {
      if (visible && !document.hidden && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      vis();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", vis);
    return () => {
      cancelAnimationFrame(raf);
      unwatch();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [night, camRef]);
  return <canvas ref={ref} className="actors" aria-hidden="true" />;
}

type Props = {
  inactive?: boolean;
  cam: WorldCamera;
  active?: string;
  hot: string;
  hover: (id: string) => void;
  paused: boolean;
  night: boolean;
  onEnter: (id: string, from?: { x: number; y: number }) => void;
};
function IslandScene({
  inactive,
  cam,
  active,
  hot,
  hover,
  paused,
  night,
  onEnter,
}: Props) {
  const [failed, mark] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => mark(false);
    img.onerror = () => mark(true);
    return watchPainting(img);
  }, [night]);
  const s = cam.metrics?.s ?? 0;
  const moving = cam.snap.moving;
  const lit = hot || active;
  return (
    <div
      className={"viewfinder" + (moving ? " moving" : "")}
      inert={inactive}
      role="region"
      aria-label="Island map. Drag or use arrow keys to move, plus and minus to zoom, 0 to reset."
      ref={cam.setFrame}
      tabIndex={0}
      {...cam.handlers}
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
        <div
          className="terrain"
          ref={cam.bind}
          style={s ? { width: width * s, height: height * s } : undefined}
        >
          <div className="skyline">
            <Ambient paused={paused} />
          </div>
          <svg
            viewBox={"0 0 " + width + " " + height}
            preserveAspectRatio="none"
            className="streets"
          >
            {lit && doors[lit] && (
              <g
                pointerEvents="none"
                transform={"translate(" + doors[lit].join(" ") + ")"}
                aria-hidden="true"
                className="doorRing"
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
                onClick={(e) => {
                  e.preventDefault();
                  onEnter(p.id, { x: e.clientX, y: e.clientY });
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse" && !moving) hover(p.id);
                }}
                onPointerLeave={() => hover("")}
                onFocus={(e) => {
                  hover(p.id);
                  if (
                    e.currentTarget.matches(":focus-visible") &&
                    cam.snap.z > 1.06
                  )
                    cam.focus(p.x, p.y);
                }}
                onBlur={() => hover("")}
              >
                <polygon points={p.area} />
              </a>
            ))}
          </svg>
          {places.map((p) => {
            const [x, y] = p.label;
            return (
              <a
                tabIndex={-1}
                key={p.id}
                href={"#" + p.id}
                aria-hidden="true"
                draggable={false}
                onClick={(e) => {
                  e.preventDefault();
                  onEnter(p.id, { x: e.clientX, y: e.clientY });
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") hover(p.id);
                }}
                onPointerLeave={() => hover("")}
                className={
                  "pin pin-" +
                  p.id +
                  (hot === p.id || active === p.id ? " hot" : "")
                }
                style={{
                  left: (x / width) * 100 + "%",
                  top: (y / height) * 100 + "%",
                }}
              >
                <DistrictIcon id={p.id} />
                <strong>{p.name}</strong>
              </a>
            );
          })}
        </div>
      )}
      {!inactive && <Actors cam={cam} night={night} />}
    </div>
  );
}
export default memo(IslandScene);

export function MiniMap({
  cam,
  onPick,
}: {
  cam: WorldCamera;
  onPick: (x: number, y: number) => void;
}) {
  const m = cam.metrics,
    v = cam.snap;
  if (!m) return null;
  const vw = cam.size.w / (m.s * v.z),
    vh = cam.size.h / (m.s * v.z);
  return (
    <button
      className="mini"
      aria-label="Minimap. Select a point to move there. Press Enter to reset the view."
      onClick={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        if (!e.detail) cam.reset();
        else
          onPick(
            (width * (e.clientX - b.left)) / b.width,
            (height * (e.clientY - b.top)) / b.height,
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
        {guide.visible && guide.scene === "island" && (
          <circle
            cx={guide.x}
            cy={guide.y}
            r={26}
            fill="#ffb347"
            stroke="#0b1328"
            strokeWidth="8"
          />
        )}
        <rect
          x={v.x - vw / 2}
          y={v.y - vh / 2}
          width={vw}
          height={vh}
          fill="#a1eaff30"
          stroke="#7efbff"
          strokeWidth="21"
        />
      </svg>
    </button>
  );
}
