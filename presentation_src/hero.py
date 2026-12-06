"""Hero video: 8 photos -> VGGT + TSDF points -> MeshFlow mesh (pencil pot, real pipeline outputs)."""
import os, sys, numpy as np, subprocess
from PIL import Image, ImageDraw, ImageFont
from render3d import load_scene, render_points, render_mesh, composite, orbit_cam

FB = '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'
FR = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
FSB = '/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf'
BG = np.array([10, 10, 15]) / 255.0
TEAL = (0, 199, 190); WHITE = (255, 255, 255); GRAY = (154, 154, 166); ORANGE = (255, 159, 10)
W, H = 1600, 900
FPS, DUR = 24, 14.0
NF = int(FPS * DUR)
VIEWS = ['000', '002', '004', '006', '009', '011', '013', '015']
photos = [Image.open(f'data/view_{v}.png').convert('RGB') for v in VIEWS]

P, C, mesh, gt = load_scene()
# depth cue: points get a slight darkening by distance later; random reveal order
rng = np.random.default_rng(0)
order = rng.permutation(len(P))
rank = np.empty(len(P), int); rank[order] = np.arange(len(P))

PANEL = 520
X = [30, 545, 1055]   # panel lefts
Y = 160

def sm(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

def depth_shade(P, C, angle):
    eye, R = orbit_cam(angle, 18, 3.35)
    d = np.linalg.norm(P - eye, axis=1)
    k = 1.0 - 0.45 * (d - d.min()) / (d.max() - d.min() + 1e-9)
    return C * k[:, None]

def text(d, xy, s, font, size, fill, anchor='la'):
    d.text(xy, s, font=ImageFont.truetype(font, size), fill=fill, anchor=anchor)

def frame(i):
    t = i / FPS
    ang = 25 + 360 * (i / NF)
    canvas = np.ones((H, W, 3)) * BG
    # --- panel 1: photos
    k = int(t / 0.375) % 8 if t < 3 else int(t / 0.9) % 8
    ph = np.asarray(photos[k].resize((440, 440), Image.LANCZOS)) / 255.0
    canvas[Y:Y + 440, X[0] + 40:X[0] + 480] = ph
    # --- panel 2: points
    rev = sm((t - 3.0) / 2.6)
    if rev > 0:
        mask = rank < int(rev * len(P))
        cols = depth_shade(P, C, ang)
        im = render_points(P, cols, ang, PANEL, PANEL, rad=1.25, radius=3.35, mask=mask)
        composite(canvas, im, X[1], Y - 40)
    # --- panel 3: mesh
    ma = sm((t - 6.0) / 1.6)
    if ma > 0:
        im = render_mesh(mesh, ang, PANEL, PANEL, wire=((0.0, 0.78, 0.75), 0.6), radius=3.35)
        im[..., 3] *= ma
        composite(canvas, im, X[2], Y - 40)
    img = Image.fromarray((np.clip(canvas, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    # thumbnails under the photo
    th = 51
    for j in range(8):
        tx = X[0] + 40 + j * (th + 4); ty = Y + 452
        seen = (t >= j * 0.375) if t < 3 else True
        if seen:
            img.paste(photos[j].resize((th, th)), (tx, ty))
            if j == k:
                d.rectangle([tx - 2, ty - 2, tx + th + 1, ty + th + 1], outline=TEAL, width=3)
        else:
            d.rectangle([tx, ty, tx + th, ty + th], outline=(51, 51, 80), width=1)
    # headings
    labels = [('8 photos', 'known focal length, 518 px'), ('200,000 points', 'VGGT + TSDF fusion'), ('982 vertices', 'MeshFlow (pretrained)')]
    on = [1.0, sm((t - 2.6) / 0.6), sm((t - 5.6) / 0.6)]
    for j, (a, b) in enumerate(labels):
        col = tuple(int(c * (0.25 + 0.75 * on[j])) for c in (WHITE if j < 2 else TEAL))
        text(d, (X[j] + PANEL // 2, 38), a, FB, 48, col, 'ma')
        text(d, (X[j] + PANEL // 2, 96), b, FR, 26, tuple(int(c * (0.25 + 0.75 * on[j])) for c in GRAY), 'ma')
    # arrows
    for j, s0 in enumerate([2.6, 5.6]):
        a = sm((t - s0) / 0.5)
        if a > 0:
            x0 = X[j] + PANEL + 2 if j == 0 else X[j] + PANEL - 6
            x1 = X[j + 1] - 4 if j == 0 else X[j + 1] + 6
            x0 = X[j] + PANEL - 34; x1 = X[j + 1] + 30
            yy = Y + 220
            colr = tuple(int(c * a) for c in ORANGE)
            d.line([(x0, yy), (x1 - 16, yy)], fill=colr, width=6)
            d.polygon([(x1, yy), (x1 - 22, yy - 14), (x1 - 22, yy + 14)], fill=colr)
    return img

if __name__ == '__main__':
    out = 'anim/fr_hero'; os.makedirs(out, exist_ok=True)
    a, b = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, NF)
    for i in range(a, b):
        p = f'{out}/f{i:04d}.png'
        if not os.path.exists(p):
            frame(i).save(p)
    print('done', a, b)
