"use client";
import { useEffect, useRef, memo } from "react";
import { coast, ocean } from "./coast";
import { buildStreet, city } from "./city";
import { height, width } from "@/lib/world";

function LivingScene({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d");
    if (!ctx) return;
    const road = buildStreet(),
      mask = new Path2D();
    for (const [x, y] of coast) mask.lineTo(x, y);
    mask.lineTo(width, height);
    mask.lineTo(0, height);
    mask.closePath();
    const reduce = matchMedia("(prefers-reduced-motion:reduce)");
    let visible = false,
      id = 0,
      last = 0,
      compact = false,
      night = false,
      slow = 0,
      adaptive = false,
      previous = 0,
      quality = 0;
    const paint = () => {
      ctx.clearRect(0, 0, width, height);
      ocean(ctx, elapsed.current, night, compact || adaptive, mask);
      city(ctx, elapsed.current, night, road, compact);
    };
    const frame = (now: number) => {
      const dt = now - last;
      if (previous && now - previous > 23) slow += 2;
      else slow = Math.max(0, slow - 0.35);
      previous = now;
      if (!compact && !adaptive && slow >= 12) {
        adaptive = true;
        resize();
        return;
      }
      if (dt >= (compact || adaptive ? 47 : 15)) {
        elapsed.current += Math.min(0.07, dt / 1000);
        last = now;

        paint();
      }
      id = requestAnimationFrame(frame);
    };
    const sync = () => {
      cancelAnimationFrame(id);
      night = document.documentElement.dataset.theme === "dark";
      if (!visible || document.hidden) return;
      last = performance.now();
      previous = 0;
      paint();
      if (!paused && !reduce.matches) id = requestAnimationFrame(frame);
    };
    const resize = () => {
      compact = el.clientWidth < 930;
      const ratio = Math.min(
        compact ? 0.76 : adaptive ? 0.76 : 1.18,
        Math.max(
          0.5,
          (el.clientWidth / width) * Math.min(devicePixelRatio, 1.4),
        ),
      );
      if (quality === ratio) return;
      quality = ratio;
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      ctx.setTransform(el.width / width, 0, 0, el.height / height, 0, 0);
      sync();
    };
    const ro = new ResizeObserver(resize),
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        sync();
      });
    const mo = new MutationObserver(sync);
    resize();
    ro.observe(el);
    io.observe(el);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(id);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, [paused]);
  return (
    <canvas
      className="living"
      ref={ref}
      aria-hidden="true"
      style={{ width: "100%", height: "100%", pointerEvents: "none" }}
    />
  );
}
export default memo(LivingScene);
