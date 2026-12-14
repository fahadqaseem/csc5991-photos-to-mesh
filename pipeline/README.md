# Pipeline code

The code behind every number in the CSC 5991 Photos to Mesh project: photos → VGGT depth and cameras → TSDF fusion → MeshFlow mesh, plus the evaluation.

```
photos ──run_points.py──▶ 1M fused points ──align.py──▶ points in the true frame ──mesh_eval.py──▶ mesh + scores
          (VGGT + TSDF)                      (scoring only)                         (MeshFlow + metrics)
```

## Setup (Mac or Linux, first time)

```bash
cd pipeline
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev,gpu,render,analysis]"     # macOS: Open3D also needs  brew install libusb
pytest                                          # unit tests, no GPU needed

git clone https://github.com/facebookresearch/vggt.git third_party/vggt
pip install -e third_party/vggt
git clone https://github.com/facebookresearch/meshflow.git third_party/meshflow
pip install diffusers einops omegaconf
# MeshFlow weights are gated: request access at huggingface.co/facebook/meshflow, then
hf auth login
hf download facebook/meshflow --local-dir ckpt/meshflow
```

VGGT weights (`facebook/VGGT-1B`, about 5 GB) download automatically on the first run. On a Mac the code uses the Apple GPU (MPS) automatically.

## Make a test scene

Download a mesh from Thingi10K (models are not included here; each keeps its own license), then render it:

```bash
python scripts/render_views.py --mesh data/gt/<shape>.stl --out data/scenes/<shape>/images_tex --texture procedural
```

## Run

```bash
python scripts/run_points.py --images data/scenes/<shape>/images_tex --run <run>     # VGGT + TSDF fusion
python scripts/align.py --run <run> --scene data/scenes/<shape>                      # into the true frame (for scoring)
python scripts/mesh_eval.py --points outputs/<run>/align/points_aligned.ply \
    --scene data/scenes/<shape> --out outputs/<run>/mesh --seed 42                    # MeshFlow + mesh scores
python scripts/points_eval.py --run <run> --scene data/scenes/<shape>                 # point cloud scores
```

Outputs land in `outputs/<run>/{points,align,mesh,eval}/`. Settings are in `configs/default.yaml` (8 views, TSDF voxel 0.5% of object size, truncation 6 voxels, 1M points, MeshFlow 28 steps).

Optional 3DGS experiment (per-object Gaussians, 7,000 iterations): `scripts/gaussian_points.py`.

## Layout

```
src/photo2mesh/
  points/   VGGT wrapper, TSDF fusion, filtering, normals, Gaussians, gap fill
  mesh/     MeshFlow (released CVPR 2026 checkpoint) wrapper
  eval/     alignment, metrics, evaluation protocol
scripts/    one script per stage
configs/    default.yaml
tests/      unit tests
```
