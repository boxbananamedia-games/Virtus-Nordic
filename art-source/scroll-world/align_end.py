"""Ease the end of a shot onto the exact framing of the next one.

    python align_end.py <clip.mp4> <next.mp4|target.png> <out.mp4> [--frames 18] [--size 2560x1440]

Kling lands near its end image, not on it: often a few percent wider or a few
pixels off. Crossfaded straight into the next shot, that offset shows as a
brief double image. This finds the zoom + shift that maps the clip's last frame
onto the next shot's first frame (brute-force search, coarse then fine), then
applies it progressively over the last N frames with smoothstep, so the camera
appears to make a tiny, smooth correction and lands exactly on the next shot.
No pixels are invented: each frame is a sub-pixel crop of itself, rescaled.
Only zooming in is possible (scale >= 1); a narrower end frame is left alone.
"""
import argparse
import subprocess

import numpy as np
from PIL import Image, ImageFilter


def grab(path, w, h, last=False):
    cmd = ["ffmpeg", "-v", "error"] + (["-sseof", "-0.3"] if last else [])
    cmd += ["-i", path, "-vf", f"scale={w}:{h}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    if not last:
        cmd[cmd.index("-f"):cmd.index("-f")] = ["-frames:v", "1"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = len(raw) // (w * h * 3)
    return Image.frombytes("RGB", (w, h), raw[(n - 1) * w * h * 3: n * w * h * 3])


def box(W, H, s, ox, oy):
    hw, hh = W / (2 * s), H / (2 * s)
    return (W / 2 - hw + ox, H / 2 - hh + oy, W / 2 + hw + ox, H / 2 + hh + oy)


def prep(img):
    return np.asarray(img.convert("L").filter(ImageFilter.GaussianBlur(1)), dtype=np.float32)


def inside(b, W, H):
    return b[0] >= 0 and b[1] >= 0 and b[2] <= W and b[3] <= H


def err(src, tgt, s, ox, oy):
    W, H = src.size
    b = box(W, H, s, ox, oy)
    if not inside(b, W, H):
        return np.inf  # would need pixels from outside the frame
    r = prep(src.resize((W, H), Image.BILINEAR, box=b))
    m = 0.06  # ignore the borders, where a crop can run off the source
    y0, y1, x0, x1 = int(H * m), int(H * (1 - m)), int(W * m), int(W * (1 - m))
    return float(np.mean((r[y0:y1, x0:x1] - tgt[y0:y1, x0:x1]) ** 2))


def search(src, tgt_img, scales, oxs, oys):
    tgt = prep(tgt_img)
    best = (np.inf, 1.0, 0.0, 0.0)
    for s in scales:
        for ox in oxs:
            for oy in oys:
                e = err(src, tgt, s, ox, oy)
                if e < best[0]:
                    best = (e, float(s), float(ox), float(oy))
    return best


def count(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
                          "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout
    return int(out.strip())


def smoothstep(x):
    t = min(1.0, max(0.0, x))
    return t * t * (3 - 2 * t)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("clip")
    ap.add_argument("target")
    ap.add_argument("dst")
    ap.add_argument("--frames", type=int, default=18)
    ap.add_argument("--size", default="2560x1440")
    ap.add_argument("--crf", default="16")
    a = ap.parse_args()
    W, H = map(int, a.size.split("x"))

    # Coarse at 320x180, then fine at 640x360 around the coarse answer.
    src_c, tgt_c = grab(a.clip, 320, 180, last=True), grab(a.target, 320, 180)
    _, s, ox, oy = search(src_c, tgt_c, np.arange(1.0, 1.1201, 0.01),
                          np.arange(-12, 12.01, 2.0), np.arange(-12, 12.01, 2.0))
    src_f, tgt_f = grab(a.clip, 640, 360, last=True), grab(a.target, 640, 360)
    before = err(src_f, prep(tgt_f), 1.0, 0.0, 0.0)
    after, s, ox, oy = search(src_f, tgt_f, np.arange(max(1.0, s - 0.01), s + 0.01001, 0.0025),
                              np.arange(2 * ox - 3, 2 * ox + 3.01, 1.0), np.arange(2 * oy - 3, 2 * oy + 3.01, 1.0))
    print(f"end frame -> target: scale {s:.4f}, shift ({ox:+.1f}, {oy:+.1f}) px at 640 wide; "
          f"mismatch {before:.1f} -> {after:.1f}")
    oxF, oyF = ox * W / 640, oy * H / 360

    n = count(a.clip)
    k = min(a.frames, n)
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", a.clip, "-vf", f"scale={W}:{H}:flags=lanczos",
                            "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{W}x{H}", "-r", "24", "-i", "-", "-c:v", "libx264", "-preset", "slow",
                            "-crf", a.crf, "-pix_fmt", "yuv420p", a.dst], stdin=subprocess.PIPE)
    size = W * H * 3
    for i in range(n):
        buf = dec.stdout.read(size)
        if len(buf) < size:
            break
        if i >= n - k:
            e = smoothstep((i - (n - k) + 1) / k)
            img = Image.frombytes("RGB", (W, H), buf)
            b = box(W, H, 1 + (s - 1) * e, oxF * e, oyF * e)
            b = (max(0.0, b[0]), max(0.0, b[1]), min(float(W), b[2]), min(float(H), b[3]))  # float slack
            img = img.resize((W, H), Image.LANCZOS, box=b)
            buf = img.tobytes()
        enc.stdin.write(buf)
    dec.wait()
    enc.stdin.close()
    enc.wait()


if __name__ == "__main__":
    main()
