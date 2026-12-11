#!/usr/bin/env bash
# Frame-by-frame QA for one rendered shot.
#   bash qa.sh <video> <out-dir> [start-anchor.png] [end-anchor.png]
# Writes to <out-dir>:
#   sheet_1.jpg, sheet_2.jpg ...  8 fps contact sheets, 24 frames each (4x6, 480px)
#   jumps.txt                     the 8 frame-to-frame changes that are largest
#                                 RELATIVE to their neighbours — a morph or pop
#                                 shows up as a spike against smooth camera motion
#   jump_N.jpg                    before|after pair for each of the top 3 spikes
#   anchors.txt                   PSNR of first/last frame vs the pinned stills
set -u
v="$1"; out="$2"; a="${3:-}"; b="${4:-}"
mkdir -p "$out"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$v")
fps=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$v")
echo "$(basename "$v"): $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,nb_frames -of csv=p=0 "$v") ${dur}s ${fps}fps" > "$out/info.txt"

# Contact sheets, 8 fps, 24 frames per sheet.
ffmpeg -v error -y -i "$v" -vf "fps=8,scale=480:-2,tile=4x6" "$out/sheet_%d.jpg"

# Consecutive-frame PSNR at a fixed working size.
ffmpeg -v error -i "$v" -i "$v" -filter_complex \
  "[0]scale=960:-2,trim=start_frame=1,setpts=PTS-STARTPTS[a];[1]scale=960:-2,setpts=PTS-STARTPTS[b];[a][b]psnr=stats_file=$out/psnr.log" \
  -f null - 2>/dev/null
python - "$out" "$v" <<'EOF'
import sys, re, subprocess, os
out, v = sys.argv[1], sys.argv[2]
vals = []
for line in open(os.path.join(out, "psnr.log")):
    m = re.search(r"n:(\d+).*psnr_avg:([\d.inf]+)", line)
    if m:
        p = float(m.group(2)) if m.group(2) != "inf" else 99.0
        vals.append((int(m.group(1)), p))
# Spike score: how much lower this pair's PSNR is than the median of its +-6 window.
scores = []
for i, (n, p) in enumerate(vals):
    win = sorted(q for _, q in vals[max(0, i-6):i+7])
    med = win[len(win)//2]
    scores.append((med - p, n, p, med))
scores.sort(reverse=True)
with open(os.path.join(out, "jumps.txt"), "w") as f:
    f.write("frame  drop_vs_neighbours  psnr  neighbour_median\n")
    for s, n, p, med in scores[:8]:
        f.write(f"{n:5d}  {s:6.2f}  {p:6.2f}  {med:6.2f}\n")
for k, (s, n, p, med) in enumerate(scores[:3], 1):
    # n is 1-based index of the later frame in the pair (frame n vs n-1 in source numbering)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", v, "-vf",
        f"select='between(n,{n-1},{n})',scale=960:-2,tile=2x1", "-frames:v", "1",
        os.path.join(out, f"jump_{k}.jpg")])
EOF

# Anchor match.
: > "$out/anchors.txt"
if [ -n "$a" ]; then
  ffmpeg -v error -y -i "$v" -frames:v 1 "$out/first.png"
  echo "start vs anchor: $(ffmpeg -i "$out/first.png" -i "$a" -filter_complex "[0]scale=960:540[x];[1]scale=960:540[y];[x][y]psnr" -f null - 2>&1 | grep -o 'average:[0-9.inf]*')" >> "$out/anchors.txt"
fi
if [ -n "$b" ]; then
  ffmpeg -v error -y -sseof -0.1 -i "$v" -update 1 "$out/last.png"
  echo "end vs anchor:   $(ffmpeg -i "$out/last.png" -i "$b" -filter_complex "[0]scale=960:540[x];[1]scale=960:540[y];[x][y]psnr" -f null - 2>&1 | grep -o 'average:[0-9.inf]*')" >> "$out/anchors.txt"
fi
cat "$out/info.txt" "$out/anchors.txt"; head -5 "$out/jumps.txt"
# Motion-compensated morph check (finds the moment; the heat map is only a hint —
# fast foreground motion near the lens also lights up).
python "$(dirname "$0")/morph.py" "$v" "$out" | sed -n '1,7p'
# One-line verdict, printed last so a `tail` of this output can never hide it.
# Jump: a pair of frames far less alike than its neighbours (hidden cut / pop).
# Morph: motion-compensated residual spike (z > 10 almost always a real morph).
python - "$out" <<'PY'
import sys, os, re
out = sys.argv[1]
issues = []
rows = open(os.path.join(out, "jumps.txt")).read().split("\n")[1:]
top = rows[0].split() if rows and rows[0].strip() else None
if top and float(top[1]) >= 2.5:
    issues.append(f"JUMP at frame {top[0]} ({float(top[1]):.1f} dB below neighbours)")
mp = os.path.join(out, "morph.txt")
if os.path.exists(mp):
    for line in open(mp):
        m = re.match(r"\s*([\d.]+)\s+(\d+)\s+([\d.]+)s", line)
        if m and float(m.group(1)) >= 10:
            issues.append(f"MORPH z={m.group(1)} at frame {m.group(2)} ({m.group(3)}s)")
            break
print("VERDICT: " + ("FAIL - " + "; ".join(issues) if issues else "clean (no jumps, no strong morphs) - still review the sheets"))
PY
