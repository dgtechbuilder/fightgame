#!/bin/bash
# Rebuild arenas from source: bash tools/arenas/build.sh [names]   (needs: pip install bpy shapely pillow numpy; about 3 minutes for all seven)
set -e
cd "$(dirname "$0")/../.."; T=$PWD/tools/arenas; O=$(mktemp -d); mkdir -p "$O"/{blend,png/lite,png/full,tiles}; cd "$O"
for k in ${@:-kushaba maji-falls pwani-coast mlima-pass jangwani msitu kilele}; do
  python3 "$T/wide.py" blend "$k"
  python3 "$T/render.py" "blend/$k-wide.blend" png/lite "$k-wide" layers .8
  python3 "$T/render.py" "blend/$k-wide.blend" png/full "$k-wide" layers 1.5
  python3 "$T/tiles.py" "$k-wide" tiles
done
[ $# -eq 0 ] && cd "$T/../.." && python3 tools/arenas/export_game.py "$O/tiles"
echo "Blender files and tiles are in $O"
