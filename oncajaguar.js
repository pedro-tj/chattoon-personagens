// Onça-pintada Amazônica — golden cartoon jaguar (original procedural model). Premium
// vinyl-toy look after the reference: a big round head with enormous glossy amber eyes,
// rounded ears with dark outer rims and rosy insides, procedural rosette coat painted on
// canvas, a small pink nose over a "ω" mouth, a colorful beaded necklace with a golden
// Amazonian pendant, a small sitting body with toe pads and a long ringed tail on springs.
import * as THREE from "../../vendor/three/three.module.js";
import { Character, Spring, clamp01, damp, smooth } from "../rig.js";
import { boneChain, latheBody, profile, skinByHeight } from "./shapes.js";

const GOLD = 0xe5a952;
const SPOT = 0x3a261a;
const CREAM = 0xf3e8d8;
const PINK = 0xe3a1a4;
const HEAD_PIVOT = 0.15;
const HEAD_UP = 0.4;
const TAIL_BONES = 10;
const TAIL_LEN = 1.18;
const L1 = 0.265, L2 = 0.242; // front leg: upper / lower

const lerp = THREE.MathUtils.lerp;
const bump = (p, a, b) => smooth(a, a + (b - a) * 0.35, p) * (1 - smooth(b - (b - a) * 0.35, b, p));

// ------------------------------------------------------------------ helpers
function paint(w, h, fn) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  const col = new THREE.Color();
  for (let py = 0; py < h; py++) {
    const v = 1 - (py + 0.5) / h;
    for (let px = 0; px < w; px++) {
      fn((px + 0.5) / w, v, col);
      const o = (py * w + px) * 4;
      img.data[o] = Math.round(Math.pow(clamp01(col.r), 1 / 2.2) * 255);
      img.data[o + 1] = Math.round(Math.pow(clamp01(col.g), 1 / 2.2) * 255);
      img.data[o + 2] = Math.round(Math.pow(clamp01(col.b), 1 / 2.2) * 255);
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const mixc = (col, other, a) => {
  if (a <= 0) return;
  col.r += (other.r - col.r) * a; col.g += (other.g - col.g) * a; col.b += (other.b - col.b) * a;
};

// Solid spot mask (2D ellipse)
function dotMask(x, y, cx, cy, rx, ry) {
  const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
  return 1 - smooth(0.78, 1.0, d);
}

// Jaguar rosette mask: broken dark ring with a tiny center dot
function rosetteMask(x, y, cx, cy, r, seed = 0) {
  const dx = x - cx, dy = y - cy;
  const d = Math.hypot(dx, dy) / r;
  if (d > 1.25) return 0;
  const ang = Math.atan2(dy, dx) + seed;
  const ring = (1 - smooth(0.18, 0.34, Math.abs(d - 0.78))) * smooth(-0.15, 0.25, Math.sin(ang * 3.0 + Math.cos(ang * 2.0)));
  const center = (1 - smooth(0.16, 0.3, d)) * 0.85;
  return Math.max(ring, center);
}

function merge(geos) {
  let nv = 0, ni = 0;
  for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    const src = g.index.array;
    for (let i = 0; i < src.length; i++) idx[io + i] = src[i] + vo;
    vo += g.attributes.position.count; io += src.length;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

function weldNormals(g) {
  const pos = g.attributes.position, nor = g.attributes.normal;
  const map = new Map();
  const key = (i) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(i);
  }
  const n = new THREE.Vector3(), m = new THREE.Vector3();
  for (const list of map.values()) {
    if (list.length < 2) continue;
    n.set(0, 0, 0);
    for (const i of list) n.add(m.fromBufferAttribute(nor, i));
    n.normalize();
    for (const i of list) nor.setXYZ(i, n.x, n.y, n.z);
  }
}

// ------------------------------------------------------------------ head shape
// Broad, chubby jaguar cub head with rounded cheeks and subtle muzzle.
function headShape(x, y, z, out) {
  const cheek = Math.exp(-(((y + 0.38) / 0.48) ** 2));
  const top = Math.max(0, y);
  let Y = y * 0.565;
  if (y > 0) Y *= 1 - 0.06 * y * y;
  if (y < -0.5) Y += (y + 0.5) * -0.2 * 0.565;
  const front = Math.max(0, z);
  const muzzle = front ** 3 * Math.exp(-(((y + 0.48) / 0.24) ** 2)) * Math.exp(-((x / 0.34) ** 2));
  const brow = front ** 2 * Math.exp(-(((y - 0.06) / 0.3) ** 2));
  const sx = 0.625 * (1 + 0.14 * cheek + 0.12 * top * (1 - top));
  out.set(x * sx, Y, z * 0.565 * (1 + 0.06 * cheek) + muzzle * 0.052 - brow * 0.014);
  return out;
}

class FaceSurface {
  constructor(n = 112) {
    this.n = n; this.x0 = -0.75; this.x1 = 0.75; this.y0 = -0.65; this.y1 = 0.65;
    const z = new Float32Array(n * n).fill(-1);
    const p = new THREE.Vector3();
    const S = 520;
    for (let i = 0; i <= S; i++) {
      const lat = -Math.PI / 2 + Math.PI * i / S;
      for (let j = 0; j <= S; j++) {
        const lon = -Math.PI / 2 + Math.PI * j / S;
        headShape(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat), p);
        const gx = Math.round((p.x - this.x0) / (this.x1 - this.x0) * (n - 1));
        const gy = Math.round((p.y - this.y0) / (this.y1 - this.y0) * (n - 1));
        if (gx < 0 || gy < 0 || gx >= n || gy >= n) continue;
        const k = gy * n + gx;
        if (p.z > z[k]) z[k] = p.z;
      }
    }
    this.data = z;
  }

  z(x, y) {
    const n = this.n;
    const fx = clamp01((x - this.x0) / (this.x1 - this.x0)) * (n - 1);
    const fy = clamp01((y - this.y0) / (this.y1 - this.y0)) * (n - 1);
    const ix = Math.min(n - 2, Math.floor(fx)), iy = Math.min(n - 2, Math.floor(fy));
    const tx = fx - ix, ty = fy - iy, d = this.data;
    const a = d[iy * n + ix], b = d[iy * n + ix + 1], c = d[(iy + 1) * n + ix], e = d[(iy + 1) * n + ix + 1];
    return lerp(lerp(a, b, tx), lerp(c, e, tx), ty);
  }
}

// ------------------------------------------------------------------ eyes
function eyeMaterial(uniforms) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vEyeP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvEyeP = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vEyeP;
uniform float pupilR; uniform vec2 pupilShape; uniform float irisR;
uniform vec3 irisInner; uniform vec3 irisOuter; uniform vec3 irisRing; uniform vec3 irisLight; uniform vec3 sclera;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{
  vec3 e = normalize(vEyeP);
  vec2 p = e.xy;
  float r = e.z > 0.0 ? length(p) : 2.0;
  float aa = fwidth(r) * 1.3 + 0.003;
  float irisM = 1.0 - smoothstep(irisR - aa, irisR + aa, r);
  float t = r / irisR;
  vec3 col = mix(irisInner, irisOuter, smoothstep(0.22, 0.95, t));
  float low = smoothstep(0.15, -0.85, p.y / irisR);
  col = mix(col, irisLight, low * 0.78 * (1.0 - smoothstep(0.68, 1.0, t)));
  col = mix(col, irisRing, smoothstep(0.8, 1.0, t));
  float ang = atan(p.y, p.x);
  col *= 0.9 + 0.1 * sin(ang * 20.0 + sin(ang * 5.0) * 2.0) * smoothstep(0.3, 0.7, t);
  float pr = length(vec2(p.x / pupilShape.x, p.y / pupilShape.y));
  float pupilM = 1.0 - smoothstep(pupilR - aa * 1.4, pupilR + aa * 1.4, pr);
  diffuseColor.rgb = mix(sc, col, irisM);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.01, 0.006), pupilM);
}`.replace("mix(sc,", "mix(sclera,"));
  };
  m.customProgramCacheKey = () => "jaguar-eye";
  return m;
}

function lashGeometry(r, q) {
  const arc = Math.PI * 1.05;
  const t = new THREE.TorusGeometry(r, r * 0.032, [5, 6, 8][q], [16, 24, 36][q], arc);
  t.scale(1, 1, 1.5);
  t.rotateZ(Math.PI / 2 - arc / 2);
  t.rotateX(Math.PI / 2);
  return t;
}

class JaguarEye {
  constructor({ radius, mat, lidMat, lashMat, lashGeo, shineMat, side, quality }) {
    const seg = [18, 28, 44][quality];
    this.radius = radius;
    this.group = new THREE.Group();
    this.ball = new THREE.Group();
    this.group.add(this.ball);
    this.ball.add(new THREE.Mesh(new THREE.SphereGeometry(radius, seg, Math.round(seg * 0.75)), mat));
    const shine = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.18, 12, 8), shineMat);
    shine.scale.set(1, 1.22, 0.35);
    shine.position.set(radius * 0.33, radius * 0.36, radius * 0.87);
    const shine2 = new THREE.Mesh(shine.geometry, shineMat);
    shine2.scale.set(0.44, 0.44, 0.2);
    shine2.position.set(-radius * 0.28, -radius * 0.36, radius * 0.87);
    this.group.add(shine, shine2);
    this.shines = [shine, shine2];
    this.upper = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.035, seg, seg / 2, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    this.lower = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.03, seg, seg / 2, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidMat);
    const lash = new THREE.Mesh(lashGeo, lashMat);
    lash.scale.x = side;
    this.upper.add(lash);
    this.group.add(this.upper, this.lower);
    this.force = 0; this.squint = 0; this.extraTilt = 0; this.gy = 0;
  }

  setLids(upper, lower, tilt = 0) {
    let u = clamp01(Math.max(upper - this.gy * 0.26, this.force)), l = clamp01(lower + this.squint);
    u = Math.max(u, smooth(0.5, 0.72, l));
    const meet = 0.46;
    l = Math.max(Math.min(l, meet), smooth(0.55, 1, u) * meet);
    this.upper.rotation.set(lerp(-1.12, 0.58, Math.pow(u, 0.8)), 0, (tilt + this.extraTilt) * (1 - u * 0.7));
    this.lower.rotation.set(lerp(1.22, -0.18, l), 0, 0);
    this.shines[0].visible = u < 0.4;
    this.shines[1].visible = u < 0.85 && l < 0.5;
  }

  look(x, y) { this.gy = y; this.ball.rotation.set(-y * 0.36, x * 0.48, 0); }
}

// ------------------------------------------------------------------ mouth
class JaguarMouth {
  constructor(surface, cx, cy, quality, colors) {
    this.s = surface; this.cx = cx; this.cy = cy; this.z0 = surface.z(cx, cy);
    const N = [8, 11, 15][quality];
    this.n = 2 * N + 1;
    this.nt = N + 1;
    this.group = new THREE.Group();
    this.group.position.set(cx, cy, this.z0);
    const n = this.n;
    this.ux = new Float32Array(n); this.uy = new Float32Array(n);
    this.bx = new Float32Array(n); this.by = new Float32Array(n);
    this.px = new Float32Array([0, 0, 0]); this.py = new Float32Array([0.055, 0.025, 0]);
    const strip = (count) => {
      const idx = [];
      for (let k = 0; k < count - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      return idx;
    };
    const mk = (verts, idx, color, order) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -1 - order, polygonOffsetUnits: -4 - order * 2 }));
      m.renderOrder = order;
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    const lineIdx = [];
    const offs = [0, 3, 3 + n];
    const cnts = [3, n, n];
    offs.forEach((o, i) => strip(cnts[i]).forEach((v) => lineIdx.push(v + o * 2)));
    this.lines = mk((3 + 2 * n) * 2, lineIdx, colors.line, 3);
    this.inner = mk(n * 2, strip(n), colors.inner, 1);
    this.tongue = mk(this.nt * 2, strip(this.nt), colors.tongue, 2);
    this.roar = 0;
    this.open = 0;
  }

  _ribbon(arr, vo, xs, ys, count, th, off) {
    for (let k = 0; k < count; k++) {
      const a = Math.max(0, k - 1), b = Math.min(count - 1, k + 1);
      let tx = xs[b] - xs[a], ty = ys[b] - ys[a];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l; ty /= l;
      const nx = -ty * th * 0.5, ny = tx * th * 0.5;
      for (let s = 0; s < 2; s++) {
        const sg = s ? -1 : 1;
        const x = xs[k] + nx * sg, y = ys[k] + ny * sg;
        const i = (vo + k * 2 + s) * 3;
        arr[i] = x; arr[i + 1] = y; arr[i + 2] = this.s.z(this.cx + x, this.cy + y) - this.z0 + off;
      }
    }
  }

  set({ open, smile, frown, round }) {
    const roar = this.roar;
    open = Math.max(open, roar * 0.85);
    round = Math.max(round * 0.65, roar * 0.5);
    smile = smile * (1 - roar * 0.85);
    this.open = open;
    const n = this.n, N = (n - 1) / 2;
    const W = 0.098 * (1 + 0.22 * smile - 0.24 * round - 0.08 * frown + 0.06 * open);
    const h = 0.025 * (0.6 + 0.58 * smile) * (1 - 0.3 * round) - 0.038 * frown;
    const corner = 0.014 * smile - 0.016 * frown;
    const depth = open * 0.12 * (1 + 0.28 * round);
    const pw = 0.6 + 1.1 * (1 - round);
    for (let k = 0; k < n; k++) {
      const s = (k - N) / N, a = Math.abs(s);
      const x = s * W;
      const y = -h * Math.sin(Math.PI * a) + corner * a * a + open * 0.008 * (1 - a * a);
      this.ux[k] = x; this.uy[k] = y;
      this.bx[k] = x * (1 - 0.12 * open);
      this.by[k] = y - depth * Math.pow(Math.max(0, 1 - a * a), 1 / pw);
    }
    const lp = this.lines.geometry.attributes.position;
    this.py[2] = this.uy[N];
    this._ribbon(lp.array, 0, this.px, this.py, 3, 0.009, 0.007);
    this._ribbon(lp.array, 3 * 2, this.ux, this.uy, n, 0.0095, 0.007);
    const lt = 0.0065 * smooth(0.02, 0.12, open);
    this._ribbon(lp.array, (3 + n) * 2, this.bx, this.by, n, lt, 0.007);
    lp.needsUpdate = true;
    const ip = this.inner.geometry.attributes.position.array;
    for (let k = 0; k < n; k++) {
      const i = k * 6;
      ip[i] = this.ux[k]; ip[i + 1] = this.uy[k]; ip[i + 2] = this.s.z(this.cx + ip[i], this.cy + ip[i + 1]) - this.z0 + 0.004;
      ip[i + 3] = this.bx[k]; ip[i + 4] = this.by[k]; ip[i + 5] = this.s.z(this.cx + ip[i + 3], this.cy + ip[i + 4]) - this.z0 + 0.004;
    }
    this.inner.geometry.attributes.position.needsUpdate = true;
    this.inner.visible = open > 0.015;
    const tH = Math.min(depth * 0.45, 0.038);
    const tp = this.tongue.geometry.attributes.position.array;
    const nt = this.nt;
    for (let k = 0; k < nt; k++) {
      const s = (k / (nt - 1) * 2 - 1) * 0.62;
      const kk = Math.round((s + 1) / 2 * (n - 1));
      const x = this.bx[kk] * 0.9, yb = this.by[kk] + 0.002;
      const yt = Math.min(this.uy[kk] - 0.006, yb + tH * Math.sqrt(Math.max(0, 1 - (s / 0.62) ** 2)));
      const i = k * 6;
      tp[i] = x; tp[i + 1] = yt; tp[i + 2] = this.s.z(this.cx + x, this.cy + yt) - this.z0 + 0.005;
      tp[i + 3] = x; tp[i + 4] = yb; tp[i + 5] = this.s.z(this.cx + x, this.cy + yb) - this.z0 + 0.005;
    }
    this.tongue.geometry.attributes.position.needsUpdate = true;
    this.tongue.visible = open > 0.12;
  }
}

// ------------------------------------------------------------------ parts
// Rounded jaguar ear with dark back rim and rosy cupped inner side.
function jaguarEarGeometry(q, gold, dark, inner) {
  const seg = [16, 24, 34][q], rows = [8, 12, 16][q];
  const W = 0.24, D = 0.095, H = 0.3;
  const pos = [], col = [], idx = [];
  const c = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const round = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.55 + 0.35);
    const w = W * round * (1 - 0.25 * v * v);
    const d = D * (1 - 0.55 * v) + 0.008;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      const x = w * su;
      const z = cu > 0 ? d * (0.3 * cu - 0.56 * cu * cu) + d * 0.08 : d * cu * 1.05;
      pos.push(x, v * H, z);
      const pink = smooth(0.32, 0.62, cu) * smooth(0.08, 0.2, v) * (1 - smooth(0.76, 0.92, v));
      const rim = smooth(-0.2, -0.55, cu) * smooth(0.38, 0.72, v);
      c.copy(gold);
      mixc(c, dark, rim * 0.92);
      mixc(c, inner, pink);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i, b = a + seg + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  weldNormals(g);
  return g;
}

function limbGeometry(rTop, rBot, len, seg, q, rows = 4) {
  const pts = [];
  const n = [6, 8, 10][q];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push([rBot * Math.sin(a), -len - rBot * Math.cos(a)]); }
  for (let i = 1; i < rows; i++) { const t = i / rows; pts.push([lerp(rBot, rTop, Math.pow(t, 1.5)), -len + len * t]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - (i / n) * Math.PI / 2; pts.push([rTop * Math.sin(a), rTop * Math.cos(a)]); }
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg);
  g.computeVertexNormals();
  weldNormals(g);
  return g;
}

function pawGeometry(q, sx, sy, sz) {
  const seg = [14, 20, 28][q];
  const flat = (g, k) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i);
      if (y < -0.45 * k) y = -0.45 * k + (y + 0.45 * k) * 0.32;
      p.setY(i, y);
    }
  };
  const palm = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  flat(palm, 1);
  palm.scale(sx, sy, sz * 0.9);
  palm.translate(0, 0, -sz * 0.08);
  const toes = [-1, 0, 1].map((k) => {
    const t = new THREE.SphereGeometry(1, Math.round(seg * 0.6), Math.round(seg * 0.45));
    flat(t, 1);
    t.scale(sx * 0.4, sy * 0.78, sz * 0.38);
    t.translate(k * sx * 0.58, -sy * 0.2, sz * (0.58 - Math.abs(k) * 0.1));
    return t;
  });
  const g = merge([palm, ...toes]);
  g.computeVertexNormals();
  weldNormals(g);
  return g;
}

// ------------------------------------------------------------------ the jaguar
export class Jaguar extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [26, 40, 60][q];
    this.headHeight = 2.38;
    this.extent = { width: 1.58, height: 2.34 };

    const gold = new THREE.Color(options.color || GOLD);
    const spot = new THREE.Color(SPOT);
    const cream = new THREE.Color(CREAM);
    const pink = new THREE.Color(PINK);
    this.colors = { gold, spot, cream, pink };

    const vinylParams = {
      roughness: 0.48, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.44,
      sheen: 0.26, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffdfa0), envMapIntensity: 0.82,
    };
    const goldMat = new THREE.MeshPhysicalMaterial({ color: gold, ...vinylParams });
    const creamMat = new THREE.MeshPhysicalMaterial({ color: cream, ...vinylParams });

    this.body = new THREE.Group();
    this.body.scale.setScalar(1.08);
    this.root.add(this.body);

    // --- body: plump sitting jaguar cub with painted rosettes ------------------------
    const pts = profile([[0.0, 0.0], [0.245, 0.012], [0.35, 0.068], [0.385, 0.175], [0.378, 0.305], [0.35, 0.44],
      [0.33, 0.57], [0.318, 0.71], [0.295, 0.815], [0.255, 0.905], [0.15, 0.98], [0.0, 1.01]].map(([r, y]) => [r, y * 0.8]), 56);
    this.pts = pts;
    const bodyGeo = latheBody(pts, { segments: seg, depth: 0.82, front: 0.95 });
    const bodyMap = paint([128, 256, 512][q], [128, 256, 512][q], (u, v, col) => {
      const lon = (u - 0.5) * Math.PI * 2;
      const y = pts[Math.round(v * (pts.length - 1))].y / 0.72;
      col.copy(gold);
      // cream belly/chest
      const chest = Math.hypot(lon / 0.65, (y - 0.56) / 0.46);
      const bellyA = (1 - smooth(0.5, 0.95, chest)) * 0.9;
      mixc(col, cream, bellyA);
      // procedural rosettes across sides and back
      if (bellyA < 0.65) {
        let s = 0;
        const ros = [
          [-1.2, 0.65, 0.22, 0.4], [-1.7, 0.42, 0.24, 1.2], [-1.1, 0.3, 0.2, 2.1],
          [1.2, 0.62, 0.23, 0.8], [1.75, 0.44, 0.25, 1.7], [1.15, 0.28, 0.21, 2.8],
          [2.45, 0.66, 0.24, 0.3], [-2.5, 0.64, 0.23, 1.5], [3.0, 0.46, 0.26, 2.2],
          [-2.35, 0.36, 0.22, 0.9], [2.4, 0.34, 0.21, 3.1],
        ];
        for (const [cx, cy, r, sd] of ros) {
          s = Math.max(s, rosetteMask(lon, y, cx, cy, r, sd));
        }
        mixc(col, spot, s * 0.92 * (1 - bellyA));
      }
    });
    const bodyMat = new THREE.MeshPhysicalMaterial({ map: bodyMap, ...vinylParams });
    this.bones = boneChain([0, 0.36, 0.72]);
    skinByHeight(bodyGeo, [
      (y) => 1 - smooth(0.14, 0.5, y),
      (y) => smooth(0.14, 0.5, y) * (1 - smooth(0.59, 0.74, y)),
      (y) => smooth(0.14, 0.5, y) * smooth(0.59, 0.74, y),
    ]);
    const skinned = new THREE.SkinnedMesh(bodyGeo, bodyMat);
    skinned.add(this.bones[0]);
    skinned.bind(new THREE.Skeleton(this.bones));
    skinned.frustumCulled = false;
    this.body.add(skinned);
    const [hips, chest, neck] = this.bones;
    this.hips = hips; this.chest = chest; this.neck = neck;

    // --- colorful Amazonian beaded necklace + golden pendant -------------------------
    const beadColors = [0xd63c30, 0xf2b735, 0x2b8a6e, 0x3b6ea5, 0x7b4c2d];
    const beadGeo = new THREE.SphereGeometry(0.025, 10, 8);
    const beadMats = beadColors.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6 }));
    const collarGroup = new THREE.Group();
    collarGroup.position.set(0, 0.025, 0.02);
    collarGroup.rotation.x = 0.14;
    const beadCount = 24;
    for (let i = 0; i < beadCount; i++) {
      const a = (i / beadCount) * Math.PI * 2;
      const b = new THREE.Mesh(beadGeo, beadMats[i % beadMats.length]);
      b.position.set(Math.sin(a) * 0.275, 0, Math.cos(a) * 0.26);
      collarGroup.add(b);
    }
    neck.add(collarGroup);

    this.pendantPivot = new THREE.Group();
    this.pendantPivot.position.set(0, -0.015, 0.285);
    neck.add(this.pendantPivot);
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc99c4a, metalness: 0.82, roughness: 0.28 });
    const pendant = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 18), bronzeMat);
    pendant.rotation.x = Math.PI / 2;
    pendant.position.y = -0.06;
    this.pendantPivot.add(pendant);
    this.pendantSwing = { x: new Spring(90, 6), z: new Spring(90, 6) };

    // --- haunches + hind paws with pink pads -----------------------------------------
    const haunchGeo = new THREE.SphereGeometry(1, seg / 2, Math.round(seg * 0.4));
    const hindPawGeo = pawGeometry(q, 0.11, 0.075, 0.15);
    const padMat = new THREE.MeshPhysicalMaterial({ color: 0xd99499, roughness: 0.45, clearcoat: 0.35 });
    const padGeo = merge([
      (() => { const g = new THREE.SphereGeometry(0.048, 10, 8); g.scale(1, 0.3, 0.82); g.translate(0, -0.025, 0.02); return g; })(),
      ...[-1, 0, 1].map((k) => { const g = new THREE.SphereGeometry(0.019, 8, 6); g.scale(1, 0.3, 1.1); g.translate(k * 0.036, -0.025, 0.075 - Math.abs(k) * 0.012); return g; }),
    ]);
    for (const side of [-1, 1]) {
      const h = new THREE.Mesh(haunchGeo, goldMat);
      h.scale.set(0.195, 0.195, 0.29);
      h.position.set(side * 0.265, 0.17, -0.03);
      h.rotation.set(-0.24, 0, side * 0.11);
      hips.add(h);
      const hp = new THREE.Mesh(hindPawGeo, creamMat);
      hp.position.set(side * 0.3, 0.06, 0.18);
      hp.rotation.set(0.25, side * 0.18, 0);
      hp.add(new THREE.Mesh(padGeo, padMat));
      hips.add(hp);
    }

    // --- head (golden with cream muzzle and painted forehead/cheek spots) ------------
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, HEAD_PIVOT, 0.04);
    neck.add(this.headPivot);
    const hseg = [32, 48, 72][q];
    const headGeo = new THREE.SphereGeometry(1, hseg, Math.round(hseg * 0.75), Math.PI * 1.5);
    const hp = headGeo.attributes.position;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < hp.count; i++) {
      headShape(hp.getX(i), hp.getY(i), hp.getZ(i), tmp);
      hp.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    headGeo.computeVertexNormals();
    weldNormals(headGeo);
    const headMap = paint([256, 512, 1024][q], [128, 256, 512][q], (u, v, col) => {
      const lon = (u - 0.5) * Math.PI * 2, lat = (v - 0.5) * Math.PI;
      col.copy(gold);
      const X = lon * Math.cos(lat), Y = lat;
      // cream muzzle and lower cheeks
      const muz = Math.hypot(X / 0.48, (Y + 0.68) / 0.38);
      mixc(col, cream, (1 - smooth(0.45, 1.0, muz)) * 0.94);
      // forehead spots and cheek rosettes
      let s = 0;
      const dots = [
        [0, 0.68, 0.055, 0.048], [-0.18, 0.76, 0.052, 0.046], [0.18, 0.76, 0.052, 0.046],
        [-0.36, 0.62, 0.05, 0.044], [0.36, 0.62, 0.05, 0.044],
        [0, 0.48, 0.036, 0.032], [-0.12, 0.52, 0.032, 0.028], [0.12, 0.52, 0.032, 0.028],
        [-0.78, -0.05, 0.06, 0.052], [0.78, -0.05, 0.06, 0.052],
        [-0.92, -0.25, 0.055, 0.048], [0.92, -0.25, 0.055, 0.048],
      ];
      for (const [cx, cy, rx, ry] of dots) s = Math.max(s, dotMask(X, Y, cx, cy, rx, ry));
      // tiny whisker dots on muzzle
      for (const side of [-1, 1]) {
        s = Math.max(s, dotMask(X, Y, side * 0.16, -0.58, 0.018, 0.018) * 0.7);
        s = Math.max(s, dotMask(X, Y, side * 0.24, -0.62, 0.018, 0.018) * 0.7);
      }
      // larger rosettes on sides/back of head
      s = Math.max(s, rosetteMask(X, Y, -0.95, 0.22, 0.18, 0.5));
      s = Math.max(s, rosetteMask(X, Y, 0.95, 0.22, 0.18, 1.4));
      s = Math.max(s, rosetteMask(X, Y, -1.4, -0.05, 0.2, 2.2));
      s = Math.max(s, rosetteMask(X, Y, 1.4, -0.05, 0.2, 0.9));
      mixc(col, spot, s * 0.92);
    });
    const headMat = new THREE.MeshPhysicalMaterial({ map: headMap, ...vinylParams });
    this.headMesh = new THREE.Mesh(headGeo, headMat);
    this.headMesh.position.y = HEAD_UP;
    this.headPivot.add(this.headMesh);
    const head = this.headMesh;
    this.surface = new FaceSurface([80, 96, 112][q]);

    this.setupFace(head, q, gold);

    // cute little fur tuft on crown
    const tuftGeo = merge([-0.08, 0.04].map((tx, k) => {
      const c = new THREE.ConeGeometry(0.055, 0.17 - k * 0.03, 9, 1);
      c.translate(0, 0.07, 0);
      c.rotateZ(0.28 - k * 0.35);
      c.rotateX(-0.35);
      c.translate(tx, 0.52, 0.18 - k * 0.03);
      return c;
    }));
    head.add(new THREE.Mesh(tuftGeo, goldMat));

    // rounded ears on springs
    const earGeo = jaguarEarGeometry(q, gold, spot, new THREE.Color(0xe69aa0));
    const earMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, ...vinylParams, side: THREE.DoubleSide });
    this.ears = [];
    for (const side of [-1, 1]) {
      const base = new THREE.Group();
      base.position.set(side * 0.38, 0.35, -0.02);
      base.rotation.set(-0.1, side * -0.22, side * -0.45);
      head.add(base);
      const joint = new THREE.Group();
      base.add(joint);
      joint.add(new THREE.Mesh(earGeo, earMat));
      this.ears.push({ side, joint, fold: new Spring(110, 10), flat: new Spring(110, 10), turn: new Spring(90, 9) });
    }

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 0.86, 0);
    head.add(this.bubbleAnchor);

    // --- front legs (two-bone IK + round toe paws) -----------------------------------
    const legGeo = limbGeometry(0.132, 0.092, L1 + L2, seg / 2, q, [10, 14, 18][q]);
    skinByHeight(legGeo, [
      (y) => smooth(-L1 - 0.07, -L1 + 0.07, y),
      (y) => 1 - smooth(-L1 - 0.07, -L1 + 0.07, y),
    ]);
    const pawGeo = pawGeometry(q, 0.12, 0.08, 0.15);
    this.legs = [];
    for (const side of [-1, 1]) {
      const legMesh = new THREE.SkinnedMesh(legGeo, goldMat);
      legMesh.position.set(side * 0.16, 0.22, 0.18);
      legMesh.frustumCulled = false;
      chest.add(legMesh);
      const shoulder = new THREE.Bone();
      shoulder.rotation.order = "ZYX";
      legMesh.add(shoulder);
      const elbow = new THREE.Bone();
      elbow.position.y = -L1;
      shoulder.add(elbow);
      const wrist = new THREE.Bone();
      wrist.position.y = -L2;
      elbow.add(wrist);
      legMesh.bind(new THREE.Skeleton([shoulder, elbow]));
      const paw = new THREE.Mesh(pawGeo, creamMat);
      paw.position.set(0, -0.035, 0.035);
      wrist.add(paw);
      this.legs.push({ side, base: legMesh.position, shoulder, elbow, wrist, target: new THREE.Vector3(), pitch: 0 });
    }

    // --- tail: long ringed jaguar tail with dark tip on springs ----------------------
    const tailPts = profile([[0.0, -0.08], [0.056, -0.07], [0.078, 0.0], [0.07, 0.3], [0.065, 0.6], [0.062, 0.9],
      [0.058, 1.0], [0.036, 1.06], [0.0, 1.08]].map(([r, y]) => [r, y * TAIL_LEN / 1.08]), 40);
    const tailGeo = new THREE.LatheGeometry(tailPts, [10, 14, 20][q]);
    const tailMap = paint(32, [128, 256, 256][q], (u, v, col) => {
      col.copy(gold);
      const y = tailPts[Math.round(v * (tailPts.length - 1))].y / TAIL_LEN;
      const ring = Math.abs(((y * 7.5) % 1) - 0.5);
      if (y > 0.14 && y < 0.86) mixc(col, spot, (1 - smooth(0.14, 0.24, ring)) * 0.9);
      else if (y >= 0.86) mixc(col, spot, 0.95);
    });
    const tailMat = new THREE.MeshPhysicalMaterial({ map: tailMap, ...vinylParams });
    const step = TAIL_LEN / TAIL_BONES;
    const heights = Array.from({ length: TAIL_BONES }, (_, i) => i * step);
    this.tailBones = boneChain(heights);
    skinByHeight(tailGeo, heights.map((h, i) => (y) => {
      if (i === 0 && y <= h) return 1;
      if (i === TAIL_BONES - 1 && y >= h) return 1;
      return Math.max(0, 1 - Math.abs(y - h) / step);
    }));
    const tail = new THREE.SkinnedMesh(tailGeo, tailMat);
    tail.position.set(0.16, 0.15, -0.3);
    hips.add(tail);
    tail.add(this.tailBones[0]);
    tail.bind(new THREE.Skeleton(this.tailBones));
    tail.frustumCulled = false;
    this.tail = tail;
    this.tailRest = this.tailBones.map((_, i) => (i === 0 ? 0 : -[0, 0.04, 0.12, 0.24, 0.34, 0.36, 0.32, 0.26, 0.2, 0.16][i]));
    this.tailSprings = this.tailBones.map((_, i) => ({ z: new Spring(70 - i * 3, 8), x: new Spring(70 - i * 3, 8) }));

    // --- runtime state ---------------------------------------------------------------
    this.pupil = { r: 0.58, slit: 1 };
    this.prevHead = new THREE.Vector3();
    this.headVel = new THREE.Vector3();
    this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.v3 = new THREE.Vector3();
    this.pose = { yaw: 0, pitch: 0, roll: 0 };

    this.director.register({
      tailWag: { duration: 2.6, weight: 1.3, cooldown: 9, states: ["idle", "speaking"] },
      earTwitch: { duration: 0.9, weight: 1.5, cooldown: 5, states: ["idle", "speaking", "listening"] },
      slowBlink: { duration: 2.0, weight: 1.0, cooldown: 14 },
      headTilt: { duration: 2.2, weight: 1.1, cooldown: 10, states: ["idle", "listening"] },
      roar: { duration: 1.6, weight: 0.7, cooldown: 20 },
      pawRaise: { duration: 2.3, weight: 0.75, cooldown: 17 },
      explainPaw: { duration: 1.7, weight: 1.5, cooldown: 4, states: ["speaking"] },
    });
    this.setPersona({
      idleMoods: { happy: 2, thinking: 1.2, surprised: 0.9, laugh: 0.7, annoyed: 1.0 },
      moodGestures: { happy: "slowBlink", thinking: "headTilt", surprised: "earTwitch", laugh: "roar", annoyed: "earTwitch" },
      speechGestures: { happy: "tailWag", thinking: "explainPaw", surprised: "earTwitch", laugh: "tailWag", annoyed: "roar" },
    });
  }

  setupFace(head, q, gold) {
    const S = this.surface;
    const eyeR = 0.215;
    this.eyeUniforms = {
      pupilR: { value: 0.58 }, pupilShape: { value: new THREE.Vector2(1, 1) }, irisR: { value: 0.83 },
      irisInner: { value: new THREE.Color(0x6b3a10) }, irisOuter: { value: new THREE.Color(0xc47e28) },
      irisRing: { value: new THREE.Color(0x2e1506) }, irisLight: { value: new THREE.Color(0xf0b24a) },
      sclera: { value: new THREE.Color(0xf8f2e8) },
    };
    const eyeMat = eyeMaterial(this.eyeUniforms);
    const lidMat = new THREE.MeshPhysicalMaterial({ color: gold, roughness: 0.48, clearcoat: 0.25, side: THREE.DoubleSide });
    const lashMat = new THREE.MeshStandardMaterial({ color: 0x24140a, roughness: 0.5 });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lashGeo = lashGeometry(eyeR * 1.035, q);

    for (const side of [-1, 1]) {
      const ex = side * 0.295, ey = 0.01;
      const eye = new JaguarEye({ radius: eyeR, mat: eyeMat, lidMat, lashMat, lashGeo, shineMat, side, quality: q });
      eye.group.position.set(ex, ey, S.z(ex, ey) - eyeR * 0.4);
      eye.group.rotation.set(-0.06, side * 0.35, 0);
      eye.group.scale.set(1, 1.08, 0.52);
      head.add(eye.group);
      this.eyes.push(eye);
      const blush = new THREE.Mesh(this.surfaceDisc(side * 0.42, -0.23, 0.078, 0.048, 20, 0.004),
        new THREE.MeshBasicMaterial({ color: 0xe88b90, transparent: true, opacity: 0.14, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      head.add(blush);
      (this.blush ??= []).push(blush);
    }

    // soft pink nose
    const ng = new THREE.SphereGeometry(1, 20, 14);
    const np = ng.attributes.position;
    for (let i = 0; i < np.count; i++) {
      const x = np.getX(i), y = np.getY(i), z = np.getZ(i);
      const w = 0.5 + 0.5 * (y + 1) / 2;
      np.setXYZ(i, x * 0.095 * w * 1.15, y * 0.052 - (1 - Math.abs(x)) * 0.006, z * 0.048);
    }
    ng.computeVertexNormals();
    this.nose = new THREE.Mesh(ng, new THREE.MeshPhysicalMaterial({ color: PINK, roughness: 0.34, clearcoat: 0.72, clearcoatRoughness: 0.22 }));
    const nyy = -0.21;
    this.nose.position.set(0, nyy, S.z(0, nyy) + 0.008);
    this.nose.rotation.x = -0.22;
    head.add(this.nose);

    this.mouth = new JaguarMouth(S, 0, -0.295, q, { line: 0x3f2014, inner: 0x52121e, tongue: 0xec727e });
    head.add(this.mouth.group);

    this.marks = { chin: this._marker(head, 0.0, -0.46, 0.11), mouth: this._marker(head, 0.04, -0.32, 0.1) };
  }

  _marker(head, x, y, out) {
    const o = new THREE.Object3D();
    o.position.set(x, y, this.surface.z(x, y) + out);
    head.add(o);
    return o;
  }

  surfaceDisc(cx, cy, rx, ry, segs, off) {
    const S = this.surface;
    const pos = [cx, cy, S.z(cx, cy) + off];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * Math.PI * 2, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      pos.push(x, y, S.z(x, y) + off);
      if (i > 0) idx.push(0, i, i + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  }

  update(dt, t, state) {
    this.dt = dt;
    super.update(dt, t, state);
  }

  hear(text) {
    if (text) this.director.play("earTwitch", true);
  }

  applyFace(t) {
    const d = this.director, g = d.curve(), c = this.cur;
    let force = 0, squint = 0;
    if (g.name === "slowBlink") force = smooth(0.05, 0.4, g.p) * (1 - smooth(0.62, 0.95, g.p));
    if (g.name === "roar") squint = 0.3 * bumpS(g.p, 0.15, 0.8);
    if (d.state === "paused") force = Math.max(force, 0.25 * d.w.paused);
    for (const eye of this.eyes) {
      eye.force = force;
      eye.squint = squint;
      eye.extraTilt = 0;
    }
    this.mouth.roar = g.name === "roar" ? bumpS(g.p, 0.12, 0.8) : 0;
    super.applyFace(t);
    let pr = 0.58 + c.wide * 0.14 + d.w.listening * 0.06;
    let slit = 1;
    if (this.emotion === "annoyed") { pr -= 0.08; slit = 0.62; }
    const fdt = this.dt ?? 1 / 60;
    this.pupil.r = damp(this.pupil.r, Math.min(0.76, pr), 5, fdt);
    this.pupil.slit = damp(this.pupil.slit, slit, 5, fdt);
    this.eyeUniforms.pupilR.value = this.pupil.r;
    this.eyeUniforms.pupilShape.value.set(this.pupil.slit, 1);
    const glow = 0.12 + clamp01((c.smile - 0.35) * 1.4) * 0.34;
    for (const b of this.blush) b.material.opacity = glow;
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director, w = d.w, a = d.amp;
    const act = this.actionCurve();
    const g = d.curve();
    const talking = c.speak;
    const still = d.state === "emergency";
    const side = d.gesture ? (d.gesture.side ??= d.rng() < 0.5 ? -1 : 1) : 1;
    const calm = still ? 0.15 : 1;

    let jump = 0, squash = 0, spin = 0;
    if (act.name === "celebrate") {
      jump = Math.abs(Math.sin(act.p * Math.PI * (act.gentle ? 1 : 2))) * (act.gentle ? 0.08 : 0.26);
      spin = act.gentle ? 0 : smooth(0.5, 0.95, act.p) * Math.PI * 2;
    }
    if (act.name === "surprised") { jump = act.s * (act.gentle ? 0.05 : 0.18); squash = -act.s * 0.05; }
    if (act.name === "happy") jump = Math.abs(Math.sin(act.p * Math.PI * 2)) * 0.05;
    if (act.name === "laugh") squash = Math.sin(t * 26) * 0.022 * act.s;
    squash += d.breath * 0.008 * a * calm + talking * 0.01;
    this.root.position.y = damp(this.root.position.y, jump, 16, dt);
    if (spin) this.body.rotation.y = spin;
    else {
      const ry = this.body.rotation.y;
      this.body.rotation.y = damp(Math.atan2(Math.sin(ry), Math.cos(ry)), d.head.x * 0.12 * calm, 4, dt);
    }
    this.body.rotation.z = damp(this.body.rotation.z, d.lean.x * 0.035 * a * calm, 4, dt);
    this.hips.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);

    let chestX = d.lean.z * 0.05 * a + w.listening * 0.07 - w.paused * 0.03 + w.reading * 0.04;
    let chestZ = d.lean.x * 0.03;
    if (g.name === "pawRaise") chestZ -= 0.05 * g.s;
    if (act.name === "laugh") chestX -= 0.12 * act.s;
    this.chest.rotation.x = damp(this.chest.rotation.x, chestX * calm, 6, dt);
    this.chest.rotation.z = damp(this.chest.rotation.z, chestZ * calm, 5, dt);
    const breathe = 1 + d.breath * 0.014 * a * calm;
    this.chest.scale.set(breathe, 1, breathe);

    const P = this.pose;
    let yaw = d.head.x * 0.55, pitch = -d.head.y * 0.3 - d.beat * 0.06 - talking * 0.03, roll = c.tilt * 0.8;
    if (w.listening > 0.01) roll += 0.12 * w.listening;
    if (state.phase === "thinking") { roll -= 0.12; pitch -= 0.08; }
    if (g.name === "headTilt") roll += side * 0.32 * g.s;
    if (g.name === "roar") pitch -= 0.18 * bumpS(g.p, 0.1, 0.82);
    if (g.name === "slowBlink") { pitch += 0.07 * g.s; roll += 0.06 * g.s; }
    if (act.name === "confused") roll += 0.3 * act.s;
    if (act.name === "laugh") pitch -= 0.18 * act.s + Math.sin(t * 22) * 0.03 * act.s;
    if (act.name === "surprised") pitch -= 0.08 * act.s;
    if (d.state === "paused") pitch += 0.08 * w.paused;
    P.yaw = damp(P.yaw, yaw * calm, 7, dt);
    P.pitch = damp(P.pitch, pitch * calm, 8, dt);
    P.roll = damp(P.roll, roll * calm, 7, dt);
    this.neck.rotation.set(P.pitch * 0.3, P.yaw * 0.3, P.roll * 0.2);
    this.headPivot.rotation.set(P.pitch * 0.7, P.yaw * 0.7, P.roll * 0.8);

    this.root.updateMatrixWorld(true);
    this.headMesh.getWorldPosition(this.v1);
    this.headVel.copy(this.v1).sub(this.prevHead).divideScalar(Math.max(dt, 1e-3));
    this.prevHead.copy(this.v1);

    const kick = Math.min(dt, 0.05) * 1.4;
    this.pendantSwing.z.v += (-this.headVel.x * 1.6) * kick;
    this.pendantSwing.x.v += (this.headVel.z * 1.2) * kick;
    this.pendantPivot.rotation.set(this.pendantSwing.x.step(0, dt), 0, this.pendantSwing.z.step(0, dt));

    this.animateEars(dt, g, act, side, still);
    this.animateTail(dt, t, g, act, still);
    this.animateLegs(dt, g, act, still);
  }

  animateEars(dt, g, act, side, still) {
    const c = this.cur, d = this.director, w = d.w;
    const perk = Math.max(w.listening, c.wide);
    for (const ear of this.ears) {
      const s = ear.side;
      let fold = -0.1 * perk, flat = 0.06 - 0.08 * perk, turn = -0.08 * perk;
      if (this.emotion === "annoyed") { flat += 0.65; fold += 0.3; }
      if (this.emotion === "laugh") { fold += 0.18; flat += 0.14; }
      flat += w.paused * 0.28; fold += w.paused * 0.1;
      if (g.name === "earTwitch" && s === side) {
        const k = Math.max(bump(g.p, 0.05, 0.35), bump(g.p, 0.45, 0.75));
        fold += 0.4 * k; turn += 0.45 * k; flat += 0.18 * k;
      }
      if (act.name === "surprised") { fold -= 0.22 * act.s; flat -= 0.1 * act.s; }
      if (still) { fold *= 0.3; flat = 0.06; turn *= 0.3; }
      const kick = Math.min(dt, 0.05) * 1.6;
      ear.fold.v += (this.headVel.y * 1.3 - this.headVel.z * 0.6) * kick;
      ear.flat.v += this.headVel.x * s * 1.1 * kick;
      ear.joint.rotation.set(-ear.fold.step(fold, dt), s * ear.turn.step(turn, dt), -s * ear.flat.step(flat, dt));
    }
  }

  animateTail(dt, t, g, act, still) {
    const d = this.director, w = d.w, n = TAIL_BONES;
    let amp = 0.08, freq = 1.1, ampX = 0.06, lift = 0.1;
    if (g.name === "tailWag") { amp += 0.26 * g.s; freq += 0.9 * g.s; ampX += 0.12 * g.s; }
    if (this.emotion === "happy" || this.emotion === "celebrate") { lift = 0.35; amp += 0.04; }
    if (this.emotion === "surprised") { lift = 0.5; amp *= 0.4; }
    if (d.state === "speaking") amp += 0.04 + d.beat * 0.1;
    if (act.name === "laugh") { amp += 0.15 * act.s; freq += 3 * act.s; }
    amp *= d.amp * (1 - w.paused * 0.6);
    ampX *= d.amp * (1 - w.paused * 0.6);
    if (still) { amp = 0.015; ampX = 0.01; freq = 0.6; lift = 0; }
    this.tailPhase = (this.tailPhase ?? 0) + dt * freq * Math.PI * 2;
    const ph = this.tailPhase;
    for (let i = 0; i < n; i++) {
      const b = this.tailBones[i], sp = this.tailSprings[i];
      const k = i / (n - 1);
      let tz = this.tailRest[i] + amp * Math.sin(ph - i * 0.55) * (0.35 + k);
      let tx = ampX * Math.sin(ph * 0.7 - i * 0.4) * (0.3 + k);
      if (i === 0) { tz = -1.68 + lift * 0.85 + amp * 0.65 * Math.sin(ph + 0.6); tx = -0.3 + tx * 0.5; }
      else if (i < 4) tz += lift * 0.1;
      b.rotation.z = sp.z.step(tz, dt);
      b.rotation.x = i === 0 ? 0 : sp.x.step(tx, dt);
      if (i === 0) b.rotation.y = sp.x.step(tx, dt);
    }
  }

  solveLeg(leg, target, pitch) {
    const T = this.v3.copy(target).sub(leg.base);
    let phi = Math.abs(T.y) > 1e-4 ? Math.atan(-T.x / T.y) : 0;
    phi = THREE.MathUtils.clamp(phi, -1.0, 1.0);
    const yp = -T.x * Math.sin(phi) + T.y * Math.cos(phi);
    const D = THREE.MathUtils.clamp(Math.hypot(yp, T.z), 0.08, L1 + L2 - 0.002);
    const thT = Math.atan2(-T.z, -yp);
    const gam = Math.acos(THREE.MathUtils.clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const del = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    const al = thT + gam, be = -(Math.PI - del);
    leg.shoulder.rotation.set(al, 0, phi);
    leg.elbow.rotation.x = be;
    leg.wrist.rotation.x = pitch - (al + be) - (this.chest.rotation.x + this.hips.rotation.x);
  }

  _lift(s, dx, dy, dz, weight, pawPitch) {
    if (weight <= 0.001) return;
    const m = this.v2.set(s * 0.165 + dx * s, 0.086 + dy, 0.32 + dz);
    this.body.localToWorld(m);
    this.v1.lerp(m, weight);
    this._pitch = lerp(this._pitch, pawPitch, weight);
  }

  animateLegs(dt, g, act, still) {
    const d = this.director;
    const v = this.v1;
    const thinkW = d.state === "thinking" ? d.w.thinking : 0;
    for (const leg of this.legs) {
      const s = leg.side;
      v.set(s * 0.165, 0.086, 0.32);
      this.body.localToWorld(v);
      this._pitch = 0;
      if (!still) {
        const main = s > 0;
        if (main) {
          if (g.name === "pawRaise") this._lift(s, 0.03, 0.58 + Math.sin(g.t * 7) * 0.03 * g.s, 0.2, g.s, -1.42 + Math.sin(g.t * 7) * 0.3);
          if (g.name === "explainPaw") this._lift(s, 0.0, 0.28 + Math.sin(g.t * 6) * 0.05, 0.12, g.s, -0.9);
          if (thinkW > 0.01) {
            const m = this.v2;
            this.marks.chin.getWorldPosition(m);
            m.z += 0.06;
            v.lerp(m, thinkW * 0.9);
            this._pitch = lerp(this._pitch, -1.9, thinkW * 0.9);
          }
        }
        if (act.name === "celebrate") this._lift(s, 0.04, 0.5, 0.15, act.s, -1.3);
        if (act.name === "surprised") this._lift(s, 0.03, 0.2, 0.08, act.s * 0.7, -0.8);
      }
      this.chest.worldToLocal(v);
      if (!leg.ready) { leg.target.copy(v); leg.ready = true; }
      leg.target.lerp(v, 1 - Math.exp(-14 * dt));
      leg.pitch = damp(leg.pitch, this._pitch, 12, dt);
      this.solveLeg(leg, leg.target, leg.pitch);
    }
  }
}

function bumpS(p, a, b) { return smooth(a, a + (b - a) * 0.3, p) * (1 - smooth(b - (b - a) * 0.3, b, p)); }
