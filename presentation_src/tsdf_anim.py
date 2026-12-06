"""2D explainer: TSDF fusion. Each camera gives a wavy (noisy) depth scan; the grid averages signed-distance votes;
the surface is where the vote changes sign. Toy numbers, computed live in this script."""
import os, numpy as np, subprocess
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.colors import LinearSegmentedColormap
plt.rcParams.update({'font.family': 'Inter', 'text.color': 'white'})
BG = '#0A0A0F'; CARD = '#1C1C2E'; TEAL = '#00C7BE'; INDIGO = '#5E5CE6'; ORANGE = '#FF9F0A'; RED = '#FF453A'; GRAY = '#9A9AA6'
CAMC = [TEAL, ORANGE, INDIGO, '#FF6FB5']

def r_of(th):
    return 1.0 + 0.16 * np.sin(3 * th + 0.4) + 0.06 * np.cos(5 * th)

def sdf(p):
    th = np.arctan2(p[..., 1], p[..., 0])
    return np.linalg.norm(p, axis=-1) - r_of(th)

CAMS = np.array([[0.0, 3.0], [2.8, -1.4], [-2.8, -1.4], [-2.2, 2.0]])
rng = np.random.default_rng(4)
NOISE = [(rng.uniform(0.05, 0.08), rng.uniform(5, 9), rng.uniform(0, 6)) for _ in CAMS]

def hit_depth(cam, dirs):
    t = np.full(len(dirs), 0.2); done = np.zeros(len(dirs), bool)
    for _ in range(400):
        d = sdf(cam + dirs * t[:, None])
        done |= (d < 1e-3) | (t > 9)
        t = np.where(done, t, t + 0.7 * np.maximum(d, 0.002))
        if done.all(): break
    return np.where(t > 9, 99.0, t)

N = 120
xs = np.linspace(-1.8, 1.8, N); X, Y = np.meshgrid(xs, xs); G = np.stack([X, Y], -1)
TR = 0.22
def cam_tsdf(k):
    cam = CAMS[k]; v = G - cam; dist = np.linalg.norm(v, axis=-1); dirs = (v / dist[..., None]).reshape(-1, 2)
    depth = hit_depth(cam, dirs).reshape(N, N)
    ang = np.arctan2(dirs[:, 1], dirs[:, 0]).reshape(N, N)
    a, f, ph = NOISE[k]
    meas = depth + a * np.sin(f * ang + ph)
    s = meas - dist
    valid = (s > -TR) & (depth < 9)
    return np.clip(s / TR, -1, 1), valid, meas, ang

per = [cam_tsdf(k) for k in range(len(CAMS))]
cmap = LinearSegmentedColormap.from_list('t', ['#FF9F0A', '#7A3E00', '#1C1C2E', '#0E4A57', '#00C7BE'])
th = np.linspace(0, 2 * np.pi, 400); TRUE = np.stack([r_of(th) * np.cos(th), r_of(th) * np.sin(th)], 1)

def fused(nc):
    num = np.zeros((N, N)); w = np.zeros((N, N))
    for k in range(nc):
        t, v, _, _ = per[k]; num += t * v; w += v
    return np.where(w > 0, num / np.maximum(w, 1), np.nan), w

def contour_err(F):
    fig = plt.figure(); cs = plt.contour(X, Y, np.ma.masked_invalid(F), levels=[0]); plt.close(fig)
    pts = np.concatenate([p for p in cs.allsegs[0]], 0) if cs.allsegs[0] else np.zeros((0, 2))
    if len(pts) == 0: return None
    return np.abs(sdf(pts)).mean()

def scan_points(k, nr=60):
    cam = CAMS[k]; c2o = -cam / np.linalg.norm(cam)
    base = np.arctan2(c2o[1], c2o[0])
    angs = base + np.linspace(-0.42, 0.42, nr)
    dirs = np.stack([np.cos(angs), np.sin(angs)], 1)
    depth = hit_depth(cam, dirs); a, f, ph = NOISE[k]
    meas = depth + a * np.sin(f * angs + ph)
    return cam + dirs * meas[:, None], cam + dirs * depth[:, None]

STEPS = []  # (cam index, phase, local t)
FPS = 12
seq = []
for k in range(4):
    for i in range(10): seq.append((k, 'rays', i / 9))
    for i in range(8): seq.append((k, 'grid', i / 7))
    for i in range(6 if k < 3 else 4): seq.append((k, 'hold', 1))
for i in range(30): seq.append((3, 'final', i / 29))

errs = [contour_err(fused(n)[0]) for n in range(1, 5)]
print('mean contour error per #cams', [round(e, 4) for e in errs])

os.makedirs('anim/fr_tsdf', exist_ok=True)
for fi, (k, ph, lt) in enumerate(seq):
    fig = plt.figure(figsize=(16, 7.2), dpi=100, facecolor=BG)
    ax = fig.add_axes([0.02, 0.04, 0.5, 0.92]); ax.set_facecolor(BG); ax.set_aspect('equal'); ax.axis('off')
    ax.set_xlim(-3.3, 3.3); ax.set_ylim(-2.2, 3.4)
    ncams = k + (1 if ph in ('grid', 'hold', 'final') else 0)
    F, w = fused(ncams) if ncams > 0 else (np.full((N, N), np.nan), None)
    if ph == 'grid' and k >= 0:
        Fprev = fused(k)[0] if k > 0 else np.full((N, N), np.nan)
        F = np.where(np.isnan(Fprev), np.where(lt > 0.5, F, np.nan), Fprev * (1 - lt) + np.nan_to_num(F) * lt)
    ax.imshow(np.ma.masked_invalid(F), extent=(-1.8, 1.8, -1.8, 1.8), origin='lower', cmap=cmap, vmin=-1, vmax=1, interpolation='nearest', alpha=0.95)
    # grid lines (coarse) to read as voxels
    for g in np.linspace(-1.8, 1.8, 25):
        ax.plot([g, g], [-1.8, 1.8], color='#333350', lw=0.4); ax.plot([-1.8, 1.8], [g, g], color='#333350', lw=0.4)
    ax.plot(TRUE[:, 0], TRUE[:, 1], color='white', lw=1.2, ls=(0, (3, 3)), alpha=0.55)
    if ncams > 0 and ph in ('hold', 'final', 'grid'):
        cs = ax.contour(X, Y, np.ma.masked_invalid(F), levels=[0], colors='white', linewidths=3.2)
    for j, c in enumerate(CAMS):
        on = j < ncams or (j == k and ph == 'rays')
        ax.add_patch(plt.Polygon([c + 0.22 * np.array(v) for v in [(-1, -0.7), (1, -0.7), (1, 0.7), (-1, 0.7)]], color=CAMC[j] if on else '#333350'))
        ax.text(c[0], c[1] + 0.42, f'cam {j + 1}', ha='center', fontsize=15, color=CAMC[j] if on else '#55556A', fontweight='bold')
    if ph == 'rays':
        meas, true = scan_points(k)
        n = int(len(meas) * lt)
        for p in meas[:n:3]:
            ax.plot([CAMS[k][0], p[0]], [CAMS[k][1], p[1]], color=CAMC[k], lw=0.7, alpha=0.35)
        ax.plot(meas[:n, 0], meas[:n, 1], 'o', color=CAMC[k], ms=4)
    # right side text
    tx = fig.add_axes([0.55, 0.0, 0.44, 1.0]); tx.axis('off'); tx.set_xlim(0, 1); tx.set_ylim(0, 1)
    tx.text(0, 0.9, 'TSDF fusion', fontsize=40, fontweight='bold', color='white')
    lines = [('Each camera gives one depth scan', 'slightly wrong, wavy'), ('Every grid cell stores a vote', 'in front of the surface (teal) or behind (orange)'),
             ('Average the votes over all cameras', 'the errors of different cameras cancel'), ('Surface = where the vote flips sign', 'marching cubes, then sample points on it')]
    stage = 0 if (k == 0 and ph == 'rays') else 1 if k == 0 else 2 if ph != 'final' else 3
    for i, (a, b) in enumerate(lines):
        y = 0.74 - i * 0.15; on = i <= stage
        tx.text(0, y, a, fontsize=24, fontweight='bold', color=('white' if on else '#3A3A50'))
        tx.text(0, y - 0.05, b, fontsize=18, color=(GRAY if on else '#3A3A50'))
    nshow = ncams
    if nshow > 0 and ph != 'rays':
        e = errs[nshow - 1] * 100 / 2.32
        tx.text(0, 0.08, f'{nshow} camera{"s" if nshow > 1 else ""}: surface error {e:.1f}% of object size', fontsize=22, color=TEAL, fontweight='bold')
    fig.savefig(f'anim/fr_tsdf/f{fi:04d}.png', facecolor=BG); plt.close(fig)

def to_gif(d, out, fps):
    pal = f'{d}/pal.png'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', f'{d}/f%04d.png', '-vf', 'scale=1280:-1:flags=lanczos,palettegen=max_colors=160', pal], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', f'{d}/f%04d.png', '-i', pal, '-lavfi', 'scale=1280:-1:flags=lanczos,paletteuse=dither=sierra2_4a', '-loop', '0', out], check=True)
to_gif('anim/fr_tsdf', 'anim/tsdf_fusion.gif', FPS)
print(len(seq), 'frames', os.path.getsize('anim/tsdf_fusion.gif'))
