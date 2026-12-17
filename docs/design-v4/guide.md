# Harbour guide

[Character board](guide-board.jpg) · [Island tracing](guide-atlas.png)

## Tour portrait

The top centre of the generated frame contains the face, shoulders, scarf and raised hand. Use the existing square portrait canvas at twice its CSS size. A square around the top 52% of the frame reads well at 36–56 CSS pixels.

```ts
const img = guideFrame("se", wave ? "wave" : "idle", f);
const side = img.height * 0.52;
c.clearRect(0, 0, el.width, el.height);
c.imageSmoothingEnabled = true;
c.drawImage(img, (img.width - side) / 2, 0, side, side, 0, 0, el.width, el.height);
```

Frame indices wrap at eight. The optional fourth argument is `night`. A reduced-motion portrait can hold frame zero. For full-body portraits fit the entire frame proportionally, including when shrinking it.

## World integration

Call `drawGuide` with the existing foot anchor. Aim for a 31-unit island figure with a screen-space lower bound chosen in the scene. Use `islandNodes` for actual arrivals and entrances. The earlier hard-coded door rings in `scene/coordinates.ts` can point to the wrong feature, especially Contact and Projects. Debug code can iterate the node ID pairs in `islandEdges` and the named polygons in `islandObstacles`. The actor layer still uses `islandOccluders` for foreground cutouts.
