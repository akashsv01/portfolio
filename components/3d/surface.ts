import { ridges } from "@/lib/landscape";
import { renderer, type Command } from "./renderer";
export function mount(host: HTMLDivElement) {
  const links = Array.from(host.querySelectorAll<HTMLElement>(".peak"));
  const container = host.querySelector(".raster")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true,
    clear = 0,
    disposed = false;
  function canvas() {
    const el = document.createElement("canvas");
    container.replaceChildren(el);
    return el;
  }
  function place(values: number[]) {
    links.forEach((el, i) => {
      el.style.transform =
        "translate3d(" +
        values[i * 2].toFixed(1) +
        "px," +
        values[i * 2 + 1].toFixed(1) +
        "px,0)";
    });
    if (!host.hasAttribute("data-ready")) host.setAttribute("data-ready", "");
  }
  let worker: Worker | undefined;
  let local: ReturnType<typeof renderer> | undefined;
  function send(c: Command) {
    if (worker) worker.postMessage(c);
    else local?.update(c);
  }
  function start() {
    send({
      w: host.clientWidth,
      h: host.clientHeight,
      density: devicePixelRatio,
      dark: document.documentElement.dataset.theme === "dark",
      visible: visible && !document.hidden,
      still: reduce.matches || host.hasAttribute("data-paused"),
    });
  }
  function fallback() {
    if (disposed || local) return;
    worker?.terminate();
    worker = undefined;
    local = renderer(canvas(), place);
    start();
  }
  // The browser keeps navigation and keyboard input independent of rasterization.
  if (
    typeof Worker !== "undefined" &&
    typeof HTMLCanvasElement.prototype.transferControlToOffscreen === "function"
  ) {
    try {
      worker = new Worker(new URL("./landscape.worker.ts", import.meta.url));
      worker.onmessage = (event: MessageEvent<number[]>) => place(event.data);
      worker.onerror = fallback;
      const bitmap = canvas().transferControlToOffscreen();
      worker.postMessage({ canvas: bitmap }, [bitmap]);
    } catch {
      fallback();
    }
  } else fallback();
  function move(e: PointerEvent) {
    if (visible && !reduce.matches)
      send({
        mx: e.clientX / host.clientWidth - 0.5,
        my: e.clientY / host.clientHeight - 0.5,
      });
  }
  function activate(event: Event) {
    const focus = ridges.findIndex(
      (n) => n.id === (event as CustomEvent).detail,
    );
    send({ focus });
    links.forEach((link, i) => link.classList.toggle("active", i === focus));
    clearTimeout(clear);
    clear = window.setTimeout(
      () => links.forEach((link) => link.classList.remove("active")),
      2350,
    );
  }
  const sizing = new ResizeObserver(start);
  sizing.observe(host);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  });
  view.observe(host);
  const observer = new MutationObserver(start);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  observer.observe(host, {
    attributes: true,
    attributeFilter: ["data-paused"],
  });
  document.addEventListener("visibilitychange", start);
  reduce.addEventListener("change", start);
  host.addEventListener("pointermove", move);
  window.addEventListener("asv:signal", activate);
  start();
  return () => {
    disposed = true;
    worker?.terminate();
    local?.stop();
    clearTimeout(clear);
    sizing.disconnect();
    view.disconnect();
    observer.disconnect();
    reduce.removeEventListener("change", start);
    document.removeEventListener("visibilitychange", start);
    host.removeEventListener("pointermove", move);
    window.removeEventListener("asv:signal", activate);
  };
}
