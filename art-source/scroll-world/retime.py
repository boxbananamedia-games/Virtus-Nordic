"""Re-time a shot to constant camera speed.

    python retime.py <in.mp4> <out.mp4> [--size 2560x1440] [--crf 16]

Video models ease in at the start of a shot and ease out (often to a dead stop)
at the end. Joined shot to shot, that reads as stop-and-go at every seam. This
measures how far the image moves between consecutive frames (block matching),
builds the cumulative distance the camera has travelled, and keeps the frames
that sit at equal steps of that distance. Result: one steady glide, and
dead-still stretches vanish because they cover no distance.

The output frame count is chosen so the fastest part of the shot keeps every
source frame: nothing is repeated or interpolated, slow stretches are thinned.
"""
import argparse
import subprocess

import numpy as np

W, H = 640, 360
BLOCK, R = 20, 10


def gray_frames(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H},format=gray",
         "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    n = len(raw) // (W * H)
    return np.frombuffer(raw[: n * W * H], dtype=np.uint8).reshape(n, H, W).astype(np.float32)


def speed(prev, cur):
    """Typical block displacement (pixels at 640 wide) between two frames."""
    gh, gw = H // BLOCK, W // BLOCK
    best = np.full((gh, gw), np.inf, dtype=np.float32)
    mag = np.zeros((gh, gw), dtype=np.float32)
    for dy in range(-R, R + 1):
        rp = np.roll(prev, dy, axis=0)
        for dx in range(-R, R + 1):
            d = np.abs(cur - np.roll(rp, dx, axis=1))
            b = d.reshape(gh, BLOCK, gw, BLOCK).mean(axis=(1, 3))
            better = b < best
            best[better] = b[better]
            mag[better] = (dx * dx + dy * dy) ** 0.5
    m = 1  # drop border blocks polluted by wrap-around
    inner = mag[m:-m, m:-m]
    tex = prev.reshape(gh, BLOCK, gw, BLOCK).std(axis=(1, 3))[m:-m, m:-m]
    keep = tex > 6  # flat blocks (sky, plain wall) match anywhere: ignore them
    vals = inner[keep] if keep.sum() > 20 else inner.ravel()
    vals = np.sort(vals)
    return float(vals[len(vals) // 4:].mean())  # top 75%: robust to the still centre of a dolly


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("dst")
    ap.add_argument("--size", default="2560x1440")
    ap.add_argument("--crf", default="16")
    ap.add_argument("--speed", type=float, default=0,
                    help="target px/frame, shared across legs so neighbours glide at the same pace "
                         "(default: this shot's own peak). Below the peak, the fastest stretch keeps every "
                         "frame and stays a little quicker; frames are never repeated.")
    ap.add_argument("--measure", action="store_true", help="print the speed profile only, write nothing")
    ap.add_argument("--fps", type=int, default=24,
                    help="output frame rate. 24 thins frames (can zigzag 1-then-2 frame steps when a shot "
                         "is sped up); 60 holds real frames instead and never zigzags")
    ap.add_argument("--floor", type=float, default=0,
                    help="minimum px/frame counted for any frame. Use when something in the scene moves "
                         "while the camera rests (doors sliding open): those stretches then play at "
                         "speed/floor of real time instead of collapsing into a snap.")
    ap.add_argument("--ease-out", type=float, default=0,
                    help="hold mode only: seconds over which the camera glides to a stop at the end "
                         "(use when the next shot holds still, e.g. doors opening)")
    ap.add_argument("--dense", default="",
                    help="hold mode only: the same clip interpolated to --dense-factor x frames (ffmpeg "
                         "minterpolate), used only where the camera slows, e.g. during --ease-out")
    ap.add_argument("--dense-factor", type=int, default=10)
    a = ap.parse_args()
    g = gray_frames(a.src)
    sp = np.array([speed(g[i - 1], g[i]) for i in range(1, len(g))])
    k = np.ones(5) / 5  # smooth so one noisy pair does not cause a hitch
    sp_s = np.maximum(np.convolve(np.pad(sp, 2, mode="edge"), k, mode="valid"), max(1e-3, a.floor))
    dist = np.concatenate([[0.0], np.cumsum(sp_s)])
    total = dist[-1]
    peak = np.percentile(sp_s, 95)
    if a.measure:
        print(f"{a.src}: {len(g)} frames, distance {total:.0f}, peak {peak:.2f} px/frame")
        print("speed curve (every 6th frame):", " ".join(f"{v:.1f}" for v in sp_s[::6]))
        return
    w, h = a.size.split("x")
    if a.fps != 24:
        # Hold mode: every output tick shows the real frame nearest to where a steady camera
        # would be. Frames are held (shown for more or fewer ticks) instead of skipped, so the
        # image never takes a 1-frame-then-2-frame zigzag step. --speed stays in px per 1/24 s.
        step = (a.speed or peak) * 24 / a.fps  # px per output tick at cruising pace
        n_e = int(round(a.ease_out * a.fps))
        # cruising ticks + an ease-out whose cosine velocity ramp covers half its length in distance
        n_lin = max(1, int(round(total / step - n_e / 2)))
        v = np.concatenate([np.ones(n_lin), 0.5 * (1 + np.cos(np.pi * np.arange(1, n_e + 1) / (n_e + 1)))])
        d_out = np.concatenate([[0.0], np.cumsum(v)])
        d_out *= total / d_out[-1]
        n_out = len(d_out)
        pos = np.interp(d_out, dist, np.arange(len(dist)))
        frames_src, n_frames = a.src, len(dist)
        if a.dense:
            # --dense: the same clip interpolated to dense_factor x the frame count (frame k of the
            # source = frame k*factor). Cruising stretches still snap to real frames; only where the
            # camera slows below ~0.3 source frames per tick (an ease-out) are in-between frames used,
            # so a glide to a stop is smooth instead of stepping through ever-longer holds.
            f = a.dense_factor
            vel = np.gradient(pos)
            di = np.where(vel >= 0.3, np.rint(pos) * f, np.rint(pos * f)).astype(int)
            di = np.maximum.accumulate(di)  # never step backwards where the two rules meet
            frames_src, n_frames = a.dense, (len(dist) - 1) * f + 1
            counts = np.bincount(di.clip(0, n_frames - 1), minlength=n_frames)
        else:
            counts = np.bincount(np.rint(pos).astype(int), minlength=len(dist))
        print(f"{a.src}: {len(g)} frames -> {n_out} frames at {a.fps} fps "
              f"({(counts > 0).sum()} distinct, longest hold {counts.max()})")
        dec = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-i", frames_src, "-vf", f"scale={w}:{h}:flags=lanczos",
             "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        enc = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", a.size,
             "-r", str(a.fps), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", a.crf,
             "-pix_fmt", "yuv420p", a.dst], stdin=subprocess.PIPE)
        size = int(w) * int(h) * 3
        for c in counts:
            f = dec.stdout.read(size)
            if len(f) < size:
                break
            for _ in range(c):
                enc.stdin.write(f)
        dec.stdout.close(); dec.wait()
        enc.stdin.close(); enc.wait()
        return
    n_out = max(2, int(round(total / (a.speed or peak))) + 1)
    targets = np.linspace(0, total, n_out)
    idx = np.unique(np.searchsorted(dist, targets).clip(0, len(dist) - 1))
    print(f"{a.src}: {len(g)} frames -> {len(idx)} frames "
          f"(speed min {sp_s.min():.2f} / median {np.median(sp_s):.2f} / peak {peak:.2f} px per frame)")
    print("speed curve (every 6th frame):", " ".join(f"{v:.1f}" for v in sp_s[::6]))
    expr = "+".join(f"eq(n\\,{i})" for i in idx)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", a.src, "-vf",
         f"select='{expr}',setpts=N/24/TB,scale={w}:{h}:flags=lanczos", "-r", "24",
         "-an", "-c:v", "libx264", "-preset", "slow", "-crf", a.crf, "-pix_fmt", "yuv420p", a.dst],
        check=True)


if __name__ == "__main__":
    main()
