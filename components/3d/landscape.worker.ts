import { renderer, type Command } from "./renderer";
let scene: ReturnType<typeof renderer>;
self.onmessage = ({
  data,
}: MessageEvent<Command | { canvas: OffscreenCanvas }>) => {
  if ("canvas" in data)
    scene = renderer(data.canvas, (points) => self.postMessage(points));
  else scene.update(data);
};
