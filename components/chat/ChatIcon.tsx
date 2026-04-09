export function ChatIcon({ size = 48 }: { size?: number }) {
  return (
    <svg
      className="orb"
      width={size}
      height={size}
      viewBox="0 0 32 36"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path fill="#1d528c" d="M15 3h2v5h-2zM2 11h28v9H2zM11 20h10v12H11z" />
      <path fill="#6ffbff" d="M14 1h4v4h-4zM13 33h6v2h-6z" />
      <path
        fill="#74aaff"
        d="M9 6h14v2h3v3h2v9h-3v2H7v-2H4v-9h2V8h3zM9 24h14v6H9zM5 25h3v5H5zM24 25h3v5h-3z"
      />
      <path
        fill="#f3fdff"
        d="M10 5h12v2h3v3h2v8h-2v2H7v-2H5v-8h2V7h3zM10 23h12v5H10zM4 24h4v4H4zM24 24h4v4h-4z"
      />
      <path fill="#061d46" d="M9 9h14v2h2v6h-2v2H9v-2H7v-6h2z" />
      <path className="eyes" fill="#57f3ff" d="M11 12h3v4h-3zM18 12h3v4h-3z" />
      <path fill="#2053d4" d="M14 24h4v2h-4zM2 12h2v6H2zM28 12h2v6h-2z" />
    </svg>
  );
}
