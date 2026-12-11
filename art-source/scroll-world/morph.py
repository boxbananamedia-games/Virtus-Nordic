"""Morph detector: finds content that camera motion cannot explain.

    python morph.py <video> <out-dir>

Every frame is compared with the frame GAP steps earlier. For each small block,
the best-matching block within +-R pixels in the earlier frame is found (block
matching = the camera's motion). What is left after the best match is change
that motion does not explain: something appearing, vanishing or turning into
something else — a wall becoming a window, a door off its frame, a person
doubling. Smooth camera moves leave almost nothing; morphs light up.

Writes:
  morph.txt        per-frame score + the top events with their location
  morph_curve.png  score over time
  morph_N.jpg      the top events: earlier frame | later frame | heat map
"""
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

W, H = 320, 180
BLOCK = 10
R = 12
GAP = 6  # 0.25 s at 24 fps — long enough for a slow morph to add up


def read_frames(path, w, h, gray=True):
    fmt = "gray" if gray else "rgb24"
    ch = 1 if gray else 3
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h},format={fmt}",
         "-f", "rawvideo", "-"],
        capture_output=True, check=True).stdout
    n = len(raw) // (w * h * ch)
    a = np.frombuffer(raw[: n * w * h * ch], dtype=np.uint8)
    return a.reshape((n, h, w) if gray else (n, h, w, 3))


def residual_map(prev, cur):
    best = np.full((H // BLOCK, W // BLOCK), np.inf, dtype=np.float32)
    for dy in range(-R, R + 1):
        rp = np.roll(prev, dy, axis=0)
        for dx in range(-R, R + 1):
            d = np.abs(cur - np.roll(rp, dx, axis=1))
            b = d.reshape(H // BLOCK, BLOCK, W // BLOCK, BLOCK).mean(axis=(1, 3))
            np.minimum(best, b, out=best)
    return best


def main():
    video, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    g = read_frames(video, W, H).astype(np.float32)
    rgb = read_frames(video, W * 2, H * 2, gray=False)
    m = (R + BLOCK - 1) // BLOCK  # border blocks polluted by the roll wrap-around
    scores, maps = [], {}
    for t in range(GAP, len(g)):
        rm = residual_map(g[t - GAP], g[t])
        inner = rm[m:-m, m:-m]
        scores.append((t, float(np.percentile(inner, 97)), float(inner.max())))
        maps[t] = rm
    s = np.array([x[1] for x in scores])
    med = float(np.median(s))
    mad = float(np.median(np.abs(s - med))) or 1e-6
    # Event = local peak, scored in robust z units above the shot's own baseline.
    events = []
    for i, (t, sc, mx) in enumerate(scores):
        lo, hi = max(0, i - 6), min(len(scores), i + 7)
        if sc == max(x[1] for x in scores[lo:hi]):
            events.append(((sc - med) / mad, t, sc, mx))
    events.sort(reverse=True)
    with open(os.path.join(out, "morph.txt"), "w") as f:
        f.write(f"{os.path.basename(video)}  frames={len(g)}  baseline={med:.2f}  spread={mad:.2f}\n")
        f.write("z>6 = look closely; z>10 = almost certainly a morph/pop\n")
        f.write("   z   frame  time   score  peak-block\n")
        for z, t, sc, mx in events[:6]:
            rm = maps[t]
            by, bx = np.unravel_index(np.argmax(rm[m:-m, m:-m]), rm[m:-m, m:-m].shape)
            f.write(f"{z:5.1f}  {t:5d}  {t/24:5.2f}s  {sc:5.1f}  x={(bx+m)*BLOCK/W:.2f} y={(by+m)*BLOCK/H:.2f}\n")
    # Curve.
    cw, ch = 900, 200
    img = Image.new("RGB", (cw, ch), "white")
    d = ImageDraw.Draw(img)
    top = max(s.max(), med + 10 * mad)
    pts = [(int(i / max(1, len(s) - 1) * (cw - 1)), int(ch - 1 - v / top * (ch - 20))) for i, v in enumerate(s)]
    d.line(pts, fill=(200, 40, 40), width=2)
    for z in (6, 10):
        y = int(ch - 1 - (med + z * mad) / top * (ch - 20))
        d.line([(0, y), (cw, y)], fill=(150, 150, 150))
    img.save(os.path.join(out, "morph_curve.png"))
    # Event panels.
    for k, (z, t, sc, mx) in enumerate(events[:3], 1):
        a = Image.fromarray(rgb[t - GAP]); b = Image.fromarray(rgb[t])
        heat = maps[t].copy(); heat[:m, :] = heat[-m:, :] = 0; heat[:, :m] = heat[:, -m:] = 0
        heat = np.clip(heat / max(1e-6, heat.max()) * 255, 0, 255).astype(np.uint8)
        hm = Image.fromarray(heat).resize((W * 2, H * 2), Image.NEAREST)
        red = Image.new("RGB", hm.size, (255, 0, 0))
        over = Image.composite(red, b, hm.point(lambda v: int(v * 0.6)))
        panel = Image.new("RGB", (W * 6, H * 2))
        panel.paste(a, (0, 0)); panel.paste(b, (W * 2, 0)); panel.paste(over, (W * 4, 0))
        panel.save(os.path.join(out, f"morph_{k}.jpg"), quality=85)
    print(open(os.path.join(out, "morph.txt")).read())


if __name__ == "__main__":
    main()
