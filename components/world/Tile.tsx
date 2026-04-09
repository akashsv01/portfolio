import { building } from "@/lib/world";
export function Tile({ slug }: { slug: string }) {
  const n = building(slug).tile;
  return (
    <span
      className="tile"
      aria-hidden
      style={{
        backgroundPosition:
          ((n % 4) * 100) / 3 + "% " + Math.floor(n / 4) * 50 + "%",
      }}
    />
  );
}
