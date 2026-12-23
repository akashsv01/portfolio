import { building } from "@/lib/world";
export function Tile({ slug }: { slug: string }) {
  if(slug==="terrapin-events") return <span className="tile" aria-hidden style={{background:"url(/world/city/pavilion-day.webp) center/contain no-repeat"}}/>;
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
