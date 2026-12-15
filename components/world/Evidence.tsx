"use client";
import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Icon from "@/components/ui/Icon";
function subscribe(fn: () => void) {
  window.addEventListener("online", fn);
  window.addEventListener("offline", fn);
  return () => {
    window.removeEventListener("online", fn);
    window.removeEventListener("offline", fn);
  };
}
export function Demo({ url }: { url: string }) {
  const connected = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (!connected)
    return <small role="status">Offline · Live demo unavailable</small>;
  return (
    <a className="textLink" target="_blank" rel="noreferrer" href={url}>
      Open demo <Icon name="external" size={16} />
    </a>
  );
}
export default function Evidence({
  image,
  screen,
  caption,
  compact = false,
}: {
  image: string;
  screen?: string;
  caption?: string;
  compact?: boolean;
}) {
  const [failed, mark] = useState(0);
  const src = failed === 0 && screen ? screen : image;
  if (failed > 1)
    return (
      <div className="unavailable" role="status">
        Image unavailable. The engineering notes and source links are still
        here.
      </div>
    );
  const real = src === screen;
  const media = (
    <Image
      key={src}
      src={src}
      alt={real ? (caption ?? "Project preview") : ""}
      width={1200}
      height={real ? 750 : 800}
      unoptimized
      loading="eager"
      onError={() => mark(real ? 1 : 2)}
    />
  );
  if (compact) return media;
  return (
    <figure className="exhibit">
      {real ? (
        <a href={src} target="_blank" rel="noreferrer">
          {media}
        </a>
      ) : (
        media
      )}
      <figcaption>
        {real
          ? caption + " · Open full size ↗"
          : failed
            ? "Preview unavailable · Concept illustration"
            : "Concept illustration"}
      </figcaption>
    </figure>
  );
}
