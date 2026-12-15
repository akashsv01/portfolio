"""Cut the 12 project buildings out of public/world/blocks*.webp.

Writes public/world/city/{day,night}.webp atlases (RGBA) and
lib/city/sprites.json with per-building frame, anchor (front plate vertex),
plate width and a simplified silhouette polygon for hit testing.
Run: python scripts/extract-buildings.py
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = ["kickoff", "tidewell", "omnipitch", "snaptask", "terp", "movie-mania",
         "biteright", "healthcare", "phishing", "traffic-signs", "delightful-drips", "poetry"]

def matte(path, hard, soft):
    rgb = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    h, w, _ = rgb.shape
    border = np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3),
                             rgb[:, :4].reshape(-1, 3), rgb[:, -4:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(-1))
    near = dist < hard
    lab, _ = ndimage.label(near)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bgmask = np.isin(lab, edge[edge > 0])
    alpha = np.where(bgmask, np.clip((dist - soft) / (hard - soft), 0, 1), 1.0)
    # remove isolated specks
    solid = alpha > 0.5
    solid = ndimage.binary_opening(solid, iterations=1)
    a = np.where(solid, np.maximum(alpha, 0), alpha * ndimage.binary_dilation(solid, iterations=2))
    # decontaminate background colour from soft pixels
    safe = np.maximum(a, 1e-3)[..., None]
    col = np.clip((rgb - (1 - a[..., None]) * bg) / safe, 0, 255)
    col = np.where(a[..., None] > 0.98, rgb, col)
    return col, a

def components(a):
    lab, n = ndimage.label(ndimage.binary_dilation(a > 0.35, iterations=6))
    boxes = ndimage.find_objects(lab)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = sorted(range(n), key=lambda i: -sizes[i])[:12]
    out = []
    for i in keep:
        sl = boxes[i]
        out.append((sl, lab[sl] == i + 1))
    out.sort(key=lambda o: (round((o[0][0].start + o[0][0].stop) / 2 / 330), (o[0][1].start + o[0][1].stop) / 2))
    return out

def hull(points):
    pts = sorted(set(map(tuple, points)))
    if len(pts) < 3: return pts
    def cross(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def silhouette(mask, step=12):
    """Row-sampled outline: left edges down, right edges up (concave-friendly)."""
    ys = np.where(mask.any(1))[0]
    left, right = [], []
    for y in list(range(ys[0], ys[-1], step)) + [ys[-1]]:
        xs = np.where(mask[y])[0]
        if len(xs): left.append((int(xs[0]), int(y))); right.append((int(xs[-1]), int(y)))
    return left + right[::-1]

def plate(mask):
    """Front vertex = lowest opaque pixel; plate width from rows near the bottom."""
    h, w = mask.shape
    ys = np.where(mask.any(1))[0]
    by = ys[-1]
    xs = np.where(mask[by])[0]
    bx = (xs[0] + xs[-1]) / 2
    # left/right edges along the lower diamond edges: x = bx -/+ 2*(by-y)
    widths = []
    for d in range(20, 120, 4):
        row = np.where(mask[by - d])[0]
        if len(row): widths.append((row[-1] - row[0]) / d)
    slope = float(np.median(widths)) / 2 if widths else 2
    # corners: widest opaque row in the lower 45% of the sprite
    lo = int(by - 0.45 * (by - ys[0]))
    spans = [(np.where(mask[y])[0], y) for y in range(lo, by)]
    spans = [(r[-1] - r[0], y, r[0], r[-1]) for r, y in spans if len(r)]
    width, cy, l, r = max(spans)
    return dict(bx=float(bx), by=int(by), slope=slope, width=float(width), corner_y=int(cy), l=int(l), r=int(r))

def outline(alpha, px=3):
    solid = alpha > 0.5
    ring = ndimage.binary_dilation(solid, iterations=px) & ~ndimage.binary_erosion(solid, iterations=1)
    return ring

meta = {}
for theme, hard, soft in [("day", 34, 12), ("night", 40, 14)]:
    src = os.path.join(ROOT, "public/world", "blocks.webp" if theme == "day" else "blocks-night.webp")
    col, a = matte(src, hard, soft)
    comps = components(a)
    assert len(comps) == 12, len(comps)
    pad = 6
    frames, tiles = {}, []
    for slug, (sl, own) in zip(ORDER, comps):
        y0, y1 = max(sl[0].start - pad, 0), min(sl[0].stop + pad, a.shape[0])
        x0, x1 = max(sl[1].start - pad, 0), min(sl[1].stop + pad, a.shape[1])
        sub_a = a[y0:y1, x0:x1].copy()
        own_full = np.zeros_like(sub_a, dtype=bool)
        own_full[sl[0].start - y0: sl[0].stop - y0, sl[1].start - x0: sl[1].stop - x0] = own
        sub_a *= own_full
        rgba = np.dstack([col[y0:y1, x0:x1], sub_a * 255]).astype(np.uint8)
        ring = outline(sub_a)
        tiles.append((slug, rgba, ring, sub_a))
    # pack: row of sprites then row of outlines
    W = sum(t[1].shape[1] for t in tiles) + 2 * len(tiles)
    H = max(t[1].shape[0] for t in tiles)
    atlas = np.zeros((H * 2 + 2, W, 4), np.uint8)
    x = 0
    for slug, rgba, ring, sub_a in tiles:
        h, w = rgba.shape[:2]
        atlas[:h, x:x + w] = rgba
        o = np.zeros((h, w, 4), np.uint8); o[ring] = (255, 255, 255, 255)
        atlas[H + 2:H + 2 + h, x:x + w] = o
        mask = sub_a > 0.5
        p = plate(mask)
        frames[slug] = dict(x=x, y=0, w=w, h=h, oy=H + 2, ax=round(p["bx"], 1), ay=p["by"],
                            plate=round(p["width"], 1), cy=p["corner_y"],
                            poly=silhouette(ndimage.binary_closing(mask, iterations=4)))
        x += w + 2
    out = os.path.join(ROOT, "public/world/city")
    os.makedirs(out, exist_ok=True)
    Image.fromarray(atlas, "RGBA").save(os.path.join(out, theme + ".webp"), "WEBP", quality=88, method=6, exact=True)
    meta[theme] = dict(w=W, h=H * 2 + 2, frames=frames)
    for s, f in frames.items(): print(theme, s, f["w"], f["h"], "plate", f["plate"], "anchor", f["ax"], f["ay"], "corner", f["cy"])

os.makedirs(os.path.join(ROOT, "lib/city"), exist_ok=True)
with open(os.path.join(ROOT, "lib/city/sprites.json"), "w") as fh:
    json.dump(meta, fh, separators=(",", ":"))
