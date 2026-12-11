"""Join legs into one preview video, with the site's exact seam.

    python join_preview.py <out.mp4> [--seam 0.06] [--size 2560x1440] leg0.mp4 leg1.mp4 ...

Mirrors ScrollCraft's paint(): at a seam the outgoing leg holds its LAST frame
at full opacity, and the incoming leg fades in over it with smoothstep across
the first `seam` share of its own frames. Legs play back to back at --fps (24 default; 60 for retime.py --fps 60 legs),
which is what a steady scroll looks like once each leg's speed is evened out
(see retime.py). Streams frame by frame, so memory stays small at 1440p.
"""
import argparse
import subprocess

import numpy as np


def frames(path, w, h):
    p = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=lanczos",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    size = w * h * 3
    while True:
        buf = p.stdout.read(size)
        if len(buf) < size:
            break
        yield np.frombuffer(buf, dtype=np.uint8).reshape(h, w, 3)
    p.wait()


def count(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
         "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True).stdout
    return int(out.strip())


def smoothstep(x):
    t = min(1.0, max(0.0, x))
    return t * t * (3 - 2 * t)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dst")
    ap.add_argument("legs", nargs="+")
    ap.add_argument("--seam", default="0.06",
                    help="share of the incoming leg; one value for all seams or a comma list, one per seam")
    ap.add_argument("--size", default="2560x1440")
    ap.add_argument("--crf", default="17")
    ap.add_argument("--fps", default="24", help="frame rate of the legs (all legs must share it)")
    ap.add_argument("--moving", action="store_true",
                    help="moving crossfade: the outgoing leg keeps playing its last frames under the "
                         "incoming one instead of freezing on its final frame (as the site does today)")
    a = ap.parse_args()
    w, h = map(int, a.size.split("x"))
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}",
         "-r", a.fps, "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", a.crf,
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.dst], stdin=subprocess.PIPE)
    counts = [count(p) for p in a.legs]
    # Each seam token is a share, optionally suffixed m (moving) or f (frozen):
    # moving suits a cut between two spaces (a doorway); frozen suits two shots
    # pinned to the same frame, where overlapping their motion would ghost.
    tokens = a.seam.split(",")
    tokens = (tokens * len(a.legs))[: len(a.legs) - 1] if len(tokens) == 1 else tokens
    if len(tokens) != len(a.legs) - 1:
        raise SystemExit(f"--seam needs 1 or {len(a.legs) - 1} values, got {len(tokens)}")
    moving = [False] + [t.endswith("m") or (a.moving and not t.endswith("f")) for t in tokens]
    shares = [float(t.rstrip("mf")) for t in tokens]
    seams = [0] + [int(round(s * n)) for s, n in zip(shares, counts[1:])]
    under = []  # outgoing frames to show beneath the incoming leg's fade-in
    for li, leg in enumerate(a.legs):
        k = seams[li]
        hold_back = seams[li + 1] if (li + 1 < len(a.legs) and moving[li + 1]) else 0
        buf, last = [], None
        for fi, f in enumerate(frames(leg, w, h)):
            if fi < k and under:
                op = smoothstep((fi + 1) / (k + 1))
                u = under[min(fi, len(under) - 1)]
                f = (u.astype(np.float32) * (1 - op) + f.astype(np.float32) * op + 0.5).astype(np.uint8)
            last = f
            buf.append(f)
            if len(buf) > hold_back:
                enc.stdin.write(buf.pop(0).tobytes())
        # Moving: the held-back tail plays beneath the next leg's fade-in.
        # Frozen (site today): only the final frame sits beneath it.
        under = buf if hold_back else ([last] if last is not None else [])
        print(f"leg {li}: {leg} ({counts[li]} frames, seam {k} frames)")
    enc.stdin.close()
    enc.wait()


if __name__ == "__main__":
    main()
