// CSC 5991 final project deck: Photos to Mesh. Playbook style (dark, SF Pro, big text, click builds).
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const SK = '/root/.claude/skills/synced/ed94e5e2-9682-453d-be09-c9e0c23dfa3e_7c4dcce5-c572-4312-b1f5-2a70b14d2e5f/pptx/scripts/apply_theme.js';
const { applyTheme } = require(SK);
const SZ = JSON.parse(fs.readFileSync('sizes.json'));

const THEME = { name: 'Dark', headFontFace: 'SF Pro Display', bodyFontFace: 'SF Pro Text',
  colors: { dk1: '0A0A0F', lt1: 'FFFFFF', dk2: '1C1C2E', lt2: 'F2F2F7', accent1: '00C7BE', accent2: '5E5CE6',
            accent3: 'FF453A', accent4: 'FF9F0A', accent5: '32D74B', accent6: 'BF5AF2', hlink: '00C7BE', folHlink: '5E5CE6' } };
const TEAL = '00C7BE', IND = '5E5CE6', ORG = 'FF9F0A', BLUE = '3A9BDC', WHITE = 'FFFFFF', SOFT = 'D1D1DB', GRAY = '9A9AA6', CARD = '1C1C2E', LINE = '333350', BG = '0A0A0F';

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.author = 'Fahad Qaseem Khawar';
pres.title = 'Photos to Mesh: CSC 5991 Final Project';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.defineSlideMaster({ title: 'DARK', background: { color: BG }, objects: [],
  slideNumber: { x: 12.45, y: 7.02, w: 0.6, h: 0.3, color: '5A5A70', fontSize: 11, align: 'right' } });
pres.defineSlideMaster({ title: 'BLACK', background: { color: '000000' }, objects: [] });
const HEAD = '+mj-lt';

function text(s, t, o) { s.addText(t, { isTextBox: true, margin: 0, color: WHITE, valign: 'top', ...o }); }
function title(s, t, eyebrow) {
  if (eyebrow) text(s, eyebrow.toUpperCase(), { x: 0.6, y: 0.32, w: 12.1, h: 0.35, fontSize: 15, bold: true, color: TEAL, charSpacing: 3 });
  text(s, t, { x: 0.6, y: eyebrow ? 0.66 : 0.42, w: 12.1, h: 0.85, fontSize: 40, bold: true, fontFace: HEAD, valign: 'middle' });
}
function card(s, x, y, w, h, o = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: o.r || 0.12, fill: o.none ? { type: 'none' } : { color: o.fill || CARD },
    line: { color: o.line || o.fill || CARD, width: o.lw || 1, dashType: o.dash || 'solid' }, objectName: o.name });
}
function fit(iw, ih, bx, by, bw, bh) { const r = Math.min(bw / iw, bh / ih); return { x: bx + (bw - iw * r) / 2, y: by + (bh - ih * r) / 2, w: iw * r, h: ih * r }; }
function sz(p) { if (!SZ[p]) throw new Error('no size for ' + p); return SZ[p]; }
function img(s, p, bx, by, bw, bh, name) { const [iw, ih] = sz(p); const r = fit(iw, ih, bx, by, bw, bh); s.addImage({ path: p, ...r, objectName: name }); return r; }
// figure on a white rounded card; returns the placed image rect
function white(s, p, bx, by, bw, bh, pad = 0.12, name) {
  const [iw, ih] = sz(p); const r = fit(iw, ih, bx + pad, by + pad, bw - 2 * pad, bh - 2 * pad);
  card(s, r.x - pad, r.y - pad, r.w + 2 * pad, r.h + 2 * pad, { fill: WHITE, name: name ? name + '_card' : undefined, r: 0.1 });
  s.addImage({ path: p, ...r, objectName: name ? name + '_img' : undefined }); return r;
}
function onImg(r, iw, px) { const k = r.w / iw; return { x: r.x + px[0] * k, y: r.y + px[1] * k, w: (px[2] - px[0]) * k, h: (px[3] - px[1]) * k }; }
function hbox(s, r, color, name, n) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: r.x - 0.04, y: r.y - 0.04, w: r.w + 0.08, h: r.h + 0.08, rectRadius: 0.08,
    fill: { type: 'none' }, line: { color, width: 3.5 }, objectName: name + '_box' });
  if (n !== undefined) {
    s.addShape(pres.shapes.OVAL, { x: r.x - 0.24, y: r.y - 0.24, w: 0.44, h: 0.44, fill: { color }, line: { color }, objectName: name + '_badge' });
    text(s, String(n), { x: r.x - 0.24, y: r.y - 0.24, w: 0.44, h: 0.44, fontSize: 18, bold: true, color: BG, align: 'center', valign: 'middle', objectName: name + '_num' });
  }
}
function badge(s, x, y, d, n, color, name, fs = 22) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color }, line: { color }, objectName: name ? name + '_b' : undefined });
  text(s, String(n), { x, y, w: d, h: d, fontSize: fs, bold: true, color: BG, align: 'center', valign: 'middle', objectName: name ? name + '_n' : undefined });
}
function pill(s, x, y, w, h, label, o = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: h / 2, fill: o.fill ? { color: o.fill } : { type: 'none' },
    line: { color: o.line || o.fill || TEAL, width: 1.5 }, objectName: o.name ? o.name + '_p' : undefined });
  text(s, label, { x, y, w, h, fontSize: o.fs || 18, bold: true, color: o.color || (o.fill ? BG : (o.line || TEAL)), align: 'center', valign: 'middle', objectName: o.name ? o.name + '_t' : undefined });
}
function arrow(s, x1, y1, x2, y2, color = ORG, name, w = 3) {
  s.addShape(pres.shapes.LINE, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color, width: w, endArrowType: 'triangle' }, objectName: name });
}
function stat(s, x, y, w, h, big, cap, color, name, o = {}) {
  card(s, x, y, w, h, { name: name + '_c', line: o.outline ? color : undefined, lw: o.outline ? 2 : 1 });
  text(s, big, { x: x + 0.25, y: y + 0.12, w: w - 0.4, h: o.bh || 0.75, fontSize: o.bfs || 40, bold: true, color, fontFace: HEAD, valign: 'middle', objectName: name + '_big' });
  text(s, cap, { x: x + 0.25, y: y + 0.12 + (o.bh || 0.75), w: w - 0.4, h: h - 0.24 - (o.bh || 0.75), fontSize: o.cfs || 18, color: SOFT, objectName: name + '_cap' });
}
function credit(s, t) { text(s, t, { x: 0.6, y: 7.0, w: 11.6, h: 0.3, fontSize: 12, color: '6E6E80', valign: 'middle' }); }
function notes(s, lines) { s.addNotes(lines.join('\n')); }
let SEC = '';
function slide(master = 'DARK') { return pres.addSlide({ masterName: master, sectionTitle: SEC }); }
function section(t) { SEC = t; pres.addSection({ title: t }); }
const b64 = (p, mime) => `${mime};base64,` + fs.readFileSync(p).toString('base64');

// ---------------------------------------------------------------- OPENING
section('Opening and demo');
{ // 1 Cover
  const s = slide();
  text(s, 'CSC 5991  ·  FINAL PROJECT', { x: 0.6, y: 1.0, w: 6, h: 0.35, fontSize: 16, bold: true, color: TEAL, charSpacing: 3 });
  text(s, 'Photos to Mesh', { x: 0.6, y: 1.45, w: 6.2, h: 1.2, fontSize: 58, bold: true, fontFace: HEAD, valign: 'middle' });
  text(s, 'A few photos in, a clean 3D mesh out, using pretrained models', { x: 0.6, y: 2.85, w: 5.8, h: 1.1, fontSize: 26, color: SOFT });
  pill(s, 0.6, 4.35, 1.45, 0.5, 'VGGT', { line: TEAL });
  pill(s, 2.2, 4.35, 2.15, 0.5, 'TSDF fusion', { line: TEAL });
  pill(s, 4.5, 4.35, 1.9, 0.5, 'MeshFlow', { line: TEAL });
  text(s, 'Fahad Qaseem Khawar', { x: 0.6, y: 5.55, w: 6, h: 0.45, fontSize: 24, bold: true });
  text(s, 'AI for AR/VR  ·  Prof. Zhizhong Han', { x: 0.6, y: 6.05, w: 6, h: 0.35, fontSize: 18, color: GRAY });
  text(s, 'Wayne State University  ·  December 9, 2026', { x: 0.6, y: 6.42, w: 6, h: 0.35, fontSize: 18, color: GRAY });
  img(s, 'anim/cover_split.png', 6.75, 0.45, 6.3, 6.3);
  text(s, '200,000 points', { x: 6.75, y: 6.78, w: 3.15, h: 0.35, fontSize: 16, color: GRAY, align: 'center' });
  text(s, 'MeshFlow mesh', { x: 9.9, y: 6.78, w: 3.15, h: 0.35, fontSize: 16, color: TEAL, align: 'center' });
  notes(s, [
    'TIME: 0:00 to 0:30',
    'SAY: "Hi everyone. My project is Photos to Mesh: you take a few photos of an object, and you get back a clean 3D mesh. The left half of this picture is the point cloud my pipeline builds, the right half is the mesh it ends with. Everything here runs on pretrained models, on my laptop. Let me show you first, then explain. I have also just started the whole pipeline running on this laptop; we will look at the result live in a few minutes."',
    'BEFORE YOU SAY ANYTHING: in Terminal (class repo folder) run ./demo/live_demo.sh, then switch to PowerPoint. It finishes in about 2 minutes and waits for Enter until the live demo slide.',
    'NOTE: I am the 4th presenter on Dec 9 (Granola, Nov 30 class).',
  ]);
}
{ // 2 Hero video
  const s = slide('BLACK');
  s.addMedia({ type: 'video', path: 'anim/hero.mp4', cover: b64('anim/hero_poster.jpg', 'image/jpeg'), x: 0, y: 0, w: 13.333, h: 7.5 });
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 6.0, w: 13.333, h: 1.5, fill: { color: '000000', transparency: 30 }, line: { type: 'none' } });
  text(s, '8 photos in, a mesh out, in under 2 minutes on a laptop', { x: 0.6, y: 6.18, w: 12.1, h: 0.6, fontSize: 28, bold: true, valign: 'middle' });
  text(s, 'Real pipeline outputs on the pencil pot (Thingi10K). Frames rendered with a Python renderer prepared with AI assistance.', { x: 0.6, y: 6.88, w: 12.1, h: 0.35, fontSize: 13, color: GRAY });
  notes(s, [
    'TIME: 0:30 to 1:15',
    '[CLICK] the video to play it (14 seconds).',
    'SAY: "On the left, eight photos of a pencil pot. In the middle, the point cloud: about 200,000 points that come out of VGGT and a fusion step. On the right, the mesh: 982 vertices, made by a pretrained model called MeshFlow. All three panels are real outputs of the pipeline, not mockups. Per object it takes about 25 seconds for VGGT, 20 for fusion and 50 for MeshFlow on a MacBook."',
    'NUMBERS SOURCE: 982 vertices and 200k points: pencilpot_299291_tex_v3 outputs (repo). Times: Zhong deck Nov 16 R3, backup slide 14.',
    'CAREFUL: the photos use a known focal length; the cameras themselves are predicted by VGGT.',
    'SETUP BEFORE CLASS: play the video once in PowerPoint so it is cached.',
  ]);
}
{ // 4 Where I started
  const s = slide();
  title(s, 'From my October proposal to this project', 'Where I started');
  card(s, 0.6, 1.75, 3.9, 4.95);
  text(s, 'OCTOBER 19', { x: 0.85, y: 1.92, w: 3.4, h: 0.3, fontSize: 15, bold: true, color: GRAY, charSpacing: 2 });
  text(s, 'Generate a chair from noise', { x: 0.85, y: 2.25, w: 3.45, h: 0.85, fontSize: 25, bold: true });
  img(s, 'anim/flow_crop.png', 0.85, 3.15, 3.4, 2.65);
  text(s, 'Train a flow model myself', { x: 0.85, y: 6.0, w: 3.4, h: 0.45, fontSize: 20, color: GRAY });
  text(s, "Prof. Han's risks", { x: 4.8, y: 1.85, w: 3.8, h: 0.5, fontSize: 26, bold: true, color: ORG, objectName: 'a1_rh' });
  const risks = [['1', 'Only coarse shapes: no armrests'], ['2', 'Training too slow for free Colab']];
  risks.forEach(([n, t], i) => {
    const y = 2.55 + i * 1.25;
    card(s, 4.8, y, 3.8, 1.05, { name: `a1_r${i}c` });
    badge(s, 5.0, y + 0.28, 0.5, n, ORG, `a1_r${i}`, 18);
    text(s, t, { x: 5.65, y, w: 2.85, h: 1.05, fontSize: 20, bold: true, valign: 'middle', objectName: `a1_r${i}t` });
  });
  card(s, 4.8, 5.1, 3.8, 1.6, { none: true, line: TEAL, lw: 2, name: 'a1_adv' });
  text(s, 'Advice: use released pretrained weights', { x: 5.0, y: 5.1, w: 3.45, h: 1.6, fontSize: 22, bold: true, color: TEAL, valign: 'middle', objectName: 'a1_advt' });
  card(s, 8.85, 1.75, 3.88, 4.95, { line: TEAL, lw: 2, name: 'a2_now' });
  text(s, 'NOW', { x: 9.1, y: 1.92, w: 3.4, h: 0.3, fontSize: 15, bold: true, color: TEAL, charSpacing: 2, objectName: 'a2_nowe' });
  text(s, 'Rebuild a real object from photos', { x: 9.1, y: 2.25, w: 3.45, h: 0.85, fontSize: 25, bold: true, objectName: 'a2_nowt' });
  img(s, 'anim/th_mesh.png', 9.1, 3.15, 3.4, 2.65, 'a2_nowi');
  text(s, 'Pretrained models only', { x: 9.1, y: 6.0, w: 3.45, h: 0.45, fontSize: 20, color: TEAL, objectName: 'a2_nowc' });
  notes(s, [
    'TIME: 1:15 to 2:15',
    'SAY: "In October I proposed generating chairs from noise with a flow model I would train myself."',
    '[CLICK] "You pointed out two risks: a flow model trained like that only makes coarse shapes, no armrests, and training is far too slow for free Colab. Your advice was to use released pretrained weights."',
    '[CLICK] "So I kept the core idea, flow matching, but used it the way you suggested: pretrained models only. And instead of generating a random chair, I rebuild a real object from photos, which is the reconstruction part of this course."',
    'NUMBERS SOURCE: Granola, Oct 19 class (project proposals): the two risks and the pretrained-weights advice.',
    'IF ASKED: "Why change the project?" Same flow-matching idea, but now it is measurable against a true shape, and it follows your advice to avoid training from scratch.',
  ]);
}
// ---------------------------------------------------------------- CONTEXT
section('Context');
{ // 5 Course connection
  const s = slide();
  title(s, 'Built from the ideas of this course', 'Course connection');
  const tiles = [['Depth', 'VGGT predicts depth and cameras', 'class talk, Nov 16'], ['SDF', 'TSDF fusion merges all views', 'signed distance fields'],
                 ['3DGS', 'Gaussians fill holes, per object', 'my paper talk, Oct 14'], ['Voxels', 'MeshFlow reads a 32³ grid', 'voxel grids']];
  tiles.forEach(([a, b, c], i) => {
    const x = 0.6 + i * 3.08, n = `a${i + 1}_tile${i}`;
    card(s, x, 1.85, 2.85, 2.75, { line: TEAL, lw: 2, name: n + 'c' });
    text(s, a, { x: x + 0.25, y: 2.0, w: 2.4, h: 0.65, fontSize: 34, bold: true, color: TEAL, fontFace: HEAD, objectName: n + 'a' });
    text(s, b, { x: x + 0.25, y: 2.7, w: 2.4, h: 1.15, fontSize: 20, bold: true, objectName: n + 'b' });
    text(s, c, { x: x + 0.25, y: 3.98, w: 2.4, h: 0.4, fontSize: 16, color: GRAY, objectName: n + 'c2' });
  });
  const P = [['Scene reconstruction', TEAL], ['User tracking', null], ['Rendering', null]];
  P.forEach(([t, f], i) => {
    const x = 0.6 + i * 4.2;
    pill(s, x, 5.25, 3.5, 0.75, t, f ? { fill: TEAL, fs: 22, name: `a5_pp${i}` } : { line: LINE, color: GRAY, fs: 22, name: `a5_pp${i}` });
    if (i < 2) arrow(s, x + 3.58, 5.625, x + 4.12, 5.625, GRAY, `a5_ar${i}`, 2.5);
  });
  text(s, 'The course pipeline: my project is the reconstruction step', { x: 0.6, y: 6.2, w: 12.1, h: 0.4, fontSize: 18, color: GRAY, objectName: 'a5_cap' });
  notes(s, [
    'TIME: 2:15 to 3:15',
    'SAY: "Almost every part of this project is something we covered."',
    '[CLICK] "Depth: VGGT, which we saw in class on November 16, gives a depth map and a camera for each photo."',
    '[CLICK] "SDF: I merge the depth maps with a truncated signed distance field, the classic TSDF fusion."',
    '[CLICK] "3DGS: the paper I presented on October 14. I use it per object to fill holes."',
    '[CLICK] "Voxels: MeshFlow, the mesh model, reads the points on a 32 cubed voxel grid."',
    '[CLICK] "And in the course pipeline of reconstruction, tracking, rendering, this project is the reconstruction step: it produces the explicit 3D model that tracking and rendering then use."',
    'IF ASKED: "Explicit or implicit?" TSDF is implicit (a distance value per voxel). The points, the Gaussians and the final mesh are explicit.',
  ]);
}
{ // 6 Input and output
  const s = slide();
  title(s, 'What goes in, what comes out', 'Input and output');
  text(s, 'IN', { x: 0.6, y: 1.75, w: 2, h: 0.35, fontSize: 18, bold: true, color: TEAL, charSpacing: 3 });
  img(s, 'anim/photos_grid.png', 0.6, 2.2, 5.7, 2.8);
  text(s, '8 photos (518 px) plus the focal length', { x: 0.6, y: 5.3, w: 5.7, h: 0.5, fontSize: 22, bold: true });
  arrow(s, 6.55, 3.6, 7.35, 3.6, ORG, undefined, 5);
  text(s, 'OUT', { x: 7.7, y: 1.75, w: 2, h: 0.35, fontSize: 18, bold: true, color: TEAL, charSpacing: 3 });
  img(s, 'anim/th_mesh.png', 7.7, 2.1, 3.0, 3.0);
  text(s, 'A triangle mesh, ~1,000 vertices', { x: 7.7, y: 5.3, w: 5.03, h: 0.5, fontSize: 22, bold: true });
  const chips = ['Explicit output', 'No camera poses', 'No depth sensor', 'No training'];
  chips.forEach((c, i) => pill(s, 0.6 + i * 3.08, 6.15, 2.85, 0.6, c, { line: i === 0 ? TEAL : GRAY, color: i === 0 ? TEAL : SOFT, fs: 19, name: 'a1_ch' + i }));
  notes(s, [
    'TIME: 3:15 to 4:00',
    'SAY: "The input is just eight photos and the camera\'s focal length. The output is a triangle mesh, vertices and faces, about a thousand vertices. That is an explicit format any AR or VR engine can load directly."',
    '[CLICK] "What I do not need: no camera poses, VGGT predicts them; no depth sensor; and no training of my own for the big models."',
    'IF ASKED: "Do training and test inputs match?" VGGT was trained on real and synthetic photos; my test photos are synthetic renders, which it handles well. MeshFlow was trained on clean points from artist meshes, but at test time it gets my noisy reconstructed points. That mismatch is exactly the gap between 6.24 and the 2.93 ceiling on the MeshFlow slide.',
    'IF ASKED: "Why give it the focal length?" VGGT\'s own focal estimate is 4 to 11% short on these photos, which bends the geometry. A phone stores its focal length in the photo metadata, so this is a fair input.',
  ]);
}
// ---------------------------------------------------------------- METHOD
section('Method');
{ // 7 Architecture
  const s = slide();
  title(s, 'Four stages, two of them pretrained', 'Architecture');
  const C = [
    ['VGGT', 'pretrained, 1.2B', TEAL, 'anim/th_photo.png', 'depth + camera for each photo', '~25 s'],
    ['TSDF fusion', 'classical', GRAY, 'anim/th_points.png', '1M surface points', '~20 s'],
    ['3DGS fill', 'optional', ORG, null, 'extra points in the holes', ''],
    ['MeshFlow', 'pretrained', TEAL, 'anim/th_mesh.png', 'mesh, about 1k vertices', '~50 s'],
  ];
  C.forEach(([nm, tag, tc, im, out, t], i) => {
    const x = 0.6 + i * 3.11, y = 1.8, w = 2.75, h = 4.7;
    card(s, x, y, w, h, i === 2 ? { line: ORG, lw: 1.5, dash: 'dash' } : {});
    badge(s, x + 0.2, y + 0.2, 0.5, i + 1, tc === GRAY ? SOFT : tc, undefined, 18);
    text(s, tag, { x: x + 0.82, y: y + 0.2, w: w - 0.95, h: 0.5, fontSize: 15, bold: true, color: tc, valign: 'middle' });
    text(s, nm, { x: x + 0.2, y: y + 0.8, w: w - 0.3, h: 0.5, fontSize: 24, bold: true, valign: 'middle' });
    if (im) img(s, im, x + 0.25, y + 1.42, w - 0.5, 1.9);
    else text(s, 'Gaussians fit to the photos (7,000 steps); keep samples that land in holes', { x: x + 0.25, y: y + 1.45, w: w - 0.5, h: 1.85, fontSize: 17, color: SOFT, valign: 'middle' });
    text(s, out, { x: x + 0.2, y: y + 3.45, w: w - 0.4, h: 0.7, fontSize: 19, bold: true });
    if (t) text(s, t, { x: x + 0.2, y: y + 4.15, w: w - 0.4, h: 0.35, fontSize: 18, bold: true, color: TEAL });
    if (i < 3) arrow(s, x + w + 0.04, y + 2.3, x + 3.07, y + 2.3, ORG, undefined, 3);
    const hl = i < 3 ? `a${i + 1}x${i + 2}_hl${i}` : `a4_hl${i}`;
    hbox(s, { x, y, w, h }, TEAL, hl);
  });
  text(s, 'Times per object on a MacBook M4 Pro, 24 GB', { x: 0.6, y: 6.62, w: 8, h: 0.35, fontSize: 16, color: GRAY });
  notes(s, [
    'TIME: 4:00 to 5:30',
    'SAY: "Here is the whole pipeline. Four stages."',
    '[CLICK] "One: VGGT, pretrained, 1.2 billion parameters. From the photos it predicts a depth map and a camera for each one. About 25 seconds."',
    '[CLICK] "Two: TSDF fusion, a classical method. It merges all depth maps into one surface and I sample a million points from it. About 20 seconds. Next slide shows how."',
    '[CLICK] "Three, optional: 3D Gaussian Splatting, per object. I fit Gaussians to the same photos and keep samples that land where the fusion left holes. I will come back to whether this is a good idea."',
    '[CLICK] "Four: MeshFlow, a pretrained mesh generator from CVPR 2026. It takes the points and outputs the mesh directly. About 50 seconds."',
    'WHITEBOARD (if asked about the data flow): photos -> (depth D_i, camera K, R_i, t_i) -> TSDF voxel grid -> 1M points -> 4,096 points -> mesh (V, F).',
    'NUMBERS SOURCE: VGGT 1.2B: class notes Nov 16. Times: Zhong deck Nov 16 R3 backup slide 14. 3DGS settings: Zhong deck Nov 20 R1 backup slide 13 (msplat, 7,000 iterations, init 100k TSDF points).',
    'IF ASKED: "Where is marching cubes?" Only inside stage 2, to get points from the TSDF. The final mesh is generated directly by MeshFlow; no marching cubes and no simplification on the output.',
  ]);
}
{ // 8 TSDF GIF
  const s = slide();
  title(s, 'Every camera votes on where the surface is', 'Stage 2  ·  TSDF fusion');
  img(s, 'anim/tsdf_fusion.gif', 0.6, 1.65, 12.1, 5.3);
  credit(s, '2D toy animation (4 cameras, noisy depth), prepared with AI assistance. Real settings: voxel 0.5% of object size, truncation 6 voxels.');
  notes(s, [
    'TIME: 5:30 to 6:30',
    'SAY: "This is a 2D toy version of fusion. Each camera has a noisy depth map. For every cell of a grid, the camera votes: teal if the cell is in front of the surface it saw, orange if it is behind. The surface is where the votes cross zero, the white line."',
    'SAY: "With one camera, the error is 1.7% of the object size. Add cameras and the votes average out the noise: with four it drops to 1.0%. That averaging is why fusion beats VGGT\'s raw points, as you will see in the results."',
    'WHITEBOARD: per voxel x, sdf_i(x) = depth_i(pixel) - distance along the ray; truncate to [-tau, tau]; average over cameras: F(x) = sum_i w_i sdf_i(x) / sum_i w_i; surface = {F = 0}.',
    'NUMBERS SOURCE: the 1.7% to 1.0% numbers are from the toy animation, not from the real data. Real settings: Zhong deck Nov 20 R1 backup slide 13.',
    'IF ASKED: "What do you lose?" Thin parts seen by only one camera get averaged away; recall drops from 0.74 to 0.68 on all 12 test shapes (Nov 20 deck, slide 3).',
  ]);
}
{ // 9 MeshFlow GIF
  const s = slide();
  title(s, 'From points to a mesh, no marching cubes', 'Stage 4  ·  MeshFlow (CVPR 2026)');
  img(s, 'anim/meshflow_flow.gif', 0.6, 1.65, 12.1, 5.3);
  credit(s, '2D toy animation of the released MeshFlow checkpoint (4,096 points, 32³ grid, 28 flow steps), prepared with AI assistance.');
  notes(s, [
    'TIME: 6:30 to 7:30',
    'SAY: "Stage four, MeshFlow, as a 2D toy."',
    'SAY: "One: it keeps only 4,096 random points of my cloud. Two: it snaps them onto a 32 by 32 by 32 voxel grid; anything finer than one cell is lost. Three: tokens start as random noise and flow along straight paths to vertex positions in 28 steps. That is flow matching, the same idea as my October proposal, but now guided by the points. Four: tokens the model marks as unused disappear, and edges connect the vertices into faces."',
    'IF ASKED: "Classification or regression?" Flow matching is regression: the network predicts a velocity that moves each token toward its target. It is a generative model, so the same points can give slightly different meshes with a different seed; I fix the seed.',
    'IF ASKED: "Why not marching cubes on the TSDF?" Marching cubes gives a dense, noisy mesh with very many small triangles. MeshFlow gives a compact, artist-like mesh of about a thousand vertices.',
    'CAREFUL: these are the settings of the public release, not of the paper (paper: 32,768 points and an encoder). See backup B3.',
  ]);
}
section('Live demo');
{ // Live demo of my own pipeline
  const s = slide();
  title(s, 'Live: the full pipeline on this laptop', 'Live demo');
  card(s, 0.6, 1.75, 6.2, 4.6, { fill: '111118', line: LINE });
  [['FF5F57', 0], ['FEBC2E', 1], ['28C840', 2]].forEach(([c, i]) => s.addShape(pres.shapes.OVAL, { x: 0.85 + i * 0.3, y: 1.95, w: 0.17, h: 0.17, fill: { color: c }, line: { color: c } }));
  const T = [['$ ./demo/live_demo.sh', WHITE], ['', GRAY], ['== 1/3  VGGT + TSDF fusion', TEAL], ['   8 photos -> 1,000,000 points', GRAY], ['== 2/3  align (for the score)', TEAL],
             ['== 3/3  MeshFlow', TEAL], ['   points -> 982-vertex mesh', GRAY], ['', GRAY], ['== DONE in about 2 minutes', ORG]];
  text(s, T.map(([t, c], i) => ({ text: t || ' ', options: { color: c, breakLine: i < T.length - 1 } })), { x: 0.9, y: 2.35, w: 5.7, h: 3.85, fontSize: 19, fontFace: 'Menlo', lineSpacingMultiple: 1.1 });
  const steps = ['Started when my talk began', 'Same code and settings as every number here', 'Rotate the points and the mesh'];
  steps.forEach((t, i) => {
    const y = 1.85 + i * 1.35;
    badge(s, 7.2, y, 0.72, i + 1, TEAL, `a${i + 1}_ld${i}`, 26);
    text(s, t, { x: 8.15, y: y - 0.12, w: 4.6, h: 0.95, fontSize: 25, bold: true, valign: 'middle', objectName: `a${i + 1}_ld${i}_t` });
  });
  card(s, 7.2, 5.55, 5.5, 0.8, { none: true, line: ORG, lw: 2, name: 'a4_ldn' });
  text(s, 'No GPU server: a MacBook M4 Pro', { x: 7.45, y: 5.55, w: 5.1, h: 0.8, fontSize: 21, color: WHITE, valign: 'middle', objectName: 'a4_ldt' });
  credit(s, 'Code: github.com/fahadqaseem/csc5991-photos-to-mesh (demo/live_demo.sh)');
  notes(s, [
    'TIME: 7:30 to 9:15',
    'SAY: "Now the live demo. Remember the command I started before my first slide? That was this whole pipeline, running on this laptop."',
    '[CLICK] "It started when I began talking: VGGT and fusion, then MeshFlow."',
    '[CLICK] "It is the same code and the same settings as every number in this talk."',
    '[CLICK] Cmd+Tab to Terminal, press Enter. The viewer opens: fused points on the left, the mesh on the right, spinning. "Here are the million fused points, and here is the 982-vertex mesh MeshFlow made from them." Drag to rotate, scroll to zoom, Space pauses the spin. Point at the clean outline and at the coarse spots (the 32 cubed grid). Press Q to close, Cmd+Tab back to PowerPoint.',
    '[CLICK] "And it needs no GPU server, just this MacBook. About 2 minutes per object."',
    'SETUP BEFORE CLASS: open Terminal in the class repo folder (Final presentation/csc5991-photos-to-mesh). Right before slide 1, run ./demo/live_demo.sh and switch to PowerPoint. It runs about 2 minutes and then waits for Enter. Do not press Enter until this slide.',
    'BACKUP: if the run failed or is still going, run ./demo/live_demo.sh show (opens the precomputed result instantly). If the viewer itself fails, go back to the video on slide 2.',
    'REHEARSE TONIGHT: run it once with PowerPoint open and play the slide 2 video while it runs, to check nothing stutters. If it does, start the script during slide 3 instead (it still finishes by this slide).',
  ]);
}
// ---------------------------------------------------------------- DATA AND TRAINING
section('Dataset and training');
{ // 10 Dataset
  const s = slide();
  title(s, '19 known shapes: every error is measured', 'Dataset');
  white(s, 'anim/gt_grid.png', 0.6, 1.7, 12.1, 3.75, 0.1);
  text(s, 'The 12 test shapes (Thingi10K), never used for tuning', { x: 0.6, y: 5.42, w: 12.1, h: 0.35, fontSize: 17, color: GRAY });
  const S = [['19', 'shapes, Thingi10K'], ['7 + 12', 'dev and test'], ['8', 'views, 518 px'], ['×100', 'Chamfer metric']];
  S.forEach(([a, b], i) => {
    const x = 0.6 + i * 3.08, n = `a${i + 1}_ds${i}`;
    card(s, x, 5.92, 2.85, 0.98, { name: n + 'c' });
    text(s, a, { x: x + 0.2, y: 5.92, w: 1.3, h: 0.98, fontSize: 30, bold: true, color: TEAL, fontFace: HEAD, valign: 'middle', objectName: n + 'a' });
    text(s, b, { x: x + 1.5, y: 5.92, w: 1.3, h: 0.98, fontSize: 16, color: SOFT, valign: 'middle', objectName: n + 'b' });
  });
  notes(s, [
    'TIME: 9:15 to 10:00',
    'SAY: "For data I use shapes where I know the true geometry, so every error is a number, not an opinion. These are the 12 test shapes from Thingi10K."',
    '[CLICK] "19 shapes in total."',
    '[CLICK] "7 for development and 12 for testing. I never tuned anything on the 12 test shapes; one more shape, the pencil pot from the video, is only for tuning."',
    '[CLICK] "Each shape is rendered from 8 views on two rings, at 518 pixels, with a texture so VGGT has something to match."',
    '[CLICK] "I score with MeshFlow\'s own protocol: Chamfer distance times 100 on 5,000 samples, with the shape scaled to a unit box. Lower is better. I also report recall, F1 and the share of outlier points."',
    'NUMBERS SOURCE: Zhong deck Nov 16 R3 backup slide 14; eval_protocol.md. Outliers = points more than 2% of the object size from the true surface. Recall = share of the true surface within 2% of a point.',
    'IF ASKED: "Why synthetic renders, not real photos?" Real photos have no exact ground truth. Renders let me measure every change; real photos are the next step.',
    'IF ASKED: "How do you align the reconstruction to the truth?" A similarity fit (Umeyama) between predicted and true camera centres. No ICP, so the geometry error is not hidden by the alignment.',
  ]);
}
{ // 11 Training strategy
  const s = slide();
  title(s, 'Reuse big models, optimize only small parts', 'Training strategy');
  const cols = [
    ['GENERALIZE', TEAL, 'Frozen, used as-is', ['VGGT: 1.2B parameters, trained on 64 A100s for 9 days', 'MeshFlow: released checkpoint, no training code']],
    ['OVERFIT', ORG, 'Fit per object', ['3DGS on the 8 photos, 7,000 steps, started from TSDF points', 'The only training I run']],
    ['TUNE', IND, 'Pick settings on dev shapes', ['TSDF voxel size and truncation, camera rig', 'Test shapes never touched']],
  ];
  cols.forEach(([tag, c, h, body], i) => {
    const x = 0.6 + i * 4.1, n = `a${i + 1}_col${i}`;
    card(s, x, 1.8, 3.9, 4.1, { name: n + 'c' });
    pill(s, x + 0.25, 2.05, 2.1, 0.45, tag, { fill: c, fs: 15, name: n + 'p' });
    text(s, h, { x: x + 0.25, y: 2.7, w: 3.45, h: 0.9, fontSize: 26, bold: true, fontFace: HEAD, objectName: n + 'h' });
    text(s, body.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < body.length - 1, paraSpaceAfter: 10 } })),
      { x: x + 0.25, y: 3.65, w: 3.45, h: 2.1, fontSize: 19, color: SOFT, objectName: n + 'b' });
  });
  card(s, 0.6, 6.1, 12.1, 0.8, { none: true, line: TEAL, lw: 2, name: 'a4_ban' });
  text(s, 'Hybrid, as in class on Nov 30: feed-forward start, then per-object fitting', { x: 0.85, y: 6.1, w: 11.7, h: 0.8, fontSize: 21, bold: true, valign: 'middle', objectName: 'a4_bant' });
  notes(s, [
    'TIME: 10:00 to 11:15',
    'SAY: "My training strategy is mostly not training."',
    '[CLICK] "The two big models are frozen. VGGT has 1.2 billion parameters and took 64 A100 GPUs for nine days; I could never retrain that. MeshFlow\'s authors released a checkpoint but no training code. So both are used exactly as released."',
    '[CLICK] "The one thing I do optimize is 3D Gaussian Splatting, per object: 7,000 steps on the same 8 photos, started from the fused points. That is the overfitting style from the original 3DGS paper."',
    '[CLICK] "And the classical parts, like the TSDF voxel size and the camera rig, I tuned only on the development shapes. The 12 test shapes were never used for any decision."',
    '[CLICK] "This matches the hybrid strategy you described on November 30: use a generalizing network for a fast start, then refine per scene."',
    'NUMBERS SOURCE: VGGT 1.2B, 17 datasets, 64 A100 x 9 days: class notes Nov 16. MeshFlow release: Zhong deck Nov 20 R1 slide 10 (896M-parameter DiT, no training code). 3DGS: Nov 20 R1 backup slide 13. TSDF: voxel 0.5% of object size, truncation 6 voxels.',
    'IF ASKED: "Did you fine-tune anything?" No. Fine-tuning MeshFlow would need its training code and data (the paper used about 600k proprietary artist meshes).',
  ]);
}
// ---------------------------------------------------------------- ISSUES
section('Issues and solutions');
const barOpts = (h) => ({
  barDir: 'col', showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: WHITE, dataLabelFontSize: 22, dataLabelFontBold: true,
  dataLabelFormatCode: '0.00', dataLabelFontFace: '+mn-lt', catAxisLabelColor: SOFT, catAxisLabelFontSize: 15, catAxisLabelFontFace: '+mn-lt',
  valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 9.5, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLineShow: false, showLegend: false, showTitle: true, titleColor: GRAY, titleFontSize: 15, titleFontFace: '+mn-lt', barGapWidthPct: 55,
});
{ // 12 Issue 1
  const s = slide();
  title(s, "VGGT's own 3D points are noisy", 'Issue 1');
  s.addChart(pres.charts.BAR, [{ name: 'Chamfer', labels: ['VGGT point map', 'Depth maps + known focal', 'TSDF fusion'], values: [8.12, 6.07, 5.58] }],
    { x: 0.6, y: 1.7, w: 7.4, h: 5.1, chartColors: [IND, BLUE, TEAL], title: 'Point Chamfer ×100, 12 test shapes (lower is better)', ...barOpts() });
  stat(s, 8.4, 1.8, 4.3, 1.55, '4 to 11%', "VGGT's focal length is too short", ORG, 'a1_s1');
  stat(s, 8.4, 3.55, 4.3, 1.55, 'Fix', 'use the known focal, then fuse all views', TEAL, 'a2_s2');
  stat(s, 8.4, 5.3, 4.3, 1.5, '56% → 24%', 'outlier points (more than 2% off)', TEAL, 'a3_s3', { outline: true });
  notes(s, [
    'TIME: 11:15 to 12:30',
    'SAY: "Now the issues I hit, and what fixed them. Issue one: VGGT\'s own point map is noisy. On the 12 test shapes its Chamfer error is 8.12."',
    '[CLICK] "Why? VGGT also guesses the focal length, and on these photos its guess is 4 to 11% too short, which stretches the geometry."',
    '[CLICK] "Fix: take VGGT\'s depth maps instead, and turn them into 3D with the known focal length. That alone goes to 6.07. Then fuse all the views with TSDF: 5.58."',
    '[CLICK] "And the share of outlier points drops from 56% to 24%. Fusion wins on all 12 of 12 test shapes."',
    'NUMBERS SOURCE: Zhong deck Nov 20 R1 slide 3 (1M points each): 8.12 / 6.07 / 5.58 Chamfer; outliers 56% / 31% / 24%; focal 4 to 11% short.',
    'CAREFUL: all three rows use the same 8 views and 1M points. The 5.29 result on the results slide uses 12 views.',
    'IF ASKED: "Does fusion lose anything?" Yes: thin parts seen by one camera only. Recall goes 0.74 to 0.68. Better camera placement wins it back (slide 15).',
  ]);
}
{ // 13 Issue 2
  const s = slide();
  title(s, 'Holes where no camera looks', 'Issue 2');
  const r = white(s, 'anim/regions_row.png', 0.6, 1.7, 7.3, 3.0, 0.1);
  text(s, 'Purple: surface no photo sees (16% of this cup, mostly its underside)', { x: 0.6, y: r.y + r.h + 0.22, w: 7.3, h: 0.7, fontSize: 18, color: GRAY });
  text(s, 'Try: fill holes with 3DGS', { x: 8.3, y: 1.75, w: 4.45, h: 0.55, fontSize: 26, bold: true, objectName: 'a1_try' });
  stat(s, 8.3, 2.4, 4.4, 1.45, '0.68 → 0.83', 'recall: more true surface reached', TEAL, 'a2_rc', { bfs: 36, bh: 0.65, cfs: 17 });
  stat(s, 8.3, 4.0, 4.4, 1.45, '23.9% → 28.0%', 'outliers: 78% of new points miss', ORG, 'a3_ou', { bfs: 36, bh: 0.65, cfs: 17 });
  card(s, 0.6, 5.6, 12.1, 1.25, { none: true, line: ORG, lw: 2, name: 'a4_les' });
  text(s, [{ text: '3DGS can only guess where no camera looked', options: { fontSize: 26, bold: true, color: WHITE, breakLine: true } },
           { text: 'The same limit as ReSplat, presented in class on Nov 30', options: { fontSize: 17, color: GRAY } }],
    { x: 0.9, y: 5.6, w: 11.6, h: 1.25, valign: 'middle', objectName: 'a4_lest' });
  notes(s, [
    'TIME: 12:30 to 13:45',
    'SAY: "Issue two: holes. With 8 cameras on two rings above the object, some surface is never seen. On this cup, purple is unseen surface: 16%, mostly the underside."',
    '[CLICK] "My first try: 3D Gaussian Splatting. Fit Gaussians to the photos, then sample points from them where the fusion left holes."',
    '[CLICK] "It does reach more surface: recall goes from 0.68 to 0.83, and Chamfer improves from 5.58 to 5.33, with the same number of points for a fair comparison."',
    '[CLICK] "But outliers go up, from 23.9 to 28%, on all 12 shapes. 78% of the added points are off the true surface."',
    '[CLICK] "The lesson: Gaussians can only guess where no camera looked. ReSplat, presented here on November 30, has the same limitation."',
    'NUMBERS SOURCE: Zhong deck Nov 20 R1 slide 4 (1M vs 1M, same seed): Chamfer 5.58 to 5.33, recall 0.682 to 0.825, outliers 23.9% to 28.0%, 78% off-surface. Unobserved 16% for thingi_103356: 2026-11-19_regions.png.',
  ]);
}
{ // 14 Diagnosis
  const s = slide();
  title(s, 'Outliers come from unseen Gaussians', 'Issue 2  ·  Diagnosis');
  const r = white(s, 'anim/outl_views.png', 0.6, 1.7, 6.9, 4.85, 0.12);
  s.addShape(pres.shapes.OVAL, { x: 0.75, y: 6.78, w: 0.18, h: 0.18, fill: { color: '2F7BD9' }, line: { color: '2F7BD9' } });
  text(s, 'all Gaussian samples', { x: 1.0, y: 6.7, w: 2.6, h: 0.35, fontSize: 15, color: SOFT, valign: 'middle' });
  s.addShape(pres.shapes.OVAL, { x: 3.6, y: 6.78, w: 0.18, h: 0.18, fill: { color: 'E8833A' }, line: { color: 'E8833A' } });
  text(s, 'gap points', { x: 3.85, y: 6.7, w: 2, h: 0.35, fontSize: 15, color: SOFT, valign: 'middle' });
  stat(s, 7.9, 1.75, 4.8, 1.5, '40%', 'outliers when no camera sees the Gaussian', ORG, 'a1_v0', { bfs: 48, bh: 0.7 });
  stat(s, 7.9, 3.45, 4.8, 1.5, '0.6%', 'when all 8 cameras see it', TEAL, 'a2_v8', { bfs: 48, bh: 0.7 });
  stat(s, 7.9, 5.15, 4.8, 1.5, '87%', 'of gap points come from Gaussians no camera sees', ORG, 'a3_v87', { bfs: 48, bh: 0.7 });
  notes(s, [
    'TIME: 13:45 to 14:30 (OPTIONAL: skip if behind; say the one sentence on slide 13 instead)',
    'SAY: "Why do the Gaussians add outliers? I counted, for every Gaussian, how many cameras can see its centre."',
    '[CLICK] "If no camera sees it, 40% of its samples are outliers."',
    '[CLICK] "If all 8 see it, only 0.6%."',
    '[CLICK] "And 87% of the gap points come from Gaussians no camera sees. Of course: the gaps are exactly the unseen surface. So the real fix is not a smarter filler, it is better cameras."',
    'NUMBERS SOURCE: Zhong deck Nov 20 R1 slide 5; figure 2026-11-19_outliers_vs_gaussian.png (19 shapes pooled, right panel). Size matters too (28% at small Gaussians, 71% at large); axis ratio does not.',
  ]);
}
{ // 15 Fix: camera placement
  const s = slide();
  title(s, "Move the cameras, don't just add more", 'Fix');
  const r = white(s, 'figs/camera_rings.png', 0.6, 1.7, 7.4, 3.75, 0.1);
  text(s, 'New: a third ring at -10°, looking up at the underside', { x: 0.6, y: r.y + r.h + 0.2, w: 7.4, h: 0.4, fontSize: 18, color: GRAY });
  stat(s, 8.35, 1.75, 4.35, 1.25, '5.58 → 5.29', 'Chamfer with 12 views on 3 rings', TEAL, 'a1_f1', { bfs: 34, bh: 0.6, cfs: 17 });
  stat(s, 8.35, 3.1, 4.35, 1.25, '40%', 'of the holes filled with seen points', TEAL, 'a2_f2', { bfs: 34, bh: 0.6, cfs: 17 });
  stat(s, 8.35, 4.45, 4.35, 1.25, '23.9% → 17.4%', 'outliers (recall 0.68 → 0.80)', TEAL, 'a3_f3', { bfs: 34, bh: 0.6, cfs: 17 });
  card(s, 0.6, 6.0, 12.1, 0.85, { none: true, line: ORG, lw: 2, name: 'a4_pc' });
  text(s, '16 views on the old 2 rings scored worse (5.88): placement beats count', { x: 0.85, y: 6.0, w: 11.7, h: 0.85, fontSize: 22, bold: true, valign: 'middle', objectName: 'a4_pct' });
  notes(s, [
    'TIME: 14:30 to 15:30',
    'SAY: "So I changed where the cameras are. The old setup had two rings above the object, at 20 and 50 degrees. I added a third ring at minus 10 degrees, looking up at the underside. 12 views in total."',
    '[CLICK] "Chamfer goes from 5.58 to 5.29, better on 10 of 12 shapes."',
    '[CLICK] "It fills 40% of the missing surface with real, observed points. The Gaussians filled 46%, but mostly wrong."',
    '[CLICK] "Outliers drop from 23.9% to 17.4%, and recall goes from 0.68 to 0.80, better on 12 of 12."',
    '[CLICK] "And here is the surprise: 16 views on the old two rings scored worse, 5.88. Where you put the cameras matters more than how many you have."',
    'NUMBERS SOURCE: Zhong deck Nov 20 R1 slide 9 (1M points, 12 test shapes): 8 views 5.58 / recall 0.68 / outliers 23.9%; 12 views 3 rings 5.29 / 0.80 / 17.4% / 40% gap filled; 16 views 2 rings 5.88. Figure: camera_rings.png (Nov 20 deck).',
    'IF ASKED: "Does it still run on the laptop?" Yes, 12 views fit in memory on the M4 Pro (24 GB). VGGT memory grows quickly with the number of frames (class notes Nov 16: 41 GB at 200 frames).',
  ]);
}
{ // 16 Issue 3: MeshFlow bottleneck
  const s = slide();
  title(s, 'The mesh model sees only 4,096 points', 'Issue 3');
  const P = 'figs/2026-11-09_meshflow_outputs.png', IW = sz(P)[0];
  const r = white(s, P, 0.6, 1.62, 12.1, 4.55, 0.1);
  const cols = [[575, 945, IND, '9.58', 'a1_m1'], [1010, 1400, TEAL, '6.24', 'a2_m2'], [1915, 2280, ORG, '2.93', 'a3_m3']];
  cols.forEach(([x0, x1, c, v, n]) => {
    const b = onImg(r, IW, [x0, 95, x1, 905]); hbox(s, b, c, n);
    text(s, v, { x: b.x - 0.3, y: r.y + r.h + 0.22, w: b.w + 0.6, h: 0.6, fontSize: 30, bold: true, color: c, align: 'center', fontFace: HEAD, objectName: n + '_v' });
  });
  const g = onImg(r, IW, [1470, 95, 1830, 905]);
  text(s, '6.44', { x: g.x - 0.3, y: r.y + r.h + 0.22, w: g.w + 0.6, h: 0.6, fontSize: 30, bold: true, color: GRAY, align: 'center', fontFace: HEAD, objectName: 'a2_m2g' });
  text(s, 'Mesh Chamfer ×100', { x: 0.6, y: r.y + r.h + 0.3, w: 2.4, h: 0.45, fontSize: 16, color: GRAY, valign: 'middle' });
  credit(s, 'Mean over the 12 test shapes, same seed. Rows: pencil pot (tuning) and a test shape. Released checkpoint: 4,096 points on a 32³ grid.');
  notes(s, [
    'TIME: 15:30 to 16:45',
    'SAY: "Issue three is the mesh stage. Same MeshFlow model, same seed, different input points. Top row is the pencil pot, bottom row a test shape."',
    '[CLICK] "With VGGT\'s filtered points, the old input, the mesh is torn apart: Chamfer 9.58."',
    '[CLICK] "With my fused TSDF points: 6.24, a third less error, and a closed, recognizable shape. Gaussian centres are about as accurate, 6.44, but rougher and with three times the vertices."',
    '[CLICK] "And if I give MeshFlow perfect points sampled from the true shape: 2.93. That is the ceiling."',
    'SAY: "Why can\'t better points get closer to that ceiling? The released model keeps only 4,096 random points and snaps them to a 32 cubed grid. The paper\'s version takes 32,768 points with an encoder, but that version is not public. So the detail in my million points never reaches the mesh. That is now the bottleneck."',
    'NUMBERS SOURCE: Zhong deck Nov 16 R3 backup slide 20 (12 test shapes): filtered 9.58 / 1,440 vertices; TSDF 6.24 / 933; Gaussian centres 6.44 / 2,920; perfect points 2.93 / 265. Figure: 2026-11-09_meshflow_outputs.png (vertex counts in the figure are for these two shapes only). Release vs paper: Nov 20 R1 slide 10.',
    'CAREFUL: the mesh numbers use the 8-view TSDF points (5.58 point Chamfer), not the 12-view points.',
  ]);
}
// ---------------------------------------------------------------- RESULTS AND DISCUSSION
section('Results and discussion');
{ // 17 Results
  const s = slide();
  title(s, 'Results on 12 test shapes, never tuned on', 'Results');
  s.addChart(pres.charts.BAR, [{ name: 'Chamfer', labels: ['VGGT point map', 'Depth + known focal', 'TSDF fusion', '12 views, 3 rings'], values: [8.12, 6.07, 5.58, 5.29] }],
    { x: 0.6, y: 1.7, w: 7.3, h: 5.15, chartColors: [IND, BLUE, '2FA8B0', TEAL], title: 'Point Chamfer ×100 (lower is better)', ...barOpts() });
  stat(s, 8.25, 1.75, 4.45, 1.15, '35% less', 'point error (8.12 → 5.29)', TEAL, 'a1_r1', { bfs: 32, bh: 0.55, cfs: 17 });
  stat(s, 8.25, 3.03, 4.45, 1.15, '0.43 → 0.80', 'recall', TEAL, 'a2_r2', { bfs: 32, bh: 0.55, cfs: 17 });
  stat(s, 8.25, 4.31, 4.45, 1.15, '56% → 17%', 'outlier points', TEAL, 'a3_r3', { bfs: 32, bh: 0.55, cfs: 17 });
  stat(s, 8.25, 5.59, 4.45, 1.15, '~95 s', 'per object, on a laptop', WHITE, 'a4_r4', { bfs: 32, bh: 0.55, cfs: 17 });
  notes(s, [
    'TIME: 16:45 to 17:45',
    'SAY: "Putting it together, on the 12 test shapes I never tuned on."',
    '[CLICK] "Point error goes from 8.12 with VGGT alone to 5.29: 35% less."',
    '[CLICK] "Recall almost doubles, 0.43 to 0.80."',
    '[CLICK] "Outliers drop from 56% to 17%."',
    '[CLICK] "And one object takes about a minute and a half on a MacBook, with no GPU server."',
    'NUMBERS SOURCE: Zhong deck Nov 20 R1 slides 3 and 9. (8.12 - 5.29) / 8.12 = 34.9%. Time: 25 + 20 + 50 s (Nov 16 R3 backup slide 14), without the optional 3DGS step.',
    'CAREFUL: the last bar uses 12 views; the first three use 8 views. Each bar is one change added to the previous one, so say "step by step", not "same input".',
    'IF ASKED: "How does the final mesh score?" Mesh Chamfer 6.24 from 8-view TSDF points (ceiling 2.93 with perfect points). I have not yet run MeshFlow on the 12-view points.',
  ]);
}
{ // 18 Limitations and next steps
  const s = slide();
  title(s, 'What is still open', 'Limitations and next steps');
  const L = [['Depth about 1% too short', 'Next: a learned or multi-view depth correction'],
             ['Mesh input: 4,096 points', "Next: a model that reads the full cloud (the paper's takes 32,768)"],
             ['Unseen surface stays empty', 'Next: plan camera views before capture'],
             ['Tested on renders only', 'Next: phone photos of real objects; compare with SAM 3D']];
  L.forEach(([a, b], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.8 + Math.floor(i / 2) * 2.55, n = `a${i + 1}_l${i}`;
    card(s, x, y, 5.95, 2.3, { name: n + 'c' });
    badge(s, x + 0.25, y + 0.28, 0.55, i + 1, ORG, n, 20);
    text(s, a, { x: x + 1.0, y: y + 0.2, w: 4.8, h: 0.75, fontSize: 24, bold: true, valign: 'middle', objectName: n + 'a' });
    text(s, b, { x: x + 1.0, y: y + 1.1, w: 4.8, h: 1.05, fontSize: 20, color: TEAL, objectName: n + 'b' });
  });
  notes(s, [
    'TIME: 17:45 to 18:45',
    '[CLICK] "One: VGGT places surfaces about 1% too close to the camera, on all 12 shapes. I tried two fixes that need no ground truth; neither works reliably yet. A learned or multi-view correction is future work."',
    '[CLICK] "Two: the public MeshFlow model reads only 4,096 points. A model that reads the whole cloud should get closer to the 2.93 ceiling."',
    '[CLICK] "Three: no method can rebuild surface no camera saw. The fix is to plan the views before capture, as the third ring showed."',
    '[CLICK] "Four: so far everything is synthetic renders. Next is real phone photos, and a comparison with SAM 3D, the single-image model you suggested in class on November 16."',
    'NUMBERS SOURCE: depth bias: Zhong deck Nov 20 R1 slide 8 (ICP with scale 0.970, below 1 on 12 of 12; outliers 23.9% to 7.0% with it, diagnostic only). Paper 32,768 points: Nov 20 R1 slide 10. SAM 3D: Granola, Nov 16 class.',
    'IF ASKED: "Why not just use SAM 3D?" It builds a mesh from one image, so the back of the object is generated, not measured. My pipeline uses several views and checks every number against the true shape. SAM 3D would be a strong baseline to compare against.',
  ]);
}
{ // 19 Takeaways
  const s = slide();
  title(s, 'Five things I learned', 'Takeaways');
  const T = ['Pretrained models: photos to mesh, no big training', 'Fusing views beats raw network points (8.12 → 5.58)',
             '3DGS fills holes by guessing, which adds outliers', 'Camera placement matters more than camera count', "The mesh model's 4,096-point input is the next bottleneck"];
  T.forEach((t, i) => {
    const y = 1.8 + i * 1.0, n = `a${i + 1}_k${i}`;
    badge(s, 0.6, y + 0.08, 0.62, i + 1, TEAL, n, 22);
    text(s, t, { x: 1.5, y, w: 11.2, h: 0.8, fontSize: 28, bold: true, valign: 'middle', objectName: n + 't' });
  });
  notes(s, [
    'TIME: 18:45 to 19:45',
    '[CLICK] "One: with pretrained VGGT and MeshFlow I go from photos to a mesh without training any big model, as you advised in October."',
    '[CLICK] "Two: fusing views with a classical TSDF beats the network\'s raw points: 8.12 to 5.58."',
    '[CLICK] "Three: Gaussian Splatting can fill holes, but only by guessing, and guesses add outliers."',
    '[CLICK] "Four: where you put the cameras matters more than how many."',
    '[CLICK] "Five: the next bottleneck is the mesh model, which only sees 4,096 points."',
    'SAY: "Thank you. Happy to take questions."',
  ]);
}
{ // 20 Questions
  const s = slide();
  text(s, 'Questions?', { x: 0.6, y: 2.2, w: 7, h: 1.4, fontSize: 72, bold: true, fontFace: HEAD, valign: 'middle' });
  text(s, 'Code, slides and results: scan the code', { x: 0.6, y: 3.75, w: 6.6, h: 1.0, fontSize: 24, color: SOFT });
  text(s, 'Fahad Qaseem Khawar  ·  fahadq@wayne.edu', { x: 0.6, y: 5.6, w: 7, h: 0.4, fontSize: 18, color: GRAY });
  card(s, 8.4, 1.6, 4.3, 4.3, { fill: WHITE, r: 0.14 });
  img(s, 'anim/qr_repo.png', 8.6, 1.8, 3.9, 3.9);
  text(s, 'github.com/fahadqaseem/csc5991-photos-to-mesh', { x: 7.6, y: 6.05, w: 5.9, h: 0.35, fontSize: 16, color: SOFT, align: 'center' });
  notes(s, [
    'TIME: after 20:00',
    'Q&A BANK',
    '1. What are the inputs? 8 photos (518 px) plus the focal length. No camera poses, no depth sensor. (slide 5)',
    '2. Do training and test inputs match? VGGT: trained on 17 real and synthetic datasets; my renders are in range. MeshFlow: trained on clean points from artist meshes, tested on my noisy reconstructed points; that gap is 6.24 vs the 2.93 ceiling. (slides 5, 16)',
    '3. How is it trained? The two big models are frozen as released. Only 3DGS is optimized, per object, 7,000 steps. Classical settings were tuned on 7 dev shapes; the 12 test shapes were never used for decisions. (slide 11, B1)',
    '4. Classification or regression? VGGT regresses depth and cameras. MeshFlow is flow matching: it regresses a velocity field that moves noise to vertices; it is generative. (slide 8)',
    '5. Explicit or implicit? TSDF is implicit (signed distance per voxel). Points, Gaussians and the mesh are explicit. (slide 4)',
    '6. Speed and memory? About 25 + 20 + 50 s per object on a MacBook M4 Pro with 24 GB. VGGT memory grows with the number of frames, so 12 views is a sweet spot on the laptop. (slides 6, 15)',
    '7. Failure cases? Thin parts seen by one camera get averaged away by fusion; undersides are unseen with two high rings; the mesh model loses detail finer than its 32³ grid. (slides 13, 16)',
    '8. How is the mesh extracted? Not with marching cubes: MeshFlow outputs vertices and faces directly. Marching cubes is only used inside fusion to get points. (slides 6, 8)',
    '9. Moving scenes? No, static objects only. A moving scene would need something like 4D Gaussian Splatting (the sports example from Nov 30).',
    '10. Compared to the previous method? VGGT alone: point Chamfer 8.12; mine: 5.58 with 8 views, 5.29 with 12. Mesh: 9.58 to 6.24. (slides 12, 16, 17)',
    '11. Why not SAM 3D? Single image, so the back is generated, not measured. Good baseline for next steps. (slide 18)',
    '12. How is the reconstruction aligned to the truth for scoring? Umeyama similarity fit on camera centres, no ICP. An ICP check showed the alignment is fine (backup B4).',
    '13. Is the code yours? The pipeline wraps the released VGGT and MeshFlow code; the glue, fusion, evaluation and renders were written with AI assistance. Happy to share the repository.',
    '14. Is this the same as your research with Prof. Zhong? It is the same pipeline I am also studying for research; for this class I framed it around the course topics (depth, SDF, 3DGS, voxels) and your October feedback.',
  ]);
}
// ---------------------------------------------------------------- BACKUP
section('Backup');
function table(s, rows, x, y, w, colW, o = {}) {
  const fs = o.fs || 16;
  const data = rows.map((r, i) => r.map((c, j) => ({ text: String(c), options: {
    bold: i === 0 || (o.boldRow === i), color: i === 0 ? TEAL : (o.hiRow === i ? TEAL : WHITE), fill: { color: i === 0 ? '14141F' : (i % 2 ? CARD : '16162A') },
    fontSize: fs, align: j === 0 ? 'left' : (o.leftAll ? 'left' : 'center'), valign: 'middle', margin: [4, 8, 4, 8] } })));
  s.addTable(data, { x, y, w, colW, border: { type: 'solid', color: LINE, pt: 0.75 }, rowH: o.rowH || 0.5 });
}
{ // B1 method details
  const s = slide();
  title(s, 'Each stage, as implemented', 'Backup B1  ·  Method details');
  table(s, [['Stage', 'Method', 'Key settings'],
    ['Views', 'Thingi10K renders (Zhou and Jacobson 2016)', '518 px, focal 711.6 px, rings at 20° and 50°'],
    ['Cameras + depth', 'VGGT (Wang et al., CVPR 2025)', 'pose + depth heads; point map unused'],
    ['Fusion', 'TSDF (Curless and Levoy 1996), Open3D', 'voxel 0.5% of size, truncation 6 voxels'],
    ['Points', 'marching cubes, area-uniform sampling', '1,000,000 points, seed 0'],
    ['Gaussians', '3DGS (Kerbl et al. 2023), msplat', 'init 100k TSDF points, 7,000 iterations'],
    ['Gap fill', 'distance to nearest TSDF point', 'keep 3 to 10% of object size; no ground truth'],
    ['Mesh', 'MeshFlow released checkpoint', '4,096 points, 32³ grid, 28 flow steps'],
    ['Alignment', 'Umeyama on camera centres', 'no ICP']], 0.6, 1.75, 12.1, [2.4, 4.9, 4.8], { fs: 16, rowH: 0.52 });
  notes(s, ['Source: Zhong deck Nov 20 R1 backup slide 13; MeshFlow settings: Nov 20 R1 slide 10 and pipeline_explained.md.']);
}
{ // B2 all point clouds
  const s = slide();
  title(s, 'Every point cloud I scored', 'Backup B2  ·  Points, 12 test shapes, 1M each');
  table(s, [['Point source', 'Chamfer ×100 ↓', 'Recall ↑', 'Outliers >2% ↓'],
    ['VGGT point map (its own head)', '8.12', '0.43', '56%'],
    ['VGGT depth maps, known focal', '6.07', '0.74', '31%'],
    ['TSDF fusion, 8 views', '5.58', '0.68', '23.9%'],
    ['TSDF + Gaussian gap fill', '5.33', '0.825', '28.0%'],
    ['12 views, 2 rings', '5.62', '0.73', '20.6%'],
    ['16 views, 2 rings', '5.88', '0.75', '21.1%'],
    ['12 views, 3 rings (best)', '5.29', '0.80', '17.4%']], 0.6, 1.75, 12.1, [5.5, 2.2, 2.2, 2.2], { fs: 19, rowH: 0.6, hiRow: 7, boldRow: 7 });
  notes(s, ['Source: Zhong deck Nov 20 R1 slides 3, 4 and 9. Same seed, alignment and metrics in every row. Recall: share of the true surface within 2% of a point.']);
}
{ // B3 MeshFlow paper vs release
  const s = slide();
  title(s, 'MeshFlow: paper vs released model', 'Backup B3  ·  MeshFlow');
  table(s, [['', 'Paper (CVPR supplementary)', 'Released checkpoint'],
    ['Input points', '32,768, uniform', '4,096, random'],
    ['How shape enters', 'encoder, 2,048 tokens', 'voxel indices at 32³ (no encoder)'],
    ['Vertex count control', 'yes, as a condition', 'no'],
    ['Training data', '~600k proprietary artist meshes', 'not stated'],
    ['DiT size', '427M parameters', '896M parameters'],
    ['Training code', 'not released', 'not released']], 0.6, 1.75, 12.1, [3.4, 4.35, 4.35], { fs: 19, rowH: 0.62 });
  notes(s, ['Source: Zhong deck Nov 20 R1 slide 10; meshflow_public_vs_paper.md. The 4K input is one fixed, seeded subset for every method; farthest-point and curvature picks gave the same accuracy.']);
}
{ // B4 alignment check
  const s = slide();
  title(s, 'Alignment is fine; depth is about 1% short', 'Backup B4  ·  Alignment check');
  table(s, [['Alignment (diagnostic only, uses ground truth)', 'Outliers >2% ↓', 'Chamfer ×100 ↓'],
    ['Cameras only (my protocol)', '23.9%', '5.59'],
    ['+ rigid ICP', '17.3%', '5.29'],
    ['+ ICP with scale (0.970, below 1 on 12 of 12)', '7.0%', '4.68']], 0.6, 1.75, 12.1, [7.1, 2.5, 2.5], { fs: 19, rowH: 0.7 });
  text(s, 'Camera fit matches the true cameras to 0.7%. The leftover error is depth: 80% of fused points sit outside the true surface.', { x: 0.6, y: 5.0, w: 12.1, h: 1.0, fontSize: 21, color: SOFT });
  notes(s, ['Source: Zhong deck Nov 20 R1 slide 8. Two ground-truth-free fixes tried: one depth scale (mixed), depth + focal (worse on 12 of 12).']);
}
{ // B5 mesh scores by input
  const s = slide();
  title(s, 'Mesh scores by input, dev and test sets', 'Backup B5  ·  MeshFlow inputs');
  white(s, 'figs/2026-11-09_inputs.png', 0.6, 1.8, 12.1, 4.2, 0.12);
  notes(s, ['Source: 2026-11-09_inputs.png (repo results). Blue: dev set (7 shapes); orange: test set (12). Mean plus or minus standard deviation, seed 42. Upper bound: MeshFlow on clean ground-truth points.']);
}

{ // B6 code and resources
  const s = slide();
  title(s, 'Code and resources', 'Backup B6  ·  Links');
  const L = [['This project', 'github.com/fahadqaseem/csc5991-photos-to-mesh', 'slides, demo script, results, deck source'],
             ['Pipeline code', 'github.com/fahadqaseem/mesh', 'commit 6384ac5, included in the project repo as code/'],
             ['VGGT', 'github.com/facebookresearch/vggt', 'online demo: huggingface.co/spaces/facebook/vggt'],
             ['MeshFlow', 'github.com/facebookresearch/meshflow', 'released checkpoint used as-is']];
  L.forEach(([a, b, c], i) => {
    const y = 1.8 + i * 1.12;
    card(s, 0.6, y, 8.2, 0.95);
    text(s, a, { x: 0.8, y, w: 2.0, h: 0.95, fontSize: 18, bold: true, color: TEAL, valign: 'middle' });
    text(s, [{ text: b, options: { fontSize: 16, bold: true, color: WHITE, breakLine: true } }, { text: c, options: { fontSize: 15, color: GRAY } }],
      { x: 2.75, y, w: 6.0, h: 0.95, valign: 'middle' });
  });
  card(s, 9.3, 1.8, 3.4, 3.4, { fill: WHITE, r: 0.12 });
  img(s, 'anim/qr_repo.png', 9.45, 1.95, 3.1, 3.1);
  text(s, 'Project repo', { x: 9.3, y: 5.3, w: 3.4, h: 0.4, fontSize: 17, color: SOFT, align: 'center' });
  notes(s, ['All links are public. The project repo pins the pipeline code at commit 6384ac5, the version behind every number in the talk.']);
}

(async () => {
  await pres.writeFile({ fileName: 'deck_raw.pptx' });
  await applyTheme('deck_raw.pptx', THEME);
  console.log('written');
})();
