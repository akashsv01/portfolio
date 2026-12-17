"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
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
import { command } from "@/lib/worldBus";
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
  const [place, setPlace] = useState("home");
  const current = studies.find((s) => s.slug === place);
  const district = places.find((s) => s.id === place);
  const contextName = current?.name ?? district?.site ?? "Akash World";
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
    if (open && !el.open) {
      setPlace(document.querySelector("main")?.dataset.location ?? "home");
      el.showModal();
      input.current?.focus({ preventScroll: true });
    }
    if (!open && el.open) {
      abort.current?.abort();
      el.close();
    }
  }, [open]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history, busy]);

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
    if (!turns.length && current) {
      turns.push({
        role: "assistant",
        content: "Exploring " + current.name,
        focus: ["project:" + current.slug],
      });
    }
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    let reply: Exchange["reply"];
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
        ...respond(question, turns),
        mode: "local",
        notice: (e as { rate?: boolean }).rate ? "rate-limited" : "offline",
      };
    } finally {
      abort.current = null;
    }
    setBusy(false);
    setHistory((h) => [...h.slice(-23), { question, reply }]);
    // A navigation the visitor explicitly asked for is carried out.
    if (reply.navigate) {
      close();
      command({ type: "go", id: reply.navigate });
    } else if (reply.projects[0])
      command({ type: "highlight", id: reply.projects[0] });
  }
  function act(a: Action) {
    if (a.type === "go") {
      command({ type: "go", id: a.id });
      close();
    } else if (a.type === "tour") {
      command({ type: "tour", tour: a.tour });
      close();
    }
  }
  return (
    <dialog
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
                Answers come from his verified résumé and project records.
                Please leave out private details.
              </p>
              {(current
                ? [
                    "What did Akash contribute to " + current.name + "?",
                    "How does " + current.name + " work?",
                    "What was the main trade-off in " + current.name + "?",
                  ]
                : starters.slice(0, 4)
              ).map((q) => (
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
                  <summary>
                    {reply.sources.length === 1
                      ? "Source"
                      : reply.sources.length + " sources"}
                  </summary>
                  {reply.sources.map((id) => {
                    const doc = corpus.docs.find((d) => d.id === id);
                    if (!doc) return null;
                    const site = entityById(doc.entity)?.destination;
                    const slug =
                      doc.entity.startsWith("project:") && doc.entity.slice(8);
                    if (slug)
                      return (
                        <a key={id} href={"/projects/" + slug}>
                          {doc.title} ↗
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
              {reply.notice && (
                <p className="notice">
                  {reply.notice === "rate-limited"
                    ? "The AI service is busy, so this answer comes straight from the verified records."
                    : reply.notice === "offline"
                      ? "Answered from the verified records on this device."
                      : "I used the portfolio records for this answer."}
                </p>
              )}
              {i === history.length - 1 && reply.projects.length > 0 && (
                <div className="previews actions">
                  {reply.projects.slice(0, 2).map((slug) => {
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
                        !reply.projects.slice(0, 2).includes(a.id),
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
                  {reply.followUps.slice(0, 2).map((f) => (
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
