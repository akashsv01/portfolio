"use client";
import { brand } from "@/lib/brand";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { validPlace } from "@/lib/assistant/context";
import { ChatIcon } from "./ChatIcon";
import Icon from "@/components/ui/Icon";
import {
  respond,
  type Reply,
  type Turn,
  type Action,
} from "@/lib/assistant/engine";
import { corpus, entityById } from "@/lib/assistant/corpus";
import { places } from "@/lib/world";
import { command, requestTour, validDestination } from "@/lib/worldBus";
import { studies } from "@/lib/studies";
import { personal } from "@/lib/data";

type Exchange = {
  question: string;
  reply: Reply & { mode?: string; notice?: string };
};
type Mood =
  "greeting" | "idle" | "listening" | "thinking" | "responding" | "error";
const starters = [
  "Who is Akash?",
  "What did he build at Cisco?",
  "Which projects show backend engineering?",
  "Compare KickOff26 and OmniPitch",
  "Take me on a tour",
];

/** Turn plain text with "• " bullets and blank lines into readable blocks. */
function Answer({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="answer">
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        const bullets = lines.filter((l) => /^(•|\d+\.)\s/.test(l));
        if (bullets.length >= 2 && bullets.length >= lines.length - 1) {
          const lead = lines.find((l) => !/^(•|\d+\.)\s/.test(l));
          return (
            <div key={i}>
              {lead && <p>{lead}</p>}
              <ul>
                {bullets.map((l, k) => (
                  <li key={k}>{l.replace(/^(•|\d+\.)\s/, "")}</li>
                ))}
              </ul>
            </div>
          );
        }
        return <p key={i}>{b}</p>;
      })}
    </div>
  );
}

export default function PortfolioChat({
  open,
  close,
}: {
  open: boolean;
  close: () => void;
}) {
  const router = useRouter();
  const [place, setPlace] = useState("home");
  const current = studies.find((s) => s.slug === place);
  const district = places.find((s) => s.id === place);
  const contextName =
    current?.name ??
    (place === "projects" ? "Project City" : district?.site) ??
    (
      {
        recruiter: "Recruiter view",
        certifications: "Certifications",
        testimonials: "Recommendations",
        tours: "Guided tours",
      } as Record<string, string>
    )[place] ??
    brand;
  const prompts = current
    ? [
        "What did Akash contribute to " + current.name + "?",
        "How does " + current.name + " work?",
        "What was the main trade-off in " + current.name + "?",
      ]
    : place === "honors"
      ? [
          "What happened at DevFest DC?",
          "What did Akash build at the Microsoft Premier League Hackathon?",
          "Which certifications does he hold?",
        ]
      : place === "skills"
        ? [
            "Where has Akash used Python?",
            "Which projects use databases?",
            "What did he automate at Cisco?",
          ]
        : place === "recruiter"
          ? [
              "What roles is Akash looking for?",
              "When does he graduate?",
              "Show me his resume",
            ]
          : starters.slice(0, 4);
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [history, setHistory] = useState<Exchange[]>([]);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    if (open) {
      const update = () => {
        const id =
          document.querySelector<HTMLElement>(".world")?.dataset.location ??
          location.pathname.split("/").filter(Boolean).at(-1);
        setPlace(id === "list" ? "projects" : validPlace(id) ? id : "home");
      };
      update();
      window.addEventListener("hashchange", update);
      if (!el.open) el.showModal();
      input.current?.focus({ preventScroll: true });
      const guide = document.querySelector(".tourDialogue");
      const reserve = () => {
        const top = guide?.getBoundingClientRect().top;
        if (top != null) el.style.setProperty("--guide-clearance", Math.ceil(window.innerHeight - top + 8) + "px");
      };
      const observer = new ResizeObserver(reserve);
      if (guide) {
        reserve();
        observer.observe(guide);
        window.addEventListener("resize", reserve);
      }
      return () => {
        observer.disconnect();
        el.style.removeProperty("--guide-clearance");
        window.removeEventListener("resize", reserve);
        window.removeEventListener("hashchange", update);
      };
    }
    if (!open && el.open) {
      abort.current?.abort();
      el.close();
      document
        .querySelector<HTMLButtonElement>(".portfolio-chat-fab-btn")
        ?.focus({ preventScroll: true });
    }
  }, [open]);
  useEffect(() => {
    const viewport = log.current;
    if (!viewport || !open) return;
    if (busy) viewport.scrollTop = viewport.scrollHeight;
    else
      viewport
        .querySelector<HTMLElement>(".exchange:last-of-type")
        ?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [history, busy, open]);

  const last = history.at(-1);
  const mood: Mood = busy
    ? "thinking"
    : last?.reply.notice &&
        last.reply.mode === "local" &&
        last.reply.intent === "out-of-scope"
      ? "error"
      : focused
        ? "listening"
        : last
          ? "responding"
          : history.length
            ? "idle"
            : "greeting";

  async function ask(raw: string) {
    const question = raw.trim();
    if (!question || busy) return;
    setText("");
    const turns: Turn[] = history.flatMap((h) => [
      { role: "user" as const, content: h.question },
      {
        role: "assistant" as const,
        content: h.reply.answer,
        focus: h.reply.focus,
      },
    ]);
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    let reply: Exchange["reply"];
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          place,
          messages: [...turns.slice(-12), { role: "user", content: question }],
        }),
        signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(20000)]),
      });
      if (res.status === 429)
        throw Object.assign(new Error("rate"), { rate: true });
      if (!res.ok) throw new Error("server");
      reply = await res.json();
    } catch (e) {
      if (ctrl.signal.aborted) {
        setBusy(false);
        return;
      }
      // Offline or server trouble: answer from the same verified knowledge locally.
      reply = {
        ...respond(question, turns, place),
        mode: "local",
        notice: (e as { rate?: boolean }).rate ? "rate-limited" : "offline",
      };
    } finally {
      abort.current = null;
    }
    setBusy(false);
    setHistory((h) => [...h.slice(-23), { question, reply }]);
    // A navigation the visitor explicitly asked for is carried out.
    if (reply.navigate) act({ type: "go", id: reply.navigate, label: "" });
  }
  function act(a: Action) {
    const inWorld = !!document.querySelector("main.world");
    if (a.type === "go" && validDestination(a.id)) {
      close();
      if (inWorld) command({ type: "go", id: a.id });
      else router.push("/#" + a.id);
    } else if (a.type === "tour") {
      close();
      if (inWorld) command({ type: "tour", tour: a.tour });
      else if (requestTour(a.tour)) router.push("/#tours");
    }
  }
  return (
    <dialog
      data-place={place}
      className="portfolio-chat-panel asv"
      ref={dialog}
      aria-label="ASV.ai, Akash’s portfolio guide"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="guide">
        <div className="guideHeader" data-mood={mood}>
          <ChatIcon size={37} />
          <strong>ASV.ai</strong>
          <span className="moodLabel" aria-live="polite">
            {mood === "thinking" ? "Checking sources…" : contextName}
          </span>
          <button aria-label="Close ASV.ai" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <div
          className="guideLog"
          ref={log}
          role="log"
          aria-label="Conversation"
          aria-live="polite"
        >
          {!history.length && !busy && (
            <div className="welcome">
              <h2>
                {current
                  ? "Explore " + current.name
                  : "What would you like to know about Akash?"}
              </h2>
              <p className="privacy">
                Ask about his work or get directions around the island. Keep
                personal details out of the chat.
              </p>
              {prompts.map((q) => (
                <button key={q} onClick={() => ask(q)}>
                  {q}
                  <Icon name="arrow" size={16} />
                </button>
              ))}
            </div>
          )}
          {history.map(({ question, reply }, i) => (
            <article key={i} className="exchange">
              <p className="asked">{question}</p>
              <Answer text={reply.answer} />
              {reply.sources.length > 0 && (
                <details className="answerSources">
                  <summary>Sources</summary>
                  {reply.sources
                    .filter((id, index, list) => {
                      const entity = corpus.docs.find(
                        (d) => d.id === id,
                      )?.entity;
                      return (
                        entity &&
                        list.findIndex(
                          (key) =>
                            corpus.docs.find((d) => d.id === key)?.entity ===
                            entity,
                        ) === index
                      );
                    })
                    .map((id) => {
                      const doc = corpus.docs.find((d) => d.id === id);
                      if (!doc) return null;
                      const site = entityById(doc.entity)?.destination;
                      const slug =
                        doc.entity.startsWith("project:") &&
                        doc.entity.slice(8);
                      const repo = slug
                        ? studies.find((s) => s.slug === slug)
                        : undefined;
                      if (repo?.privateRepo)
                        return (
                          <Link
                            key={id}
                            href={"/projects/" + repo.slug}
                            onClick={close}
                          >
                            {repo.name} case study
                          </Link>
                        );
                      if (repo && !repo.privateRepo)
                        return (
                          <a
                            key={id}
                            href={repo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {repo.name} on GitHub ↗
                          </a>
                        );
                      if (site)
                        return (
                          <button
                            key={id}
                            onClick={() =>
                              act({ type: "go", id: site, label: doc.title })
                            }
                          >
                            {doc.title} →
                          </button>
                        );
                      return (
                        <a
                          key={id}
                          href={personal.resumePath}
                          target="_blank"
                          rel="noopener"
                        >
                          {doc.title} ↗
                        </a>
                      );
                    })}
                </details>
              )}
              {(reply.notice === "offline" ||
                reply.notice === "rate-limited") && (
                <p className="notice">
                  {reply.notice === "rate-limited"
                    ? "It’s busy right now. I found this in Akash’s portfolio."
                    : reply.notice === "offline"
                      ? "You’re seeing an offline answer from Akash’s portfolio."
                      : "I used the portfolio records for this answer."}
                </p>
              )}
              {i === history.length - 1 &&
                reply.projects.some((s) => s !== place) && (
                  <div className="previews actions">
                    {reply.projects
                      .filter((s) => s !== place)
                      .slice(0, 2)
                      .map((slug) => {
                        const p = studies.find((s) => s.slug === slug);
                        return (
                          p && (
                            <button
                              key={slug}
                              className="askProject"
                              onClick={() =>
                                act({ type: "go", id: slug, label: "" })
                              }
                            >
                              <Image
                                src={p.thumbnail}
                                alt=""
                                width={54}
                                height={40}
                                unoptimized
                              />
                              <span>
                                {p.name}
                                <small>{p.domain}</small>
                              </span>
                            </button>
                          )
                        );
                      })}
                  </div>
                )}
              <div className="actions">
                {i === history.length - 1 &&
                  reply.actions
                    .filter(
                      (a) =>
                        a.type !== "go" ||
                        (a.id !== place &&
                          !reply.projects
                            .filter((s) => s !== place)
                            .slice(0, 2)
                            .includes(a.id)),
                    )
                    .map((a, k) =>
                      a.type === "resume" ? (
                        <a
                          key={k}
                          href={personal.resumePath}
                          target="_blank"
                          rel="noopener"
                        >
                          {a.label} <Icon name="down" size={15} />
                        </a>
                      ) : a.type === "email" ? (
                        <a key={k} href={"mailto:" + personal.email}>
                          {a.label} <Icon name="mail" size={15} />
                        </a>
                      ) : (
                        <button key={k} onClick={() => act(a)}>
                          {a.label} <Icon name="arrow" size={15} />
                        </button>
                      ),
                    )}
              </div>
              {i === history.length - 1 && reply.followUps.length > 0 && (
                <div className="followUps" aria-label="Suggested questions">
                  {reply.followUps
                    .filter(
                      (f) =>
                        !history.some(
                          (h) => h.question.toLowerCase() === f.toLowerCase(),
                        ),
                    )
                    .slice(0, 2)
                    .map((f) => (
                      <button key={f} onClick={() => ask(f)}>
                        {f}
                      </button>
                    ))}
                </div>
              )}
            </article>
          ))}
          {busy && (
            <p className="thinking" role="status">
              <span aria-hidden="true" />
              Checking the portfolio…
            </p>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <input
            ref={input}
            aria-label="Ask about Akash"
            placeholder="Ask about projects, experience, skills…"
            value={text}
            maxLength={1000}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setText(e.target.value)}
          />
          {busy ? (
            <button
              type="button"
              aria-label="Stop"
              onClick={() => abort.current?.abort()}
            >
              <Icon name="close" />
            </button>
          ) : (
            <button disabled={!text.trim()} aria-label="Send question">
              <Icon name="arrow" />
            </button>
          )}
        </form>
      </div>
    </dialog>
  );
}
