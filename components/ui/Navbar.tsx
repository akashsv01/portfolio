"use client";
import { useEffect, useRef, useState } from "react";
import {
  navSections,
  navPrimaryDesktop,
  navMoreDropdown,
  personal,
} from "@/lib/data";
import ThemeToggle from "./ThemeToggle";
import Icon from "./Icon";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");
  const header = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const sections = ["home", ...navSections].map((id) =>
      document.getElementById(id),
    );
    function track() {
      header.current?.classList.toggle("docked", window.scrollY > 32);
      const current = sections
        .filter(
          (el) =>
            el && el.getBoundingClientRect().top <= window.innerHeight * 0.31,
        )
        .pop();
      setActive(
        window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2
          ? "contact"
          : (current?.id ?? "home"),
      );
    }
    function dismiss(e: Event) {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        header.current?.contains(document.activeElement)
      ) {
        setOpen(false);
        button.current?.focus();
      }
    }
    track();
    window.addEventListener("scroll", track, { passive: true });
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      if (!document.documentElement.dataset.preference)
        document.documentElement.dataset.theme = scheme.matches
          ? "dark"
          : "light";
    }
    scheme.addEventListener("change", sync);
    return () => {
      window.removeEventListener("scroll", track);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
      scheme.removeEventListener("change", sync);
    };
  }, []);
  const link = (id: string) => (
    <a
      href={"#" + id}
      key={id}
      onClick={() => setOpen(false)}
      aria-current={id === active ? "location" : undefined}
    >
      {id === "honors" ? "Honors & awards" : id}
    </a>
  );
  return (
    <header ref={header} className="mast">
      <nav
        aria-label="Portfolio"
        className="wide flex items-center justify-between"
      >
        <a
          href="#home"
          className="mark"
          aria-label="ASV home"
          onClick={() => setOpen(false)}
        >
          ASV<span>.</span>
        </a>
        <div className="actions flex items-center">
          <ThemeToggle />
          <a
            className="resume"
            href={personal.resumePath ?? "#contact"}
            target="_blank"
            rel="noopener"
          >
            Résumé <Icon name="external" size={15} />
          </a>
        </div>
        <div className="menu">
          <div className="primary">{navPrimaryDesktop.map(link)}</div>
          <button
            type="button"
            className="more"
            ref={button}
            aria-expanded={open}
            aria-controls="sections"
            aria-label="More sections"
            onClick={() => setOpen(!open)}
          >
            <span>
              More <Icon name="chevron" size={15} />
            </span>
            <Icon name={open ? "close" : "menu"} size={23} />
          </button>
          <div className="dropdown" id="sections" hidden={!open}>
            <div className="mobileLinks">{navPrimaryDesktop.map(link)}</div>
            {navMoreDropdown.map(link)}
          </div>
        </div>
      </nav>
    </header>
  );
}
