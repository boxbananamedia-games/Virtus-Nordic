#!/usr/bin/env bash
# Generic Higgsfield job runner for the v2 film.
#   bash hfgen.sh <out-file> <model> [model args...]
# Runs the job to completion, saves <out>.json / <out>.err next to the output,
# and downloads result_url to <out-file>. Exit code 0 only if the file landed.
set -u
out="$1"; shift
model="$1"; shift
mkdir -p "$(dirname "$out")"
higgsfield generate create "$model" "$@" --wait --wait-timeout 40m --json >"$out.json" 2>"$out.err"
url=$(python -c "
import json,sys
d=json.load(open(sys.argv[1]))
d=d[0] if isinstance(d,list) else d
print(d.get('result_url') or '')
" "$out.json" 2>/dev/null)
if [ -z "$url" ]; then
  echo "FAIL $out ($model): $(tail -c 400 "$out.err" | tr '\n' ' ') $(head -c 300 "$out.json" | tr '\n' ' ')"
  exit 1
fi
curl -s -o "$out" "$url"
echo "OK $out ($model) $(ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$out" 2>/dev/null | head -1)"
