import { intersections, roads, buildCity } from "@/lib/projectCity";
import { guide } from "../engine/walker";
import { islandNodes, islandObstacles, islandEdges } from "@/lib/islandNav";
export function debugPaths(c: CanvasRenderingContext2D, city: boolean) {
  if (
    process.env.NODE_ENV !== "development" ||
    !new URLSearchParams(window.location.search).has("paths")
  )
    return;
  c.save();
  const scale = city ? 2 : 1;
  function draw(points: number[][], color: string, w: number, solid = false) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.strokeStyle = color;
    c.lineWidth = w * scale;
    c.stroke();
    if (solid) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  if (city) {
    for (const { x, y, span: w } of buildCity().buildings)
      draw(
        [
          [x - w * 0.5, y - w * 0.25],
          [x, y - w * 0.5],
          [x + w * 0.5, y - w * 0.25],
          [x, y],
        ],
        "#ff1f4666",
        1,
        true,
      );
    for (const road of roads) {
      const pts = road.map((i) => intersections[i]);
      draw(pts, "#12ecbd55", 12);
      draw(pts, "#0040f9", 1.2);
    }
  } else {
    for (const o of islandObstacles) draw(o.poly, "#ff234855", 1, true);
    for (const [a, b] of islandEdges) {
      const p = [islandNodes[a], islandNodes[b]];
      draw(p, "#00f9cd44", 8);
      draw(p, "#214cef", 1);
    }
  }
  const labels = city
    ? buildCity().buildings.map((b) => [b.slug, b.door] as const)
    : Object.entries(islandNodes);
  for (const [id, [x, y]] of labels) {
    c.fillStyle = "#001522";
    c.fillRect(x - 2, y - 2, 6, 6);
    c.font = scale * 11 + "px sans-serif";
    c.fillStyle = "white";
    c.fillText(id, x, y - 6);
  }
  draw(
    guide.route.map((p) => [p.x, p.y]),
    "#ffcd35",
    3,
  );
  c.fillStyle = "#ff4242";
  c.beginPath();
  c.arc(guide.x, guide.y, 4 * scale, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
