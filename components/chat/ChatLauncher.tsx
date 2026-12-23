"use client";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ChatIcon } from "./ChatIcon";
const Guide = dynamic(() => import("./PortfolioChat"), { ssr: false });
const Berth = createContext<(el: HTMLDivElement | null) => void>(() => {});

/** Compact screens give the same button an in-flow seat beside the other controls. */
export function ChatSlot() {
  const attach = useContext(Berth);
  return <div ref={attach} className="asvSlot" />;
}

/** ASV.ai: the companion that answers questions. The walking guide lives in the world. */
export default function ChatLauncher({ children }: { children: ReactNode }) {
  const [slot, attach] = useState<HTMLDivElement | null>(null);
  const [compact, layout] = useState(false);
  useEffect(() => {
    const media = matchMedia(
      "(max-width:900px),(max-width:1149px) and (max-aspect-ratio:5/4)",
    );
    const update = () => layout(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [open, set] = useState(false);
  const [ready, load] = useState(false);
  const button = (
    <button
      className="portfolio-chat-fab-btn compact"
      aria-label="Ask ASV.ai about Akash’s work"
      aria-haspopup="dialog"
      aria-expanded={open}
      onPointerEnter={() => load(true)}
      onFocus={() => load(true)}
      onClick={() => {
        load(true);
        set(true);
      }}
    >
      <ChatIcon />
      <span>ASV.ai</span>
    </button>
  );
  return (
    <Berth.Provider value={attach}>
      {children}
      {compact && slot ? (
        createPortal(button, slot)
      ) : (
        <div className="asvDock">{button}</div>
      )}
      {ready &&
        createPortal(
          <Guide open={open} close={() => set(false)} />,
          document.body,
        )}
    </Berth.Provider>
  );
}
