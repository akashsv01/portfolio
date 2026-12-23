"use client";
import { preload } from "react-dom";

// The same breakpoints as the island styles, written so that exactly one
// artwork matches. Declaring them in the HTML lets the browser fetch the
// painting at once instead of waiting for stylesheets and scripts.
const compact = ["(max-width: 900px)", "(max-width: 1149px) and (max-aspect-ratio: 5/4)"];
const wide = ["(min-width: 1150px)", "(min-width: 901px) and (min-aspect-ratio: 1251/1000)"];

export function PreloadIsland() {
  for (const [scheme, tone] of [["light", "day"], ["dark", "night"]])
    for (const [size, screens] of [["-small", compact], ["", wide]] as const)
      preload(`/world/${tone}${size}.webp`, {
        as: "image",
        fetchPriority: "high",
        media: screens
          .map((screen) => `(prefers-color-scheme: ${scheme}) and ${screen}`)
          .join(", "),
      });
  return null;
}
