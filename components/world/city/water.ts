import { shore, CITY_W, CITY_H } from "@/lib/projectCity";
import { drawBoat } from "./render";
type Ctx = CanvasRenderingContext2D;
const { sin, cos } = Math;
function trace(c: Path2D, points: number[][], rise = 0) {
  c.moveTo(points[0][0], points[0][1] + rise);
  for (const [x, y] of points) c.lineTo(x, y + rise);
  c.closePath();
}
export function openWater() {
  const mask = new Path2D();
  mask.rect(-1500, -1500, CITY_W + 3000, CITY_H + 3000);
  // Clip separately so overlapping contours cannot punch holes through land.
  trace(mask, shore);
  const cliffs=new Path2D();
  cliffs.rect(-1500,-1500,CITY_W+3000,CITY_H+3000);
  trace(cliffs,shore,49);
  const docks=new Path2D();
  docks.rect(-1500,-1500,CITY_W+3000,CITY_H+3000);
  trace(docks,[[1160,1070],[1310,1050],[1460,1150],[1460,1185],[1325,1240],[1150,1180]]);
  trace(docks,[[1890,960],[1990,916],[2155,1014],[2155,1080],[2065,1110],[1880,1010]]);
  return {mask,cliffs,docks};
}
export function tide(
  c: Ctx,
  t: number,
  night: boolean,
  lite: boolean,
  {mask,cliffs,docks}: ReturnType<typeof openWater>,
) {
  c.save();
  c.clip(mask, "evenodd");
  c.clip(cliffs,"evenodd");
  c.clip(docks,"evenodd");
  const noDock = (x: number, y: number) =>
    !((x > 1100 && x < 1590 && y < 1290) || (x > 1850 && x < 2270 && y < 1190));
  c.lineCap = "round";
  // One path per depth band. Stagger the crests along a common current
  // without hundreds of separate strokes or a tile boundary at the pier.
  for(let band=0;band<(lite?2:4);band++){
    c.beginPath();
    c.strokeStyle = night ? "#8ed4ff" : "#dcfdff";
    c.lineWidth=1+.45*band;
    c.globalAlpha=(night?.085:.14)+.026*band;
    for(let i=band;i<(lite?740:1060);i+=4){
      const phase = i*7.13 + t*.76;
      const x=((i*953+t*(7+band*2))%2900)-245;
      const y=((i*481)%1930)-220 + 5.5*sin(x*.014+t*.72)+ 2.8*cos(phase);
      const len=(12+band*8)*(1+.6*cos(phase));
      c.moveTo(x,y);
      c.bezierCurveTo(x+len*.34,y-1.8,x+len*.68,y+1.1,x+len,y-1.3+sin(phase));
    }
    c.stroke();
  }
  for (let k = 0; k < shore.length; k++) {
    const [x, y] = shore[k],
      [u, v] = shore[(k + 1) % shore.length];
    if (y < 520 || !noDock(x, y)) continue;
    for (let j = 0; j < 11; j++) {
      const f = j / 11,
        phase = k * 7.1 + j * 0.32 + t * 1.3,
        dx = x + (u - x) * f,
        dy = y + (v - y) * f;
      c.globalAlpha = 0.26 + 0.24 * sin(phase);
      c.fillStyle = night ? "#88dcfc" : "#ffffff";
      c.fillRect(
        dx + cos(phase) * 7,
        dy + 53 + sin(phase) * 4,
        6 + 3 * sin(phase * 2),
        2,
      );
      if (night) {
        c.fillStyle = k % 2 ? "#ffd479" : "#87c7ff";
        c.fillRect(dx + 5 * cos(t + j), dy + 72 + sin(t + j) * 26, 9, 1.9);
      }
    }
  }
  c.globalAlpha=1;
  // Moored launch, small passenger ferry in the north channel and a returning skiff.
  drawBoat(c, 1460 + sin(t * 0.61) * 2, 1222, 0.45, 1.8, "#c24524", night, t, false);
  drawBoat(
    c,
    ((t * 26 + 1000) % 2910) - 230,
    60 + sin(t * 0.2) * 7,
    0.01,
    1.66,
    "#c48b27",
    night,
    t,
  );
  drawBoat(
    c,
    2650 - ((t * 32 + 980) % 2950),
    1386 + 65 * sin(((t * 32 + 980) / 2950) * 3.14),
    Math.PI,
    2.15,
    "#197c9c",
    night,
    t,
  );
  c.restore();
}
