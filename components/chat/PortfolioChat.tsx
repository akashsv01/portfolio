"use client";
import { useEffect, useRef, useState } from "react";
import { stopTitle, tours } from "@/lib/world";
import Image from "next/image";
import { ChatIcon } from "./ChatIcon";
import Icon from "@/components/ui/Icon";
import { answer, type GuideReply } from "@/lib/chat/guide";
import { ridges, sendSignal } from "@/lib/landscape";
import { studies } from "@/lib/studies";
import { personal, navSections } from "@/lib/data";

type Message = GuideReply & { question: string };
const prompts = [
  "What did Akash build at Cisco?",
  "Show me his strongest projects",
  "What are his technical skills?",
  "Is he looking for work?",
  "Download résumé",
];
const sections: Record<string, string> = {
  experience: "Experience",
  automation: "AI & automation",
  education: "Education",
  projects: "Projects",
  skills: "Skills",
  contact: "Contact",
  honors: "Recognition",
  about: "About",
  tours: "Guided tours",
  certifications: "Credentials",
  testimonials: "Recommendations",
};

export default function PortfolioChat({
  open,
  close,
}: {
  open: boolean;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [history, set] = useState<Message[]>([]);
  const [loading, wait] = useState(false);
  const [input, type] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    if (open) el.showModal();
    else el.close();
  }, [open]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history, loading, open]);
  async function ask(value: string) {
    const question = value.trim();
    if (!question || loading) return;
    type("");
    const place =
      document.querySelector<HTMLElement>(".world")?.dataset.location ?? "home";
    const tour = document.querySelector<HTMLElement>(".world")?.dataset.journey;
    const selection = studies.find((p) => p.slug === place);
    const route = tours.find((t) => t.name === tour);
    const here =
      place === "home"
        ? "the island overview"
        : (sections[place] ?? stopTitle(place));
    let result: GuideReply | null = /where am i|current location/i.test(
      question,
    )
      ? {
          id: place === "home" ? "about" : place,
          text:
            "You’re at " +
            here +
            "." +
            (tour ? " You’re following " + tour + "." : ""),
        }
      : /tour|where (next|should)|show me around/i.test(question)
        ? {
            id: "tours",
            text: route
              ? route.name +
                " visits " +
                route.steps.map(stopTitle).join(", ") +
                ". Use the tour controls to continue or change stops."
              : "Choose a guided route through the island, or focus on AI, full-stack development or backend systems.",
          }
        : selection && /this project|this building|this case/i.test(question)
          ? {
              id: place,
              text: selection.name + ". " + selection.decision,
              projects: [place],
            }
          : answer(question);
    if (!result) {
      wait(true);
      try {
        const messages = [
          ...history.slice(-5).flatMap((h) => [
            { role: "user", content: h.question },
            { role: "assistant", content: h.text },
          ]),
          { role: "user", content: question },
        ];
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages }),
          signal: AbortSignal.timeout(20000),
        });
        if (!res.ok) throw Error();
        const { reply } = (await res.json()) as { reply: string };
        const id =
          navSections.find((n) => reply.includes("‹" + n + "›")) ?? "about";
        result = {
          id,
          text: reply
            .replaceAll("**", "")
            .replace(/‹([^›]+)›/g, (_, id) => sections[id] || id),
          projects: studies
            .filter((p) => reply.includes(p.name))
            .map((p) => p.slug),
        };
      } catch {
        result = {
          id: "tours",
          text: "I couldn’t retrieve a verified answer. Try Cisco, projects or skills, or choose a guided tour.",
        };
      } finally {
        wait(false);
      }
    }
    sendSignal(result.id === "certifications" ? "honors" : result.id);
    set((prev) => [...prev, { ...result, question }]);
  }
  function visit(id: string) {
    const target = document.getElementById(id);
    close();
    if (target instanceof HTMLDetailsElement) target.open = true;
    sendSignal(id);
  }
  return (
    <dialog
      className="portfolio-chat-panel"
      ref={dialog}
      aria-label="ASV.ai portfolio guide"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="guide">
        <div
          className="guideHeader"
          data-mood={
            loading
              ? "thinking"
              : history.at(-1)?.text.startsWith("I couldn’t")
                ? "error"
                : history.length
                  ? "answer"
                  : "hello"
          }
        >
          <ChatIcon size={37} />
          <strong>ASV.ai</strong>
          <span>Island guide</span>
          <button aria-label="Close guide" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <div
          className="guideLog"
          ref={log}
          role="log"
          aria-label="Conversation"
        >
          {!history.length && !loading && (
            <div className="welcome">
              <h2>What would you like to know about Akash?</h2>
              <p className="privacy">
                Common questions stay on this device. Other messages and recent
                chat context go to the AI provider. Please leave out private
                details.
              </p>
              {[...prompts, "Where am I?", "Show me around"].map((q) => (
                <button key={q} onClick={() => ask(q)}>
                  {q}
                  <Icon name="arrow" size={16} />
                </button>
              ))}
            </div>
          )}
          {history.map(({ question, id, text, projects, resume }, i) => (
            <div key={i} className="exchange">
              <strong>{question}</strong>
              <p>{text}</p>
              {projects?.map((slug) => {
                const p = studies.find((p) => p.slug === slug);
                return (
                  p && (
                    <a
                      className="askProject"
                      key={slug}
                      href={"#" + slug}
                      onClick={() => visit(slug)}
                    >
                      <Image
                        src={p.thumbnail}
                        alt=""
                        width={54}
                        height={40}
                        unoptimized
                      />
                      {p.name} <Icon name="arrow" size={16} />
                    </a>
                  )
                );
              })}
              {resume ? (
                <a href={personal.resumePath} download>
                  Download PDF <Icon name="down" size={16} />
                </a>
              ) : (
                <a href={"#" + id} onClick={() => visit(id)}>
                  Go to{" "}
                  {sections[id] ??
                    ridges.find((n) => n.id === id)?.hint ??
                    stopTitle(id)}
                  <Icon name="down" size={16} />
                </a>
              )}
            </div>
          ))}
          {loading && <p role="status">Checking the portfolio…</p>}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <input
            aria-label="Ask about Akash"
            placeholder="Ask about Akash…"
            value={input}
            maxLength={1000}
            onChange={(e) => type(e.target.value)}
          />
          <button
            disabled={!input.trim() || loading}
            aria-label="Send question"
          >
            <Icon name="arrow" />
          </button>
        </form>
      </div>
    </dialog>
  );
}
