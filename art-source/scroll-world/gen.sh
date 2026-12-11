#!/bin/bash
# Scroll film generator (scroll-world skill, architecture A: one continuous
# forward take). Run from this directory:
#
#   bash gen.sh still <name> <aspect>                 e.g. still 0 16:9
#   bash gen.sh leg <chain> <i> <startPng> <res> <aspect>
#        e.g. leg preview 0 raw/still_0.png 480p 16:9
#             leg preview 1 raw/preview/last_0.png 480p 16:9
#
# Legs are chained by hand, one at a time: each leg starts on the previous
# leg's ACTUAL last frame (raw/<chain>/last_<i-1>.png), never on a fresh still,
# and that frame is eyeballed before the next leg is spent. A bad handoff frame
# poisons every leg after it.
#
# Raw sources live in raw/ (gitignored). Keep them: the previous film shipped
# only its sliced frames, and nothing could be re-cut once the clips were gone.
set -u
cd "$(dirname "$0")"
mkdir -p raw

url_of() { # json file -> first result_url
  python -c "import json,sys;d=json.load(open(sys.argv[1]));d=d if isinstance(d,list) else [d];print(next((j.get('result_url') or '' for j in d if j.get('result_url')),''))" "$1" 2>/dev/null
}

case "${1:-}" in
  still)
    name=$2; aspect=$3
    out=raw/still_$name
    higgsfield generate create gpt_image_2 --prompt "$(cat prompts/still_$name.txt)" \
      --aspect_ratio "$aspect" --resolution 2k --quality high \
      --wait --wait-timeout 15m --json > "$out.json" 2> "$out.err"
    url=$(url_of "$out.json")
    if [ -n "$url" ] && curl -fsSL "$url" -o "$out.png"; then echo "still $name ok"; else echo "still $name FAIL"; cat "$out.err"; fi
    ;;
  leg)
    chain=$2; i=$3; start=$4; res=$5; aspect=$6
    dir=raw/$chain; mkdir -p "$dir"
    out=$dir/leg_$i
    # `generate create`'s own auto-upload of a local file fails on this
    # machine (S3 SignatureDoesNotMatch: the presigned PUT signs an empty
    # content-type). `upload create` does not have the bug, so upload first and
    # hand generate the media id. JPEG q2 is visually lossless for a start frame.
    startJpg=$dir/start_$i.jpg
    ffmpeg -v error -y -i "$start" -q:v 2 "$startJpg"
    startId=$(higgsfield upload create "$startJpg" --json | python -c "import json,sys;print(json.load(sys.stdin)['id'])")
    [ -n "$startId" ] || { echo "leg $chain/$i FAIL (upload)"; exit 1; }
    echo "$startId" > "$dir/start_$i.id"
    higgsfield generate create seedance_2_0 --prompt "$(cat prompts/leg_$i.txt)" \
      --start-image "$startId" --mode std --resolution "$res" --aspect_ratio "$aspect" \
      --duration 8 --generate_audio false \
      --wait --wait-timeout 30m --json > "$out.json" 2> "$out.err"
    url=$(url_of "$out.json")
    if [ -n "$url" ] && curl -fsSL "$url" -o "$out.mp4"; then
      # -update 1 keeps overwriting, so what survives is the very last frame.
      ffmpeg -v error -y -sseof -0.3 -i "$out.mp4" -update 1 "$dir/last_$i.png"
      ffmpeg -v error -y -i "$out.mp4" -frames:v 1 "$dir/first_$i.png"
      echo "leg $chain/$i ok $(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration -of csv=p=0 "$out.mp4")"
    else
      echo "leg $chain/$i FAIL"; cat "$out.err"; python -c "import json,sys;d=json.load(open(sys.argv[1]));print(json.dumps(d)[:600])" "$out.json" 2>/dev/null
    fi
    ;;
  *) echo "usage: see header"; exit 1 ;;
esac
