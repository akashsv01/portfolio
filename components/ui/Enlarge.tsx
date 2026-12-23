"use client";

import Image from "next/image";
import { Expand, X, ZoomIn, ZoomOut } from "lucide-react";
import { useRef, useState } from "react";
import "@/app/project-edition.css";

/** An image that opens in a dialog. Used for product screens and certificates. */
export function Enlarge({
  src,
  alt,
  width,
  height,
  title,
  label = title,
  eager = false,
  className = "project-capture",
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Names the dialog. */
  title: string;
  /** Shown under the image. */
  label?: string;
  eager?: boolean;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const [open, setOpen] = useState(false);
  const image = { src, width, height, unoptimized: true };
  return (
    <figure className={className}>
      <button
        type="button"
        className="project-expand"
        aria-label={label.startsWith("View") ? label + ", " + title : "Expand " + label}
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
        aria-label={title}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        onClose={() => {
          setOpen(false);
          setZoom(false);
        }}
      >
        <div className="project-viewer-tools">
          <strong>{title}</strong>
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
            aria-label={title}
            tabIndex={zoom ? 0 : -1}
          >
            <Image {...image} alt={alt} loading="eager" />
          </div>
        )}
      </dialog>
    </figure>
  );
}
