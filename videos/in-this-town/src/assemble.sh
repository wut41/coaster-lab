#!/usr/bin/env bash
# Frames + soundtrack -> final MP4 (1080x1920, 30 fps, -15 LUFS) and a lighter phone copy.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
B="$HERE/build"; O="$HERE/out"; mkdir -p "$O"
NAME="in-this-town-nobody-sleeps-v2"
# light film grain keeps the flat blocky surfaces from banding on phones
ffmpeg -y -hide_banner -loglevel error -framerate 30 -i "$B/frames/f%04d.jpg" -i "$B/mix.wav" \
  -vf "noise=alls=3:allf=t,format=yuv420p" -c:v libx264 -preset slow -crf 19 -profile:v high -movflags +faststart \
  -af "volume=-3dB,alimiter=limit=0.85:level=false" -ar 48000 -c:a aac -b:a 192k -shortest "$O/$NAME.mp4"
ffmpeg -y -hide_banner -loglevel error -i "$O/$NAME.mp4" -c:v libx264 -preset slow -crf 23 -c:a copy -movflags +faststart "$O/$NAME-phone.mp4"
ls -la "$O"
