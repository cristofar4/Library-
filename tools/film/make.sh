#!/bin/bash
# Records, scores and encodes the whole film. Nobody films a screen: the page is drawn one frame at a time, so it never stutters.
#
#   npm start                                      in one terminal
#   SITE=http://localhost:8080 tools/film/make.sh wide     in another. Or: tall
#
# Needs Node with Playwright and its Chromium, ffmpeg, and Python 3 with numpy and opencv-python.
# Without a graphics card, allow an hour or two. Stop it and start it again and it skips the story frames it already has.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; SHAPE=${1:-wide}; OUT=${2:-$HERE/../../frames}/$SHAPE; mkdir -p "$OUT"; cd "$HERE"
if [ "$SHAPE" = tall ]; then W=1080; H=1920; PAGE="432 768 2.5 tall.js"; PHONE=1; CLIP=whale-tall.webm; SIZE=720:1280; NAME=shhhout-tall
else W=1920; H=1080; PAGE="1440 810 1.3333333333 wide.js"; PHONE=0; CLIP=whale.webm; SIZE=1280:720; NAME=shhhout; fi

node story.cjs "$OUT/story" $W $H 105 3540 1
[ -f $CLIP ] || ffmpeg -y -loglevel error -framerate 60 -start_number 1545 -i "$OUT/story/%05d.jpg" -frames:v 260 -vf scale=$SIZE:flags=lanczos -c:v libvpx-vp9 -g 8 -crf 30 -b:v 0 -deadline realtime -cpu-used 7 -pix_fmt yuv420p $CLIP   # what's on at the cinema
node cold.cjs "$OUT/cold" $W $H -4 1 60
node page.cjs "$OUT/hero" $PAGE 0 6 60 0/1 $PHONE
node page.cjs "$OUT/floors" $PAGE 115 157 60 0/1 $PHONE
python3 assemble.py "$OUT/cold" "$OUT/story" "$OUT/hero" "$OUT/floors" "$OUT/film" $W $H
python3 mix.py "$OUT/hero/fx-0.json" "$OUT/floors/fx-115.json" "$OUT/sounds.json"
node sound.cjs "$OUT/score.wav" "$OUT/sounds.json" -4 157 1.25
./encode.sh "$OUT/film" "$OUT/score.wav" "$HERE/../../assets/film/$NAME.mp4" 3050
