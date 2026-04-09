"use client";

import { useState, useRef, useEffect, FormEvent } from "react";

import { personal, skillCategories, experiences } from "@/lib/data";

type Line = { type: "in" | "out"; text: string };

function formatSkillsBlock(): string {
  return skillCategories
    .map(
      (c) => `\n[ ${c.title} ]\n${c.items.map((x) => `  • ${x}`).join("\n")}`,
    )
    .join("\n");
}

function runCommand(raw: string): string[] {
  const cmd = raw.trim().toLowerCase();
  if (!cmd) return [];

  if (cmd === "help") {
    return [
      "Commands:",
      "  whoami     — your host speaks",
      "  skills     — stack by category",
      "  experience — roles & companies",
      "  resume     — download resume",
      "  contact    — email & links",
      "  clear      — reset terminal",
    ];
  }
  if (cmd === "whoami") return [personal.name];
  if (cmd === "skills") {
    return [`Skills (by category):`, formatSkillsBlock()];
  }
  if (cmd === "experience") {
    return experiences.flatMap((e) => [
      `— ${e.role} @ ${e.company} (${e.period})`,
      `  ${e.location}`,
    ]);
  }
  if (cmd === "resume") {
    if (personal.resumePath) {
      return [
        "Downloading resume…",
        `If nothing happens, open ${personal.resumePath} in your browser.`,
      ];
    }
    return [
      "No résumé file configured.",
      "Add `resume.pdf` to /public and set personal.resumePath in lib/data.ts to `/resume.pdf`.",
    ];
  }
  if (cmd === "contact") {
    return [
      `Email: ${personal.email}`,
      `Phone: ${personal.phone}`,
      `LinkedIn: ${personal.linkedin}`,
      `GitHub: ${personal.github}`,
    ];
  }
  if (cmd === "clear") return [];

  return [`command not found: ${raw.trim()}. Type help`];
}

export default function TerminalSection() {
  const [lines, setLines] = useState<Line[]>([
    {
      type: "out",
      text: "akash@portfolio:~$ Welcome. Type `help` for commands.",
    },
  ]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  /** Scroll only the terminal body — not `scrollIntoView`, which scrolls the whole page. */
  useEffect(() => {
    const el = bottomRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const submit = () => {
    const cmd = input.trim();
    if (!cmd) return;

    if (cmd.toLowerCase() === "clear") {
      setInput("");
      setLines([{ type: "out", text: "akash@portfolio:~$ " }]);
      return;
    }

    setLines((prev) => [
      ...prev,
      { type: "in", text: `akash@portfolio:~$ ${cmd}` },
    ]);
    setInput("");

    const out = runCommand(cmd);
    if (cmd.toLowerCase() === "resume" && personal.resumePath) {
      setLines((prev) => [
        ...prev,
        ...out.map((t) => ({ type: "out" as const, text: t })),
      ]);
      const path = personal.resumePath;
      const filename = path.split("/").pop() || "resume.pdf";
      void (async () => {
        try {
          const res = await fetch(path);
          if (!res.ok) throw new Error("fetch failed");
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          a.rel = "noopener noreferrer";
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        } catch {
          window.open(path, "_blank", "noopener,noreferrer");
        }
      })();
      return;
    }
    if (out.length) {
      setLines((prev) => [
        ...prev,
        ...out.map((t) => ({ type: "out" as const, text: t })),
      ]);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  return (
    <section id="terminal" className="wrap split">
      <div>
        <h2>Terminal</h2>
        <p>
          Try <code>skills</code>, <code>experience</code> or{" "}
          <code>contact</code>. Type <code>help</code> for all commands.
        </p>
      </div>
      <div className="console" ref={bottomRef}>
        <div role="log" aria-label="Terminal output">
          {lines.map((line, i) => (
            <div key={i} className={line.type}>
              {line.text}
            </div>
          ))}
        </div>
        <form onSubmit={onSubmit}>
          <span aria-hidden="true">$</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            aria-label="Terminal command"
          />
          <button aria-label="Enter command">Enter</button>
        </form>
      </div>
    </section>
  );
}
