#!/bin/bash
# Encode a rendered chain for the site (scroll-world skill, Step 6).
#
#   bash encode.sh <chain> desktop     raw/<chain>/leg_N.mp4 -> public/film/leg-N.mp4 + .webp
#   bash encode.sh <chain> mobile      raw/<chain>/leg_N.mp4 -> public/film/leg-N-m.mp4 + -m.webp
#
# Scrubbing sets currentTime every frame, so what matters is seek cost, not
# keyframe density for its own sake: a small GOP (8 desktop, 4 phone) keeps
# each seek to a handful of decoded frames without the size of all-intra.
# Native resolution, never upscaled; crf 20 desktop / 23 phone; a light unsharp
# to counter video softness; no audio; faststart.
#
# The poster for each leg is its own first frame, so the swap from poster to
# video is invisible.
set -eu
cd "$(dirname "$0")"
chain=$1; target=$2
src=raw/$chain
out=../../app/public/film
mkdir -p "$out"

for f in "$src"/leg_*.mp4; do
  i=$(basename "$f" .mp4); i=${i#leg_}
  if [ "$target" = mobile ]; then
    dst=$out/leg-$i-m
    ffmpeg -v error -y -i "$f" -an -vf "scale=720:-2:flags=lanczos,unsharp=5:5:0.6:5:5:0.0" \
      -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
      -g 4 -keyint_min 4 -sc_threshold 0 -movflags +faststart "$dst.mp4"
    ffmpeg -v error -y -i "$dst.mp4" -frames:v 1 -c:v libwebp -quality 82 "$dst.webp"
  else
    dst=$out/leg-$i
    ffmpeg -v error -y -i "$f" -an -vf "unsharp=5:5:0.8:5:5:0.0" \
      -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
      -g 8 -keyint_min 8 -sc_threshold 0 -movflags +faststart "$dst.mp4"
    ffmpeg -v error -y -i "$dst.mp4" -frames:v 1 -c:v libwebp -quality 82 "$dst.webp"
  fi
  echo "$(basename "$dst") $(du -h "$dst.mp4" | cut -f1) $(du -h "$dst.webp" | cut -f1)"
done
