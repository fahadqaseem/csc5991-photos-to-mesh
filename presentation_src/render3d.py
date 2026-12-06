"""Small numba z-buffer renderer for meshes (Lambert + optional wireframe) and coloured point clouds.
Returns RGBA float images so renders can sit on any slide background."""
import numpy as np
import numba as nb
import trimesh


def look_at(eye, target, up=(0, 1, 0)):
    f = np.asarray(target, float) - eye
    f /= np.linalg.norm(f)
    r = np.cross(f, up); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return np.stack([r, u, -f])  # rows: camera x (right), y (up), z (backward)


def orbit_cam(angle_deg, elev_deg=18.0, radius=3.2):
    a, e = np.radians(angle_deg), np.radians(elev_deg)
    eye = radius * np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])
    return eye, look_at(eye, (0, 0, 0))


def project(v, eye, R, W, H, fov_deg=32.0):
    c = (v - eye) @ R.T
    z = -c[:, 2]
    f = 0.5 * H / np.tan(np.radians(fov_deg) / 2)
    x = W / 2 + f * c[:, 0] / z
    y = H / 2 - f * c[:, 1] / z
    return np.stack([x, y], 1), z


@nb.njit(cache=True)
def raster_tris(xy, z, faces, shade, W, H, zbuf, img, cov, base):
    for t in range(faces.shape[0]):
        a, b, c = faces[t, 0], faces[t, 1], faces[t, 2]
        x0, y0, x1, y1, x2, y2 = xy[a, 0], xy[a, 1], xy[b, 0], xy[b, 1], xy[c, 0], xy[c, 1]
        den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(den) < 1e-12:
            continue
        minx = max(0, int(min(x0, x1, x2))); maxx = min(W - 1, int(max(x0, x1, x2)) + 1)
        miny = max(0, int(min(y0, y1, y2))); maxy = min(H - 1, int(max(y0, y1, y2)) + 1)
        s = shade[t]
        for py in range(miny, maxy + 1):
            for px in range(minx, maxx + 1):
                fx = px + 0.5; fy = py + 0.5
                l0 = ((y1 - y2) * (fx - x2) + (x2 - x1) * (fy - y2)) / den
                l1 = ((y2 - y0) * (fx - x2) + (x0 - x2) * (fy - y2)) / den
                l2 = 1.0 - l0 - l1
                if l0 < 0 or l1 < 0 or l2 < 0:
                    continue
                zz = l0 * z[a] + l1 * z[b] + l2 * z[c]
                if zz < zbuf[py, px]:
                    zbuf[py, px] = zz
                    for ch in range(3):
                        img[py, px, ch] = base[ch] * s
                    cov[py, px] = 1.0


@nb.njit(cache=True)
def draw_edges(xy, z, edges, W, H, zbuf, img, col, alpha):
    for e in range(edges.shape[0]):
        a, b = edges[e, 0], edges[e, 1]
        n = int(max(abs(xy[b, 0] - xy[a, 0]), abs(xy[b, 1] - xy[a, 1]))) + 1
        for k in range(n + 1):
            t = k / n
            x = xy[a, 0] + t * (xy[b, 0] - xy[a, 0]); y = xy[a, 1] + t * (xy[b, 1] - xy[a, 1])
            zz = z[a] + t * (z[b] - z[a])
            px = int(x); py = int(y)
            if px < 0 or py < 0 or px >= W or py >= H:
                continue
            if zz <= zbuf[py, px] + 0.004:
                for ch in range(3):
                    img[py, px, ch] = (1 - alpha) * img[py, px, ch] + alpha * col[ch]


@nb.njit(cache=True)
def splat_points(xy, z, cols, rad, W, H, zbuf, img, cov):
    for i in range(xy.shape[0]):
        cx, cy = xy[i, 0], xy[i, 1]
        r = rad
        for py in range(max(0, int(cy - r)), min(H, int(cy + r) + 1)):
            for px in range(max(0, int(cx - r)), min(W, int(cx + r) + 1)):
                if (px + 0.5 - cx) ** 2 + (py + 0.5 - cy) ** 2 > r * r:
                    continue
                if z[i] < zbuf[py, px]:
                    zbuf[py, px] = z[i]
                    for ch in range(3):
                        img[py, px, ch] = cols[i, ch]
                    cov[py, px] = 1.0


def render_mesh(mesh, angle, W, H, base=(0.80, 0.86, 0.92), wire=None, elev=18.0, radius=3.2, fov=32.0, ss=2):
    Ws, Hs = W * ss, H * ss
    eye, R = orbit_cam(angle, elev, radius)
    v = np.asarray(mesh.vertices, float); f = np.asarray(mesh.faces, np.int64)
    xy, z = project(v, eye, R, Ws, Hs, fov)
    fn = mesh.face_normals
    cent = v[f].mean(1)
    vd = eye - cent; vd /= np.linalg.norm(vd, axis=1, keepdims=True)
    fn = np.where((fn * vd).sum(1, keepdims=True) < 0, -fn, fn)  # two-sided
    L1 = np.array([0.4, 0.8, 0.6]); L1 /= np.linalg.norm(L1)
    Lc = eye / np.linalg.norm(eye)
    shade = 0.22 + 0.55 * np.clip(fn @ L1, 0, 1) + 0.30 * np.clip(fn @ Lc, 0, 1)
    zbuf = np.full((Hs, Ws), 1e9); img = np.zeros((Hs, Ws, 3)); cov = np.zeros((Hs, Ws))
    raster_tris(xy, z, f, np.clip(shade, 0, 1.1), Ws, Hs, zbuf, img, cov, np.asarray(base, float))
    if wire is not None:
        draw_edges(xy, z, np.asarray(mesh.edges_unique, np.int64), Ws, Hs, zbuf, img, np.asarray(wire[0], float), wire[1])
    out = np.concatenate([np.clip(img, 0, 1), cov[..., None]], 2)
    return downsample(out, ss)


def render_points(pts, cols, angle, W, H, rad=1.3, elev=18.0, radius=3.2, fov=32.0, ss=2, mask=None):
    Ws, Hs = W * ss, H * ss
    eye, R = orbit_cam(angle, elev, radius)
    p = pts if mask is None else pts[mask]
    c = cols if mask is None else cols[mask]
    xy, z = project(p, eye, R, Ws, Hs, fov)
    zbuf = np.full((Hs, Ws), 1e9); img = np.zeros((Hs, Ws, 3)); cov = np.zeros((Hs, Ws))
    splat_points(xy, z, c.astype(np.float64), rad * ss, Ws, Hs, zbuf, img, cov)
    # simple depth shading so the cloud reads as 3D
    out = np.concatenate([img, cov[..., None]], 2)
    return downsample(out, ss)


def downsample(img, ss):
    if ss == 1:
        return img
    H, W, C = img.shape
    a = img.reshape(H // ss, ss, W // ss, ss, C)
    rgb = (a[..., :3] * a[..., 3:4]).mean((1, 3))
    al = a[..., 3].mean((1, 3))
    rgb = np.where(al[..., None] > 0, rgb / np.maximum(al[..., None], 1e-6), 0)
    return np.concatenate([rgb, al[..., None]], 2)


def composite(bg_rgb, fg, x, y):
    """alpha-composite fg (h,w,4 float) onto bg (H,W,3 float) at x,y."""
    h, w = fg.shape[:2]
    a = fg[..., 3:4]
    bg_rgb[y:y + h, x:x + w] = bg_rgb[y:y + h, x:x + w] * (1 - a) + fg[..., :3] * a
    return bg_rgb


def load_scene(prefix='data/pp_'):
    pts = trimesh.load(prefix + 'points.ply', process=False)
    P = np.asarray(pts.vertices, float)
    C = np.asarray(pts.colors, float)[:, :3] / 255.0
    mesh = trimesh.load(prefix + 'meshflow.ply', process=False)
    gt = trimesh.load(prefix + 'gt.ply', process=False)
    return P, C, mesh, gt
