"use client";

import Image from "next/image";
import { Expand, X, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";

type Capture = {
  alt: string;
  kind?: string;
  width?: number;
  height?: number;
};

const captures: Record<string, Capture> = {
  kickoff: {
    alt: "Tournament home with links to live matches, bracket predictions and fan rooms.",
  },
  tidewell: {
    alt: "TideWell’s welcome screen with check-in information and an option to try the demo.",
  },
  omnipitch: {
    alt: "Fan and analyst views alongside a simulated sequence ending in a shot on target.",
  },
  terp: {
    alt: "Planner setup with fields for a degree program, start date and transcript.",
  },
  snaptask: {
    alt: "Screenshot upload area with examples of reminders for a flight, a message and a bill.",
  },
  "movie-mania": {
    alt: "Cinema home page with movie search and account sign-in.",
    width: 1263,
    height: 555,
  },
  poetry: {
    kind: "Project chart",
    alt: "Box plots of resolution times by label. Feature requests show a higher median than bug reports or documentation issues.",
    width: 1440,
    height: 834,
  },
  "delightful-drips": {
    kind: "Prototype photo",
    alt: "A potted plant with labeled soil moisture probes and ESP8266 boards around the rim.",
    width: 1165,
    height: 671,
  },
};

export function ProjectCapture({
  slug,
  src,
  caption,
  eager = false,
}: {
  slug: string;
  src: string;
  caption: string;
  eager?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const [open, setOpen] = useState(false);
  const {
    kind = "Product screen",
    alt,
    width = 1440,
    height = 900,
  } = captures[slug] ?? { alt: caption };
  const label = kind + " · " + caption;
  const image = { src, width, height, unoptimized: true };
  return (
    <figure className="project-capture">
      <button
        type="button"
        className="project-expand"
        aria-label={"Expand " + label}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <Image {...image} alt={alt} loading={eager ? "eager" : "lazy"} />
        <span>
          <Expand size={17} aria-hidden="true" />
          {label}
        </span>
      </button>
      <dialog
        ref={dialog}
        className="project-viewer"
        aria-label={caption}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onClose={() => {
          setOpen(false);
          setZoom(false);
        }}
      >
        <div className="project-viewer-tools">
          <strong>{caption}</strong>
          <button
            type="button"
            aria-label={zoom ? "Fit image to window" : "Zoom in"}
            title={zoom ? "Fit image to window" : "Zoom in"}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut size={21} /> : <ZoomIn size={21} />}
          </button>
          <button
            type="button"
            aria-label="Close image"
            onClick={() => dialog.current?.close()}
          >
            <X size={22} />
          </button>
        </div>
        {open && (
          <div
            className="project-viewer-image"
            data-zoom={zoom}
            role="region"
            aria-label={caption}
            tabIndex={zoom ? 0 : -1}
          >
            <Image {...image} alt={alt} loading="eager" />
          </div>
        )}
      </dialog>
    </figure>
  );
}
