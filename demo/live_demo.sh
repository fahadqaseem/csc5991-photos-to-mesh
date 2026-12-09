#!/usr/bin/env bash
# Live demo for the CSC 5991 talk: 8 photos -> points -> mesh on this laptop, then a 3D viewer.
#
#   ./demo/live_demo.sh          run the whole pipeline now (about 2 minutes), then press Enter to view
#   ./demo/live_demo.sh show     skip the run and open the precomputed result (backup, opens instantly)
#
# Runs inside the working mesh repo (it has the Python environment and the model weights).
# Same three steps and settings as the run behind the slides (982-vertex mesh, seed 42).
set -euo pipefail

MESH_DIR="${MESH_DIR:-/Users/fahad/Downloads/To keep/2026/11 Nov/mesh}"
SCENE=data/scenes/pencilpot_299291
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$MESH_DIR"
PY=.venv/bin/python

if [ "${1:-run}" = "show" ]; then
  RUN=pencilpot_299291_tex_v3
  echo "Showing the precomputed result: outputs/$RUN"
else
  RUN="live_demo_$(date +%m%d_%H%M)"
  START=$(date +%s)
  echo; echo "== 1/3  VGGT + TSDF fusion: 8 photos -> 1M surface points"
  $PY scripts/run_points.py --images "$SCENE/images_tex" --run "$RUN"
  echo; echo "== 2/3  Align to the true shape (only needed for the score)"
  $PY scripts/align.py --run "$RUN" --scene "$SCENE"
  echo; echo "== 3/3  MeshFlow: points -> mesh"
  $PY scripts/mesh_eval.py --points "outputs/$RUN/align/points_aligned.ply" --scene "$SCENE" --out "outputs/$RUN/mesh" --seed 42
  echo; echo "== DONE in $(( $(date +%s) - START )) s.  Result: outputs/$RUN"
fi

echo
read -r -p "Press Enter to open the 3D viewer... " _
$PY "$HERE/view_result.py" --run-dir "outputs/$RUN"
