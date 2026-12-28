#!/bin/bash
# encode.sh frames score.wav out.mp4 kbit [preset]   two passes, 60 frames a second, made to stream from the first byte
set -e; F=$1; A=$2; O=$3; K=$4; P=${5:-slow}; T=$(mktemp -d); V="scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p"; C="-c:v libx264 -preset $P -b:v ${K}k -maxrate $((K*5/2))k -bufsize $((K*4))k -g 240 -bf 3 -aq-mode 3 -colorspace bt709 -color_primaries bt709 -color_trc bt709"
ffmpeg -y -loglevel error -framerate 60 -i $F/%05d.jpg -vf "$V" $C -pass 1 -passlogfile $T/p -an -f mp4 /tools/film/null
ffmpeg -y -loglevel error -framerate 60 -i $F/%05d.jpg -i $A -vf "$V" $C -pass 2 -passlogfile $T/p -af "volume=-1.2dB" -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart $O; rm -r $T; ls -la $O
