# Photos to Mesh

**CSC 5991 AI for AR/VR, final project.** Fahad Qaseem Khawar, Wayne State University. Instructor: Prof. Zhizhong Han.
Presented December 9, 2026.

A few photos of an object in, a clean 3D triangle mesh out, using pretrained models and no large-scale training.

![Pipeline output: 8 photos, 200,000 points, 982-vertex mesh](presentation_src/anim/cover_hero.png)

## Pipeline

```
8 photos + focal length
   │
   ▼  1. VGGT (pretrained, 1.2B)       depth map + camera for each photo         ~25 s
   ▼  2. TSDF fusion (Open3D)          1M surface points                         ~20 s
   ▼  3. 3DGS gap fill (optional)      extra points in holes, fitted per object
   ▼  4. MeshFlow (pretrained)         triangle mesh, about 1,000 vertices       ~50 s
mesh (vertices + faces)
```

Times are per object on a MacBook M4 Pro (24 GB).

| Stage | Method | Key settings |
|:-|:-|:-|
| Views | Thingi10K renders | 518 px, focal 711.6 px, rings at 20° and 50° (12-view rig adds -10°) |
| Cameras + depth | VGGT (Wang et al., CVPR 2025) | pose and depth heads; VGGT focal replaced by the known focal |
| Fusion | TSDF (Curless and Levoy 1996), Open3D | voxel 0.5% of object size, truncation 6 voxels |
| Points | marching cubes, area-uniform sampling | 1,000,000 points, seed 0 |
| Gaussians | 3DGS (Kerbl et al. 2023), msplat | init 100k TSDF points, 7,000 iterations |
| Mesh | MeshFlow, released checkpoint (CVPR 2026) | 4,096 points, 32³ grid, 28 flow steps |
| Alignment | Umeyama on camera centres | no ICP |

## Dataset and evaluation

- 19 Thingi10K shapes: 7 development, 12 held-out test shapes never used for tuning, plus one tuning shape (pencil pot).
- Metrics follow MeshFlow: Chamfer distance ×100 on 5,000 samples, shapes scaled to [-0.5, 0.5]. Also recall (share of the true surface within 2% of a point) and outliers (points more than 2% of the object size off the surface).

## Training strategy

- VGGT and MeshFlow are frozen and used as released (MeshFlow has no public training code).
- 3DGS is the only optimization: per object, 7,000 iterations on the same photos.
- Classical settings (TSDF, camera rig) were chosen on development shapes only.

## Results (12 test shapes, 1M points each)

| Point source | Chamfer ×100 ↓ | Recall ↑ | Outliers >2% ↓ |
|:-|:-:|:-:|:-:|
| VGGT point map | 8.12 | 0.43 | 56% |
| VGGT depth maps, known focal | 6.07 | 0.74 | 31% |
| TSDF fusion, 8 views | 5.58 | 0.68 | 23.9% |
| TSDF + Gaussian gap fill | 5.33 | 0.825 | 28.0% |
| 16 views, 2 rings | 5.88 | 0.75 | 21.1% |
| **12 views, 3 rings** | **5.29** | **0.80** | **17.4%** |

MeshFlow mesh Chamfer ×100 (8-view input): VGGT filtered points 9.58, TSDF points 6.24, Gaussian centres 6.44, perfect ground-truth points 2.93 (ceiling).

**Issues and fixes**
1. VGGT's own points are noisy (its focal is 4 to 11% short): use the known focal and fuse all views.
2. Holes where no camera looks: 3DGS gap fill raises recall but adds outliers (78% of added points are off the surface); a third camera ring fixes more, with real observed points.
3. The released MeshFlow model reads only 4,096 points on a 32³ grid, which now limits mesh quality.

## Live demo

`demo/live_demo.sh` runs the whole pipeline on the pencil pot photos on a laptop (about 2 minutes on a MacBook M4 Pro), then opens a 3D viewer with the fused points and the MeshFlow mesh side by side.

```bash
./demo/live_demo.sh          # run VGGT + TSDF fusion, alignment, MeshFlow; press Enter to open the viewer
./demo/live_demo.sh show     # open the precomputed result instantly
```

It runs inside a set-up copy of the pipeline repo (Python environment and model weights, see `code/README.md`); set `MESH_DIR` to point at it. In the viewer: drag to rotate, scroll to zoom, Space to pause the spin, Q to close.

## Repository contents

```
slides/            the presentation (PowerPoint, SF Pro fonts)
media/             the 14 s pipeline video used on slide 2
demo/              live demo: run the pipeline and view the result in 3D
presentation_src/  scripts that build the deck, the renders and the 2D explainer animations
code/              the pipeline (mesh repo, frozen at 6384ac5)
```

## Code

The pipeline code is in the `code/` folder: a link (git submodule) to [github.com/fahadqaseem/mesh](https://github.com/fahadqaseem/mesh), frozen at commit `6384ac5` (Dec 2, 2026), the exact version behind every number above. Clone with:

```bash
git clone --recursive https://github.com/fahadqaseem/csc5991-photos-to-mesh.git
```

Setup and run instructions are in `code/README.md`.

To rebuild the deck: `cd presentation_src && node build_deck.js && python3 add_animations.py deck_raw.pptx deck.pptx` (needs Node with `pptxgenjs`). The render scripts (`render3d.py`, `hero.py`) read pipeline outputs (`data/pp_*.ply`, photos) exported from the pipeline's `outputs/`, which are not included here.

## Credits

- VGGT: Wang et al., CVPR 2025 (Meta AI and Oxford VGG). Live demo: huggingface.co/spaces/facebook/vggt
- MeshFlow: CVPR 2026, released checkpoint from facebookresearch/meshflow
- 3D Gaussian Splatting: Kerbl et al., SIGGRAPH 2023; msplat implementation
- TSDF fusion: Curless and Levoy 1996; Open3D
- Thingi10K: Zhou and Jacobson 2016 (models keep their individual licenses; no model files are included, only figures showing renders of them)
