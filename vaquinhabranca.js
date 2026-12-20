// Vaquinha Branca — pure white cartoon cow (original procedural model). Premium vinyl-toy
// look after the reference: a big round white head with enormous glossy dark-amber eyes,
// short curved cream horns, floppy white ears with rosy insides, a wide pink muzzle with
// nostrils over a "ω" mouth, a red collar with a swaying brass bell, a small sitting white
// body with light taupe-pink hooves and a thin white tail with a fluffy tuft on springs.
import * as THREE from "../../vendor/three/three.module.js";
import { Character, Spring, clamp01, damp, smooth } from "../rig.js";
import { boneChain, latheBody, profile, skinByHeight } from "./shapes.js";

const WHITE = 0xfaf7f2;
const HOOF = 0xcbb6b2;
const MUZZLE = 0xf2b5ba;
const HORN = 0xe8d9be;
const HEAD_PIVOT = 0.15;
const HEAD_UP = 0.4;
const TAIL_BONES = 8;
const TAIL_LEN = 0.92;
const L1 = 0.255, L2 = 0.235; // front leg: upper / lower

const lerp = THREE.MathUtils.lerp;

// ------------------------------------------------------------------ helpers
const mixc = (col, other, a) => {
  if (a <= 0) return;
  col.r += (other.r - col.r) * a; col.g += (other.g - col.g) * a; col.b += (other.b - col.b) * a;
};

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
function headShape(x, y, z, out) {
  const cheek = Math.exp(-(((y + 0.35) / 0.5) ** 2));
  const top = Math.max(0, y);
  let Y = y * 0.565;
  if (y > 0) Y *= 1 - 0.05 * y * y;
  if (y < -0.5) Y += (y + 0.5) * -0.18 * 0.565;
  const front = Math.max(0, z);
  const muzzle = front ** 3 * Math.exp(-(((y + 0.45) / 0.28) ** 2)) * Math.exp(-((x / 0.44) ** 2));
  const brow = front ** 2 * Math.exp(-(((y - 0.08) / 0.32) ** 2));
  const sx = 0.62 * (1 + 0.13 * cheek + 0.1 * top * (1 - top));
  out.set(x * sx, Y, z * 0.57 * (1 + 0.06 * cheek) + muzzle * 0.045 - brow * 0.012);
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
  vec3 col = mix(irisInner, irisOuter, smoothstep(0.2, 0.95, t));
  float low = smoothstep(0.15, -0.85, p.y / irisR);
  col = mix(col, irisLight, low * 0.7 * (1.0 - smoothstep(0.68, 1.0, t)));
  col = mix(col, irisRing, smoothstep(0.8, 1.0, t));
  float ang = atan(p.y, p.x);
  col *= 0.92 + 0.08 * sin(ang * 18.0) * smoothstep(0.3, 0.7, t);
  float pr = length(vec2(p.x / pupilShape.x, p.y / pupilShape.y));
  float pupilM = 1.0 - smoothstep(pupilR - aa * 1.4, pupilR + aa * 1.4, pr);
  diffuseColor.rgb = mix(sclera, col, irisM);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.012, 0.008), pupilM);
}`);
  };
  m.customProgramCacheKey = () => "cow-eye";
  return m;
}

function lashGeometry(r, q) {
  const arc = Math.PI * 1.02;
  const t = new THREE.TorusGeometry(r, r * 0.032, [5, 6, 8][q], [16, 24, 36][q], arc);
  t.scale(1, 1, 1.5);
  t.rotateZ(Math.PI / 2 - arc / 2);
  t.rotateX(Math.PI / 2);
  return t;
}

class CowEye {
  constructor({ radius, mat, lidMat, lashMat, lashGeo, shineMat, side, quality }) {
    const seg = [18, 28, 44][quality];
    this.radius = radius;
    this.group = new THREE.Group();
    this.ball = new THREE.Group();
    this.group.add(this.ball);
    this.ball.add(new THREE.Mesh(new THREE.SphereGeometry(radius, seg, Math.round(seg * 0.75)), mat));
    const shine = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.19, 12, 8), shineMat);
    shine.scale.set(1, 1.2, 0.35);
    shine.position.set(radius * 0.32, radius * 0.36, radius * 0.87);
    const shine2 = new THREE.Mesh(shine.geometry, shineMat);
    shine2.scale.set(0.45, 0.45, 0.2);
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

// ------------------------------------------------------------------ mouth (on the pink muzzle)
class CowMouth {
  constructor(muzzlePos, muzzleRadius, quality, colors) {
    this.cx = muzzlePos.x; this.cy = muzzlePos.y; this.cz = muzzlePos.z;
    this.rx = muzzleRadius.x; this.ry = muzzleRadius.y; this.rz = muzzleRadius.z;
    const N = [8, 11, 15][quality];
    this.n = 2 * N + 1;
    this.nt = N + 1;
    this.group = new THREE.Group();
    this.group.position.set(0, -0.055, 0);
    const n = this.n;
    this.ux = new Float32Array(n); this.uy = new Float32Array(n);
    this.bx = new Float32Array(n); this.by = new Float32Array(n);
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
    [0, n].forEach((o) => strip(n).forEach((v) => lineIdx.push(v + o * 2)));
    this.lines = mk(2 * n * 2, lineIdx, colors.line, 3);
    this.inner = mk(n * 2, strip(n), colors.inner, 1);
    this.tongue = mk(this.nt * 2, strip(this.nt), colors.tongue, 2);
    this.moo = 0;
    this.open = 0;
  }

  _z(x, y) {
    const yy = y - 0.055;
    const u = clamp01(1 - (x / this.rx) ** 2 - (yy / this.ry) ** 2);
    return Math.sqrt(u) * this.rz;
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
        arr[i] = x; arr[i + 1] = y; arr[i + 2] = this._z(x, y) + off;
      }
    }
  }

  set({ open, smile, frown, round }) {
    const moo = this.moo;
    open = Math.max(open, moo * 0.78);
    round = Math.max(round * 0.7, moo * 0.65);
    smile = smile * (1 - moo * 0.8);
    this.open = open;
    const n = this.n, N = (n - 1) / 2;
    const W = 0.095 * (1 + 0.2 * smile - 0.26 * round - 0.08 * frown + 0.05 * open);
    const h = 0.022 * (0.65 + 0.55 * smile) * (1 - 0.35 * round) - 0.036 * frown;
    const corner = 0.012 * smile - 0.014 * frown;
    const depth = open * 0.1 * (1 + 0.28 * round);
    const pw = 0.6 + 1.1 * (1 - round);
    for (let k = 0; k < n; k++) {
      const s = (k - N) / N, a = Math.abs(s);
      const x = s * W;
      const y = -h * Math.sin(Math.PI * a) + corner * a * a + open * 0.008 * (1 - a * a);
      this.ux[k] = x; this.uy[k] = y;
      this.bx[k] = x * (1 - 0.14 * open);
      this.by[k] = y - depth * Math.pow(Math.max(0, 1 - a * a), 1 / pw);
    }
    const lp = this.lines.geometry.attributes.position;
    this._ribbon(lp.array, 0, this.ux, this.uy, n, 0.0095, 0.008);
    const lt = 0.0065 * smooth(0.02, 0.12, open);
    this._ribbon(lp.array, n * 2, this.bx, this.by, n, lt, 0.008);
    lp.needsUpdate = true;
    const ip = this.inner.geometry.attributes.position.array;
    for (let k = 0; k < n; k++) {
      const i = k * 6;
      ip[i] = this.ux[k]; ip[i + 1] = this.uy[k]; ip[i + 2] = this._z(ip[i], ip[i + 1]) + 0.005;
      ip[i + 3] = this.bx[k]; ip[i + 4] = this.by[k]; ip[i + 5] = this._z(ip[i + 3], ip[i + 4]) + 0.005;
    }
    this.inner.geometry.attributes.position.needsUpdate = true;
    this.inner.visible = open > 0.015;
    const tH = Math.min(depth * 0.48, 0.036);
    const tp = this.tongue.geometry.attributes.position.array;
    const nt = this.nt;
    for (let k = 0; k < nt; k++) {
      const s = (k / (nt - 1) * 2 - 1) * 0.62;
      const kk = Math.round((s + 1) / 2 * (n - 1));
      const x = this.bx[kk] * 0.9, yb = this.by[kk] + 0.002;
      const yt = Math.min(this.uy[kk] - 0.006, yb + tH * Math.sqrt(Math.max(0, 1 - (s / 0.62) ** 2)));
      const i = k * 6;
      tp[i] = x; tp[i + 1] = yt; tp[i + 2] = this._z(x, yt) + 0.006;
      tp[i + 3] = x; tp[i + 4] = yb; tp[i + 5] = this._z(x, yb) + 0.006;
    }
    this.tongue.geometry.attributes.position.needsUpdate = true;
    this.tongue.visible = open > 0.12;
  }
}

// ------------------------------------------------------------------ parts
function cowEarGeometry(q, outer, inner) {
  const seg = [16, 24, 34][q], rows = [8, 12, 16][q];
  const L = 0.42, W = 0.19, D = 0.068;
  const pos = [], col = [], idx = [];
  const c = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const width = W * Math.sin(Math.pow(v, 0.62) * Math.PI * 0.92 + 0.18) * (1 - 0.25 * v);
    const thick = D * (1 - 0.65 * v) + 0.008;
    const droop = -0.09 * v * v;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      const y = width * su + droop;
      const z = cu > 0 ? thick * (0.28 * cu - 0.5 * cu * cu) : thick * cu;
      pos.push(v * L, y, z);
      const pink = smooth(0.32, 0.62, cu) * smooth(0.12, 0.28, v) * (1 - smooth(0.76, 0.94, v));
      c.copy(outer);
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

function hornGeometry(q) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, 0.09, 0.01),
    new THREE.Vector3(0.025, 0.19, 0.025),
    new THREE.Vector3(-0.01, 0.25, 0.03),
  ]);
  const g = new THREE.TubeGeometry(curve, [8, 12, 16][q], 0.068, [10, 14, 20][q], false);
  const p = g.attributes.position;
  const pt = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = clamp01(p.getY(i) / 0.25);
    curve.getPoint(t, pt);
    const scale = lerp(1.0, 0.2, Math.pow(t, 0.9));
    p.setXYZ(i, pt.x + (p.getX(i) - pt.x) * scale, pt.y + (p.getY(i) - pt.y) * scale, pt.z + (p.getZ(i) - pt.z) * scale);
  }
  const tip = new THREE.SphereGeometry(0.014, 8, 6);
  tip.translate(-0.01, 0.25, 0.03);
  const out = merge([g, tip]);
  out.computeVertexNormals();
  weldNormals(out);
  return out;
}

function limbGeometry(rTop, rBot, len, seg, q, rows = 4) {
  const pts = [];
  const n = [6, 8, 10][q];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push([rBot * Math.sin(a), -len - rBot * Math.cos(a)]); }
  for (let i = 1; i < rows; i++) { const t = i / rows; pts.push([lerp(rBot, rTop, Math.pow(t, 1.4)), -len + len * t]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - (i / n) * Math.PI / 2; pts.push([rTop * Math.sin(a), rTop * Math.cos(a)]); }
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg);
  g.computeVertexNormals();
  weldNormals(g);
  return g;
}

function hoofGeometry(q, r, h, len) {
  const seg = [14, 20, 28][q];
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < -0.4) y = -0.4 + (y + 0.4) * 0.2;
    if (z > 0.2) z *= 1 - 0.14 * Math.exp(-((x / 0.16) ** 2));
    p.setXYZ(i, x * r, y * h, z * len);
  }
  g.computeVertexNormals();
  weldNormals(g);
  return g;
}

// ------------------------------------------------------------------ the white cow
export class Cow extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [26, 40, 60][q];
    this.headHeight = 2.35;
    this.extent = { width: 1.6, height: 2.3 };

    const white = new THREE.Color(options.color || WHITE);
    const hoof = new THREE.Color(HOOF);
    const pink = new THREE.Color(MUZZLE);
    const hornCol = new THREE.Color(HORN);
    this.colors = { white, hoof, pink };

    const vinylParams = {
      roughness: 0.46, metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.42,
      sheen: 0.22, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xffffff), envMapIntensity: 0.85,
    };
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: white, ...vinylParams });
    const hoofMat = new THREE.MeshPhysicalMaterial({ color: hoof, ...vinylParams });
    const hornMat = new THREE.MeshPhysicalMaterial({ color: hornCol, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.3 });

    this.body = new THREE.Group();
    this.body.scale.setScalar(1.08);
    this.root.add(this.body);

    // --- body: plump sitting pure-white calf -----------------------------------------
    const pts = profile([[0.0, 0.0], [0.25, 0.012], [0.36, 0.07], [0.4, 0.18], [0.39, 0.31], [0.36, 0.45],
      [0.335, 0.58], [0.32, 0.72], [0.295, 0.82], [0.25, 0.91], [0.15, 0.98], [0.0, 1.01]].map(([r, y]) => [r, y * 0.8]), 56);
    this.pts = pts;
    const bodyGeo = latheBody(pts, { segments: seg, depth: 0.84, front: 0.96 });
    this.bones = boneChain([0, 0.36, 0.72]);
    skinByHeight(bodyGeo, [
      (y) => 1 - smooth(0.14, 0.5, y),
      (y) => smooth(0.14, 0.5, y) * (1 - smooth(0.59, 0.74, y)),
      (y) => smooth(0.14, 0.5, y) * smooth(0.59, 0.74, y),
    ]);
    const skinned = new THREE.SkinnedMesh(bodyGeo, whiteMat);
    skinned.add(this.bones[0]);
    skinned.bind(new THREE.Skeleton(this.bones));
    skinned.frustumCulled = false;
    this.body.add(skinned);
    const [hips, chest, neck] = this.bones;
    this.hips = hips; this.chest = chest; this.neck = neck;

    // --- red collar + swaying brass bell ---------------------------------------------
    const collarMat = new THREE.MeshPhysicalMaterial({ color: 0xc82820, roughness: 0.38, clearcoat: 0.5 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.026, 12, 32), collarMat);
    collar.rotation.x = Math.PI / 2 - 0.12;
    collar.position.set(0, 0.02, 0.02);
    neck.add(collar);

    this.bellPivot = new THREE.Group();
    this.bellPivot.position.set(0, -0.015, 0.285);
    neck.add(this.bellPivot);
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca944, metalness: 0.85, roughness: 0.24 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16), brassMat);
    ring.position.y = -0.01;
    const bellPts = profile([[0.015, 0.0], [0.04, -0.02], [0.052, -0.06], [0.072, -0.105], [0.066, -0.11], [0.01, -0.105]], 18);
    const bellCup = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 20), brassMat);
    bellCup.position.y = -0.015;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), brassMat);
    clapper.position.y = -0.125;
    this.bellPivot.add(ring, bellCup, clapper);
    this.bellSwing = { x: new Spring(90, 6), z: new Spring(90, 6) };

    // --- haunches + hind hooves (light taupe-pink) -----------------------------------
    const haunchGeo = new THREE.SphereGeometry(1, seg / 2, Math.round(seg * 0.4));
    const hindHoofGeo = hoofGeometry(q, 0.095, 0.088, 0.08);
    for (const side of [-1, 1]) {
      const h = new THREE.Mesh(haunchGeo, whiteMat);
      h.scale.set(0.19, 0.19, 0.28);
      h.position.set(side * 0.26, 0.17, -0.03);
      h.rotation.set(-0.22, 0, side * 0.1);
      hips.add(h);
      const hh = new THREE.Mesh(hindHoofGeo, hoofMat);
      hh.position.set(side * 0.305, 0.075, 0.22);
      hh.rotation.set(0.15, side * 0.14, 0);
      hips.add(hh);
    }

    // --- head (pure white) -----------------------------------------------------------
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
    this.headMesh = new THREE.Mesh(headGeo, whiteMat);
    this.headMesh.position.y = HEAD_UP;
    this.headPivot.add(this.headMesh);
    const head = this.headMesh;
    this.surface = new FaceSurface([80, 96, 112][q]);

    this.setupFace(head, q, white);

    // tuft of hair on the forehead
    const tuftGeo = merge([-0.14, 0, 0.13].map((tx, k) => {
      const c = new THREE.ConeGeometry(0.068 - k * 0.008, 0.22 - k * 0.02, 10, 1);
      c.translate(0, 0.08, 0);
      c.rotateZ(0.45 - k * 0.22);
      c.rotateX(-0.55);
      c.translate(tx * 0.6, 0.46, 0.34 - Math.abs(k - 1) * 0.03);
      return c;
    }));
    head.add(new THREE.Mesh(tuftGeo, whiteMat));

    // short curved cream horns
    const hornGeo = hornGeometry(q);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.scale.x = side;
      horn.position.set(side * 0.27, 0.42, 0.02);
      horn.rotation.set(-0.18, 0, side * -0.22);
      head.add(horn);
    }

    // ears: both white with rosy inner sides
    const earGeo = cowEarGeometry(q, white, new THREE.Color(0xf2a5ad));
    const earMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, ...vinylParams, side: THREE.DoubleSide });
    this.ears = [];
    for (const side of [-1, 1]) {
      const base = new THREE.Group();
      base.position.set(side * 0.56, 0.22, -0.02);
      base.rotation.set(-0.08, side * -0.28, side * -0.18);
      head.add(base);
      const joint = new THREE.Group();
      base.add(joint);
      const ear = new THREE.Mesh(earGeo, earMat);
      ear.scale.x = side;
      joint.add(ear);
      this.ears.push({ side, joint, droop: new Spring(95, 9), sweep: new Spring(85, 8) });
    }

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 0.88, 0);
    head.add(this.bubbleAnchor);

    // --- front legs (pure white + light taupe-pink hooves) ---------------------------
    const legGeo = limbGeometry(0.135, 0.098, L1 + L2, seg / 2, q, [10, 14, 18][q]);
    skinByHeight(legGeo, [
      (y) => smooth(-L1 - 0.07, -L1 + 0.07, y),
      (y) => 1 - smooth(-L1 - 0.07, -L1 + 0.07, y),
    ]);
    const hoofGeo = hoofGeometry(q, 0.115, 0.078, 0.135);
    this.legs = [];
    for (const side of [-1, 1]) {
      const legMesh = new THREE.SkinnedMesh(legGeo, whiteMat);
      legMesh.position.set(side * 0.165, 0.22, 0.18);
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
      const hoof = new THREE.Mesh(hoofGeo, hoofMat);
      hoof.position.set(0, -0.028, 0.025);
      wrist.add(hoof);
      this.legs.push({ side, base: legMesh.position, shoulder, elbow, wrist, target: new THREE.Vector3(), pitch: 0 });
    }

    // --- tail: thin white tail with fluffy white tuft on springs ---------------------
    const tailPts = profile([[0.0, -0.06], [0.036, -0.04], [0.038, 0.0], [0.026, 0.3], [0.022, 0.6],
      [0.022, 0.78], [0.065, 0.88], [0.072, 0.96], [0.035, 1.04], [0.0, 1.08]].map(([r, y]) => [r, y * TAIL_LEN / 1.08]), 40);
    const tailGeo = new THREE.LatheGeometry(tailPts, [10, 14, 20][q]);
    const step = TAIL_LEN / TAIL_BONES;
    const heights = Array.from({ length: TAIL_BONES }, (_, i) => i * step);
    this.tailBones = boneChain(heights);
    skinByHeight(tailGeo, heights.map((h, i) => (y) => {
      if (i === 0 && y <= h) return 1;
      if (i === TAIL_BONES - 1 && y >= h) return 1;
      return Math.max(0, 1 - Math.abs(y - h) / step);
    }));
    const tail = new THREE.SkinnedMesh(tailGeo, whiteMat);
    tail.position.set(0.18, 0.16, -0.32);
    hips.add(tail);
    tail.add(this.tailBones[0]);
    tail.bind(new THREE.Skeleton(this.tailBones));
    tail.frustumCulled = false;
    this.tail = tail;
    this.tailRest = this.tailBones.map((_, i) => (i === 0 ? 0 : -[0, 0.05, 0.18, 0.28, 0.3, 0.22, 0.12, 0.05][i]));
    this.tailSprings = this.tailBones.map((_, i) => ({ z: new Spring(72 - i * 3, 7.5), x: new Spring(72 - i * 3, 7.5) }));

    // --- runtime state ---------------------------------------------------------------
    this.pupil = { r: 0.62, slit: 1 };
    this.prevHead = new THREE.Vector3();
    this.headVel = new THREE.Vector3();
    this.v1 = new THREE.Vector3(); this.v2 = new THREE.Vector3(); this.v3 = new THREE.Vector3();
    this.pose = { yaw: 0, pitch: 0, roll: 0 };

    this.director.register({
      tailWag: { duration: 2.5, weight: 1.4, cooldown: 8, states: ["idle", "speaking"] },
      earFlop: { duration: 1.0, weight: 1.5, cooldown: 5, states: ["idle", "speaking", "listening"] },
      slowBlink: { duration: 2.0, weight: 1.1, cooldown: 13 },
      headTilt: { duration: 2.2, weight: 1.2, cooldown: 9, states: ["idle", "listening"] },
      moo: { duration: 1.8, weight: 0.9, cooldown: 18 },
      bellShake: { duration: 1.6, weight: 0.85, cooldown: 16, states: ["idle", "speaking"] },
      hoofWave: { duration: 2.2, weight: 0.8, cooldown: 16 },
      explainHoof: { duration: 1.6, weight: 1.4, cooldown: 4, states: ["speaking"] },
    });
    this.setPersona({
      idleMoods: { happy: 2.2, thinking: 1, surprised: 1, laugh: 0.8, annoyed: 0.6 },
      moodGestures: { happy: "bellShake", thinking: "headTilt", surprised: "earFlop", laugh: "moo", annoyed: "earFlop" },
      speechGestures: { happy: "tailWag", thinking: "explainHoof", surprised: "earFlop", laugh: "bellShake", annoyed: "headTilt" },
    });
  }

  setupFace(head, q, white) {
    const S = this.surface;
    const eyeR = 0.21;
    this.eyeUniforms = {
      pupilR: { value: 0.62 }, pupilShape: { value: new THREE.Vector2(1, 1) }, irisR: { value: 0.84 },
      irisInner: { value: new THREE.Color(0x4a240e) }, irisOuter: { value: new THREE.Color(0x82441b) },
      irisRing: { value: new THREE.Color(0x261106) }, irisLight: { value: new THREE.Color(0xb86d32) },
      sclera: { value: new THREE.Color(0xfaf5ee) },
    };
    const eyeMat = eyeMaterial(this.eyeUniforms);
    const lidMat = new THREE.MeshPhysicalMaterial({ color: white, roughness: 0.46, clearcoat: 0.28, side: THREE.DoubleSide });
    const lashMat = new THREE.MeshStandardMaterial({ color: 0x241610, roughness: 0.5 });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lashGeo = lashGeometry(eyeR * 1.035, q);

    for (const side of [-1, 1]) {
      const ex = side * 0.295, ey = 0.04;
      const eye = new CowEye({ radius: eyeR, mat: eyeMat, lidMat, lashMat, lashGeo, shineMat, side, quality: q });
      eye.group.position.set(ex, ey, S.z(ex, ey) - eyeR * 0.38);
      eye.group.rotation.set(-0.05, side * 0.34, 0);
      eye.group.scale.set(1, 1.08, 0.52);
      head.add(eye.group);
      this.eyes.push(eye);

      const blush = new THREE.Mesh(this.surfaceDisc(side * 0.43, -0.22, 0.088, 0.058, 20, 0.004),
        new THREE.MeshBasicMaterial({ color: 0xf48b94, transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      head.add(blush);
      (this.blush ??= []).push(blush);
    }

    // --- wide pink vinyl muzzle with nostrils & dynamic "ω" mouth -------------------
    const muzRx = 0.255, muzRy = 0.165, muzRz = 0.155;
    const muzY = -0.235;
    const muzZ = S.z(0, muzY) - 0.02;
    this.muzzleGroup = new THREE.Group();
    this.muzzleGroup.position.set(0, muzY, muzZ);
    head.add(this.muzzleGroup);

    const muzGeo = new THREE.SphereGeometry(1, [20, 32, 44][q], [14, 22, 30][q]);
    muzGeo.scale(muzRx, muzRy, muzRz);
    const muzMat = new THREE.MeshPhysicalMaterial({ color: MUZZLE, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.28 });
    this.muzzleGroup.add(new THREE.Mesh(muzGeo, muzMat));

    const nostrilMat = new THREE.MeshStandardMaterial({ color: 0xa45c63, roughness: 0.7 });
    for (const side of [-1, 1]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), nostrilMat);
      nos.scale.set(0.85, 1.15, 0.55);
      nos.position.set(side * 0.085, 0.048, muzRz * 0.89);
      nos.rotation.set(-0.2, side * 0.3, side * -0.45);
      this.muzzleGroup.add(nos);
    }

    this.mouth = new CowMouth({ x: 0, y: 0, z: 0 }, { x: muzRx, y: muzRy, z: muzRz }, q, { line: 0x4b2620, inner: 0x5c1822, tongue: 0xf07884 });
    this.muzzleGroup.add(this.mouth.group);

    this.marks = { chin: this._marker(head, 0.0, -0.42, 0.12), mouth: this._marker(head, 0.0, -0.28, 0.16) };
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
    if (text) this.director.play("earFlop", true);
  }

  applyFace(t) {
    const d = this.director, g = d.curve(), c = this.cur;
    let force = 0, squint = 0;
    if (g.name === "slowBlink") force = smooth(0.05, 0.4, g.p) * (1 - smooth(0.62, 0.95, g.p));
    if (g.name === "moo") squint = 0.25 * bumpS(g.p, 0.15, 0.85);
    if (d.state === "paused") force = Math.max(force, 0.22 * d.w.paused);
    for (const eye of this.eyes) {
      eye.force = force;
      eye.squint = squint;
      eye.extraTilt = 0;
    }
    this.mouth.moo = g.name === "moo" ? bumpS(g.p, 0.12, 0.82) : 0;
    super.applyFace(t);
    const pr = 0.62 + c.wide * 0.12 + d.w.listening * 0.05 + (this.emotion === "happy" ? 0.04 : 0);
    const fdt = this.dt ?? 1 / 60;
    this.pupil.r = damp(this.pupil.r, Math.min(0.76, pr), 5, fdt);
    this.eyeUniforms.pupilR.value = this.pupil.r;
    const glow = 0.22 + clamp01(c.smile * 0.6) * 0.32;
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
      jump = Math.abs(Math.sin(act.p * Math.PI * (act.gentle ? 1 : 2))) * (act.gentle ? 0.08 : 0.24);
      spin = act.gentle ? 0 : smooth(0.5, 0.95, act.p) * Math.PI * 2;
    }
    if (act.name === "surprised") { jump = act.s * (act.gentle ? 0.05 : 0.16); squash = -act.s * 0.05; }
    if (act.name === "happy") jump = Math.abs(Math.sin(act.p * Math.PI * 2)) * 0.05;
    if (act.name === "laugh") squash = Math.sin(t * 24) * 0.02 * act.s;
    squash += d.breath * 0.008 * a * calm + talking * 0.009;
    this.root.position.y = damp(this.root.position.y, jump, 16, dt);
    if (spin) this.body.rotation.y = spin;
    else {
      const ry = this.body.rotation.y;
      this.body.rotation.y = damp(Math.atan2(Math.sin(ry), Math.cos(ry)), d.head.x * 0.11 * calm, 4, dt);
    }
    this.body.rotation.z = damp(this.body.rotation.z, d.lean.x * 0.032 * a * calm, 4, dt);
    this.hips.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);

    let chestX = d.lean.z * 0.05 * a + w.listening * 0.06 - w.paused * 0.03 + w.reading * 0.04;
    let chestZ = d.lean.x * 0.03;
    if (g.name === "bellShake") chestZ += Math.sin(g.t * 16) * 0.12 * g.s;
    if (act.name === "laugh") chestX -= 0.1 * act.s;
    this.chest.rotation.x = damp(this.chest.rotation.x, chestX * calm, 6, dt);
    this.chest.rotation.z = damp(this.chest.rotation.z, chestZ * calm, 5, dt);
    const breathe = 1 + d.breath * 0.015 * a * calm;
    this.chest.scale.set(breathe, 1, breathe);

    const P = this.pose;
    let yaw = d.head.x * 0.52, pitch = -d.head.y * 0.28 - d.beat * 0.05 - talking * 0.025, roll = c.tilt * 0.78;
    if (w.listening > 0.01) roll += 0.1 * w.listening;
    if (state.phase === "thinking") { roll -= 0.11; pitch -= 0.07; }
    if (g.name === "headTilt") roll += side * 0.3 * g.s;
    if (g.name === "moo") pitch -= 0.2 * bumpS(g.p, 0.1, 0.85);
    if (g.name === "slowBlink") { pitch += 0.06 * g.s; roll += 0.05 * g.s; }
    if (g.name === "bellShake") yaw += Math.sin(g.t * 18) * 0.22 * g.s;
    if (act.name === "confused") roll += 0.28 * act.s;
    if (act.name === "laugh") pitch -= 0.15 * act.s + Math.sin(t * 20) * 0.028 * act.s;
    if (act.name === "surprised") pitch -= 0.08 * act.s;
    if (d.state === "paused") pitch += 0.07 * w.paused;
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
    this.bellSwing.z.v += (-this.headVel.x * 1.8) * kick + (g.name === "bellShake" ? Math.sin(g.t * 20) * 0.6 * g.s : 0);
    this.bellSwing.x.v += (this.headVel.z * 1.2) * kick;
    this.bellPivot.rotation.set(this.bellSwing.x.step(0, dt), 0, this.bellSwing.z.step(0, dt));

    this.animateEars(dt, g, act, side, still);
    this.animateTail(dt, t, g, act, still);
    this.animateLegs(dt, g, act, still);
  }

  animateEars(dt, g, act, side, still) {
    const d = this.director, w = d.w;
    for (const ear of this.ears) {
      const s = ear.side;
      let droop = 0.08 + w.paused * 0.2, sweep = -0.05;
      if (this.emotion === "annoyed") { droop += 0.32; sweep += 0.25; }
      if (this.emotion === "happy") droop -= 0.08;
      if (g.name === "earFlop" && s === side) {
        droop += Math.sin(g.p * Math.PI * 3) * 0.32 * g.s;
        sweep += 0.18 * g.s;
      }
      if (act.name === "surprised") droop -= 0.22 * act.s;
      if (still) { droop *= 0.3; sweep = 0; }
      const kick = Math.min(dt, 0.05) * 1.8;
      ear.droop.v += (this.headVel.y * 1.6) * kick;
      ear.sweep.v += (this.headVel.z * 1.1 * s) * kick;
      const fz = ear.droop.step(droop, dt), fy = ear.sweep.step(sweep, dt);
      ear.joint.rotation.set(0, s * fy, -s * fz);
    }
  }

  animateTail(dt, t, g, act, still) {
    const d = this.director, w = d.w, n = TAIL_BONES;
    let amp = 0.08, freq = 1.0, ampX = 0.07, lift = 0.1;
    if (g.name === "tailWag") { amp += 0.28 * g.s; freq += 1.0 * g.s; ampX += 0.14 * g.s; }
    if (this.emotion === "happy" || this.emotion === "celebrate") { lift = 0.4; amp += 0.05; }
    if (this.emotion === "surprised") { lift = 0.52; amp *= 0.4; }
    if (d.state === "speaking") amp += 0.04 + d.beat * 0.08;
    if (act.name === "laugh") { amp += 0.14 * act.s; freq += 2.6 * act.s; }
    amp *= d.amp * (1 - w.paused * 0.55);
    ampX *= d.amp * (1 - w.paused * 0.55);
    if (still) { amp = 0.015; ampX = 0.01; freq = 0.6; lift = 0; }
    this.tailPhase = (this.tailPhase ?? 0) + dt * freq * Math.PI * 2;
    const ph = this.tailPhase;
    for (let i = 0; i < n; i++) {
      const b = this.tailBones[i], sp = this.tailSprings[i];
      const k = i / (n - 1);
      let tz = this.tailRest[i] + amp * Math.sin(ph - i * 0.55) * (0.35 + k);
      let tx = ampX * Math.sin(ph * 0.7 - i * 0.4) * (0.3 + k);
      if (i === 0) { tz = -1.65 + lift * 0.85 + amp * 0.6 * Math.sin(ph + 0.5); tx = -0.25 + tx * 0.5; }
      else if (i < 3) tz += lift * 0.1;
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
    const m = this.v2.set(s * 0.175 + dx * s, 0.075 + dy, 0.31 + dz);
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
      v.set(s * 0.175, 0.075, 0.31);
      this.body.localToWorld(v);
      this._pitch = 0;
      if (!still) {
        const main = s > 0;
        if (main) {
          if (g.name === "hoofWave") this._lift(s, 0.04, 0.56 + Math.sin(g.t * 7) * 0.03 * g.s, 0.2, g.s, -1.4 + Math.sin(g.t * 7) * 0.3);
          if (g.name === "explainHoof") this._lift(s, 0.0, 0.26 + Math.sin(g.t * 6) * 0.05, 0.12, g.s, -0.85);
          if (thinkW > 0.01) {
            const m = this.v2;
            this.marks.chin.getWorldPosition(m);
            m.z += 0.06;
            v.lerp(m, thinkW * 0.9);
            this._pitch = lerp(this._pitch, -1.85, thinkW * 0.9);
          }
        }
        if (act.name === "celebrate") this._lift(s, 0.04, 0.46, 0.14, act.s, -1.25);
        if (act.name === "surprised") this._lift(s, 0.03, 0.18, 0.08, act.s * 0.65, -0.75);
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
