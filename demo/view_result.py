"""3D viewer for the live demo: fused points (left) and the MeshFlow mesh (right), slowly spinning.

Mouse: drag to rotate, scroll to zoom.  Space: pause or resume spinning.  Q or Esc: close.
Usage: python view_result.py --run-dir outputs/<run>
"""
import argparse
import json
from pathlib import Path

import numpy as np
import open3d as o3d

ap = argparse.ArgumentParser()
ap.add_argument("--run-dir", required=True)
ap.add_argument("--max-points", type=int, default=300_000)
a = ap.parse_args()
d = Path(a.run_dir)

pts = o3d.io.read_point_cloud(str(d / "align" / "points_aligned.ply"))
n = len(pts.points)
if n > a.max_points:
    pts = pts.random_down_sample(a.max_points / n)
if not pts.has_colors():
    pts.paint_uniform_color([0.78, 0.78, 0.84])

mesh = o3d.io.read_triangle_mesh(str(d / "mesh" / "meshflow_s42.ply"))
mesh.compute_vertex_normals()
mesh.paint_uniform_color([0.80, 0.86, 0.92])
wire = o3d.geometry.LineSet.create_from_triangle_mesh(mesh)
wire.paint_uniform_color([0.0, 0.78, 0.75])

# place them side by side
size = float(np.max(pts.get_axis_aligned_bounding_box().get_extent()))
gap = 1.25 * size
pts.translate(-pts.get_center() + np.array([-gap / 2, 0, 0]))
c_mesh = mesh.get_center()
mesh.translate(-c_mesh + np.array([gap / 2, 0, 0]))
wire.translate(-c_mesh + np.array([gap / 2, 0, 0]))

scores = d / "mesh" / "meshflow_s42.json"
print(f"\nPoints: {n:,}   (showing {len(pts.points):,})")
if scores.exists():
    s = json.loads(scores.read_text())
    print(f"Mesh:   {s['V']:,} vertices, {s['F']:,} faces   Chamfer x100: {s['CD']:.2f}   MeshFlow time: {s['total_s']:.0f} s")
print("Drag to rotate, scroll to zoom, Space to pause spinning, Q to close.\n")

vis = o3d.visualization.VisualizerWithKeyCallback()
vis.create_window("Photos to Mesh: fused points (left) and MeshFlow mesh (right)", 1600, 900)
for g in (pts, mesh, wire):
    vis.add_geometry(g)
opt = vis.get_render_option()
opt.background_color = np.array([0.04, 0.04, 0.06])
opt.point_size = 2.0
opt.mesh_show_back_face = True

state = {"spin": True}
R = o3d.geometry.get_rotation_matrix_from_axis_angle([0.0, 0.012, 0.0])


def spin(v):
    if not state["spin"]:
        return False
    for g in (pts, mesh, wire):
        g.rotate(R, center=g.get_center())
        v.update_geometry(g)
    return True


def toggle(v):
    state["spin"] = not state["spin"]
    return False


vis.register_animation_callback(spin)
vis.register_key_callback(ord(" "), toggle)
vis.run()
vis.destroy_window()
