"use client";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useState } from "react";
import { ChatIcon } from "./ChatIcon";
const Guide = dynamic(() => import("./PortfolioChat"), { ssr: false });
/** ASV.ai: the companion that answers questions. The walking guide lives in the world. */
export default function ChatLauncher() {
  const [open, set] = useState(false);
  const [ready, load] = useState(false);
  return (
    <div className="portfolio-chat-root">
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
        <span>Ask ASV.ai</span>
      </button>
      {ready &&
        createPortal(
          <Guide open={open} close={() => set(false)} />,
          document.body,
        )}
    </div>
  );
}
