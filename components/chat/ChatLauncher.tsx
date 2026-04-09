"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { ChatIcon } from "./ChatIcon";
const Guide = dynamic(() => import("./PortfolioChat"), { ssr: false });
export default function ChatLauncher() {
  const [open, set] = useState(false);
  const [ready, load] = useState(false);
  return (
    <div className="portfolio-chat-root">
      <button
        className="portfolio-chat-fab-btn"
        aria-label="Welcome to my world! Ask me about Akash’s work."
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          load(true);
          set(true);
        }}
      >
        <ChatIcon />
        <span>
          <b>Welcome to my world!</b>Ask me about Akash’s work.
        </span>
      </button>
      <div className="quickGuide">
        <a href="#tours">Take the tour</a>
        <button onClick={() => window.dispatchEvent(new Event("asv:explore"))}>
          Explore freely
        </button>
      </div>
      {ready && <Guide open={open} close={() => set(false)} />}
    </div>
  );
}
