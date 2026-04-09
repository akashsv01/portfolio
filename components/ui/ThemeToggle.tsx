"use client";
import Icon from "./Icon";
export default function ThemeToggle() {
  function warm() {
    if (!document.querySelector(".world")) return;
    const sheet = document.querySelector(".inDistrict");
    const next =
      document.documentElement.dataset.theme === "dark" ? "day" : "night";
    const mobile = matchMedia(
      "(max-width:900px),(max-width:1149px) and (max-aspect-ratio:5/4)",
    ).matches;
    const image = new Image();
    image.src =
      "/world/" +
      (sheet
        ? "blocks" + (next === "night" ? "-night" : "")
        : next + (mobile ? "-small" : "")) +
      ".webp";
    image.decode().catch(() => {});
  }
  function theme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.preference = next;
      root.dataset.theme = next;
    };
    if (
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      document.startViewTransition(apply);
    else apply();
    try {
      localStorage.setItem("asv-theme", next);
    } catch {}
  }

  return (
    <button
      className="theme"
      aria-label="Switch light or dark theme"
      title="Switch theme"
      onPointerEnter={warm}
      onFocus={warm}
      onClick={theme}
    >
      <Icon name="sun" size={21} />
      <Icon name="moon" size={20} />
    </button>
  );
}
