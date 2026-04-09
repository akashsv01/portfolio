const paths = {
  arrow: "M5 12h14m-6-6 6 6-6 6",
  external: "M5 19 19 5M6 5h13v13",
  down: "M12 3v18m-7-7 7 7 7-7",
  plus: "M4 12h16M12 4v16",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
  moon: "M21 13A9 9 0 0 1 11 3a9.2 9.2 0 1 0 10 10Z",
  menu: "M3 8h18M3 16h18",
  close: "M5 5l14 14M19 5 5 19",
  mail: "M2 5h20v14H2zM2 6l10 7 10-7",
  github:
    "M8 21c-4 1-4-2-6-2.5M16 22v-3.5c0-1-.2-1.6-.8-2.2 3.2-.4 6.3-1.5 6.3-7A5.4 5.4 0 0 0 20 5.6 5 5 0 0 0 20 2S18.7 1.6 16 3.5a14 14 0 0 0-8 0C5.3 1.6 4 2 4 2a5 5 0 0 0 0 3.6 5.4 5.4 0 0 0-1.5 3.7c0 5.5 3.1 6.6 6.3 7-.6.6-.8 1.2-.8 2.2V22",
  linkedin:
    "M3 9h4v12H3zM7 4.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM11 9h4v1.8c1-3 7-3.2 7 2.7V21h-4v-6.5c0-3-3-3-3 0V21h-4z",
  pause: "M8 5v14M16 5v14",
  play: "M7 4v16l12-8z",
  chevron: "M6 9l6 6 6-6",
};
export default function Icon({
  name,
  size = 18,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d={paths[name]} />
    </svg>
  );
}
