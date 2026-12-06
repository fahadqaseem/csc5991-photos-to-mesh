"""2D explainer: MeshFlow. Keep 4,096 random points -> snap to a 32^3 grid -> tokens flow from noise to
vertices on straight paths (flow matching, 28 steps) -> masked tokens dropped -> edges connect vertices.
Toy 2D chair; counts in the side labels are the real MeshFlow settings."""
import os, numpy as np, subprocess
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.rcParams.update({'font.family': 'Inter', 'text.color': 'white'})
BG = '#0A0A0F'; TEAL = '#00C7BE'; INDIGO = '#5E5CE6'; ORANGE = '#FF9F0A'; GRAY = '#9A9AA6'; LINE = '#333350'

# chair side profile polygon (outline), units roughly -1..1
poly = np.array([[-0.55, -1.0], [-0.45, -1.0], [-0.45, -0.1], [0.45, -0.1], [0.45, -1.0], [0.55, -1.0], [0.55, 0.05],
                 [-0.42, 0.05], [-0.42, 0.95], [-0.55, 0.95]])
def sample_outline(n, rng):
    seg = np.roll(poly, -1, 0) - poly; L = np.linalg.norm(seg, axis=1); cum = np.concatenate([[0], np.cumsum(L)])
    s = rng.uniform(0, cum[-1], n); i = np.searchsorted(cum, s, side='right') - 1
    return poly[i] + seg[i] * ((s - cum[i]) / L[i])[:, None] + rng.normal(0, 0.012, (n, 2))
rng = np.random.default_rng(2)
cloud = sample_outline(3000, rng)
keep = rng.choice(len(cloud), 420, replace=False)
G = 16
def snap(p): return (np.floor((p + 1.1) / 2.2 * G) + 0.5) / G * 2.2 - 1.1
cells = np.unique(snap(cloud[keep]), axis=0)
# target vertices: polygon corners + midpoints on long edges
V = [poly]
for a, b in zip(poly, np.roll(poly, -1, 0)):
    L = np.linalg.norm(b - a); k = int(L / 0.28)
    for j in range(1, k + 1): V.append(a + (b - a) * j / (k + 1))
V = np.vstack([np.atleast_2d(v) for v in V]); nv = len(V)
edges = []
order_pts = []
for i, (a, b) in enumerate(zip(poly, np.roll(poly, -1, 0))):
    L = np.linalg.norm(b - a); k = int(L / 0.28)
    chain = [i] + [None] * k + [(i + 1) % len(poly)]
    order_pts.append((i, k))
# edges along the outline in order
idx = len(poly); E = []
for i, (a, b) in enumerate(zip(poly, np.roll(poly, -1, 0))):
    L = np.linalg.norm(b - a); k = int(L / 0.28)
    chain = [i] + list(range(idx, idx + k)) + [(i + 1) % len(poly)]; idx += k
    E += list(zip(chain[:-1], chain[1:]))
# a few interior struts so it reads as a mesh
from scipy.spatial import Delaunay
tri = Delaunay(V)
from matplotlib.path import Path
pp = Path(poly)
extra = set()
for t in tri.simplices:
    c = V[t].mean(0)
    if pp.contains_point(c):
        for a, b in [(t[0], t[1]), (t[1], t[2]), (t[0], t[2])]: extra.add((min(a, b), max(a, b)))
E = list({(min(a, b), max(a, b)) for a, b in E} | extra)
NT = nv + 40
noise = rng.normal(0, 0.75, (NT, 2))
target = np.vstack([V, rng.uniform(-0.9, 0.9, (40, 2)) * 0.6])   # extra tokens end anywhere, get masked out
keepmask = np.arange(NT) < nv

FPS = 12
seq = [('cloud', i / 13) for i in range(14)] + [('pick', i / 13) for i in range(14)] + [('grid', i / 13) for i in range(14)] + \
      [('flow', i / 39) for i in range(40)] + [('mask', i / 9) for i in range(10)] + [('edges', i / 13) for i in range(14)] + [('hold', 1)] * 18
os.makedirs('anim/fr_flow', exist_ok=True)
labels = [('Keep 4,096 random points', 'the rest of the cloud is thrown away'), ('Snap them to a 32 x 32 x 32 grid', 'detail finer than one cell is lost'),
          ('Flow: noise to vertices in 28 steps', 'flow matching, guided by the grid'), ('Keep masked tokens, connect edges', 'no marching cubes, no simplification')]
def sm(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
for fi, (ph, lt) in enumerate(seq):
    fig = plt.figure(figsize=(16, 7.2), dpi=100, facecolor=BG)
    ax = fig.add_axes([0.03, 0.05, 0.44, 0.9]); ax.set_facecolor(BG); ax.set_aspect('equal'); ax.axis('off'); ax.set_xlim(-1.3, 1.3); ax.set_ylim(-1.25, 1.25)
    stage = {'cloud': -1, 'pick': 0, 'grid': 1, 'flow': 2, 'mask': 3, 'edges': 3, 'hold': 3}[ph]
    if ph in ('cloud', 'pick'):
        a_all = 1.0 if ph == 'cloud' else 1 - 0.85 * sm(lt)
        ax.plot(cloud[:, 0], cloud[:, 1], '.', color=GRAY, ms=2.5, alpha=a_all)
        if ph == 'pick':
            ax.plot(cloud[keep, 0], cloud[keep, 1], 'o', color=TEAL, ms=4.5, alpha=sm(lt * 1.5))
    if ph == 'grid':
        for g in np.linspace(-1.1, 1.1, G + 1):
            ax.plot([g, g], [-1.1, 1.1], color=LINE, lw=0.6, alpha=sm(lt * 2)); ax.plot([-1.1, 1.1], [g, g], color=LINE, lw=0.6, alpha=sm(lt * 2))
        h = 2.2 / G / 2
        for c in cells:
            ax.add_patch(plt.Rectangle(c - h, 2 * h, 2 * h, color=TEAL, alpha=0.55 * sm(lt * 1.6 - 0.3), lw=0))
        p = cloud[keep] * (1 - sm(lt)) + snap(cloud[keep]) * sm(lt)
        ax.plot(p[:, 0], p[:, 1], 'o', color='white', ms=3, alpha=1 - 0.6 * sm(lt))
    if stage >= 2:
        h = 2.2 / G / 2
        for c in cells:
            ax.add_patch(plt.Rectangle(c - h, 2 * h, 2 * h, color=TEAL, alpha=0.18, lw=0))
    if ph == 'flow':
        s = sm(lt); P = noise * (1 - s) + target * s
        for i in range(NT):
            ax.plot([noise[i, 0], P[i, 0]], [noise[i, 1], P[i, 1]], color=INDIGO, lw=0.8, alpha=0.35)
        ax.plot(P[:, 0], P[:, 1], 'o', color=ORANGE, ms=6)
        ax.text(-1.25, 1.12, f'step {int(round(lt * 28))} / 28', fontsize=22, color=ORANGE, fontweight='bold')
    if ph in ('mask', 'edges', 'hold'):
        a = 1 - sm(lt) if ph == 'mask' else 0.0
        ax.plot(target[~keepmask, 0], target[~keepmask, 1], 'o', color=ORANGE, ms=6, alpha=a)
        if ph != 'mask':
            ne = len(E) if ph == 'hold' else int(len(E) * sm(lt))
            for a_, b_ in E[:ne]:
                ax.plot([V[a_, 0], V[b_, 0]], [V[a_, 1], V[b_, 1]], color=TEAL, lw=2.2)
        ax.plot(V[:, 0], V[:, 1], 'o', color='white', ms=7, mec=TEAL, mew=1.5)
    tx = fig.add_axes([0.52, 0.0, 0.47, 1.0]); tx.axis('off'); tx.set_xlim(0, 1); tx.set_ylim(0, 1)
    tx.text(0, 0.9, 'MeshFlow, inside', fontsize=40, fontweight='bold', color='white')
    for i, (a, b) in enumerate(labels):
        y = 0.74 - i * 0.15; on = i <= stage; cur = i == stage
        tx.text(0, y, f'{i + 1}  {a}', fontsize=24, fontweight='bold', color=(TEAL if cur else 'white') if on else '#3A3A50')
        tx.text(0.045, y - 0.05, b, fontsize=18, color=GRAY if on else '#3A3A50')
    tx.text(0, 0.1, 'Same flow-matching idea as my October chair proposal,\nnow guided by the points instead of starting from nothing', fontsize=18, color=GRAY)
    fig.savefig(f'anim/fr_flow/f{fi:04d}.png', facecolor=BG); plt.close(fig)

pal = 'anim/fr_flow/pal.png'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', 'anim/fr_flow/f%04d.png', '-vf', 'scale=1280:-1:flags=lanczos,palettegen=max_colors=160', pal], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', 'anim/fr_flow/f%04d.png', '-i', pal, '-lavfi', 'scale=1280:-1:flags=lanczos,paletteuse=dither=sierra2_4a', '-loop', '0', 'anim/meshflow_flow.gif'], check=True)
print(len(seq), 'frames', os.path.getsize('anim/meshflow_flow.gif'), 'vertices', nv, 'edges', len(E))
