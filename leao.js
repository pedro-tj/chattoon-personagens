// Leão Fofinho — no estilo dos personagens do ChatToon
// Cabeça grande, olhos enormes, focinho pequeno, juba-nuvem e bochechas rosadas.
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, Mouth, damp } from "../rig.js";

export class Leao extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    // --- Cores suaves, pouco contraste ---
    const furColor = new THREE.Color(options.color || "#f7c873"); // dourado claro
    const creamColor = new THREE.Color("#fff1d6");                 // focinho e barriga
    const maneColor = new THREE.Color("#e09a52");                  // caramelo macio
    const pinkColor = new THREE.Color("#f2a0a8");                  // nariz, orelhas, bochechas

    const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.65 });
    const creamMat = new THREE.MeshStandardMaterial({ color: creamColor, roughness: 0.65 });
    const maneMat = new THREE.MeshStandardMaterial({ color: maneColor, roughness: 0.75 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: pinkColor, roughness: 0.5 });
    const blushMat = new THREE.MeshBasicMaterial({ color: pinkColor, transparent: true, opacity: 0.55 });

    this.headHeight = 2.3;
    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Corpo pequeno e redondo (a cabeça manda) ---
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.0;
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, seg, seg), furMat);
    torso.position.set(0, 0.3, -0.03);
    torso.scale.set(1.0, 1.05, 0.95);
    bodyGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, seg, seg), creamMat);
    belly.position.set(0, 0.28, 0.13);
    belly.scale.set(0.85, 1.0, 0.65);
    bodyGroup.add(belly);

    // Patinhas dianteiras curtas
    this.legs = [];
    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.14, 0.34, 0.14);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.14, 6, 14), furMat);
      leg.position.y = -0.13;
      legPivot.add(leg);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), creamMat);
      paw.position.set(0, -0.27, 0.03);
      paw.scale.set(1.05, 0.55, 1.25);
      legPivot.add(paw);
      bodyGroup.add(legPivot);
      this.legs.push(legPivot);
    }

    // Patinhas traseiras dobradas nas laterais
    for (const side of [-1, 1]) {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), creamMat);
      paw.position.set(side * 0.3, 0.06, 0.1);
      paw.scale.set(1.0, 0.55, 1.2);
      bodyGroup.add(paw);
    }

    // --- Cauda com tufo ---
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(-0.2, 0.12, -0.14);
    bodyGroup.add(this.tailPivot);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.2, 0.02, 0.02),
      new THREE.Vector3(-0.34, 0.2, 0.05),
      new THREE.Vector3(-0.3, 0.42, 0.07),
    ]);
    this.tailPivot.add(new THREE.Mesh(
      new THREE.TubeGeometry(tailCurve, 18, 0.024, 8, false), furMat));
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), maneMat);
    tuft.position.set(-0.3, 0.48, 0.07);
    tuft.scale.set(0.9, 1.25, 0.9);
    this.tailPivot.add(tuft);

    // --- Cabeça grande ---
    const head = new THREE.Group();
    head.position.set(0, 1.12, 0.06);
    this.float.add(head);
    this.head = head;

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, seg, seg), furMat);
    headMesh.scale.set(1.05, 0.97, 0.95);
    head.add(headMesh);

    // --- Juba-nuvem: poucas mechas grandes e macias ---
    const maneGroup = new THREE.Group();
    maneGroup.position.set(0, 0.0, -0.12);
    head.add(maneGroup);

    const maneCore = new THREE.Mesh(new THREE.SphereGeometry(0.68, seg, seg), maneMat);
    maneCore.scale.set(1.08, 1.1, 0.7);
    maneGroup.add(maneCore);

    const puffCount = 9;
    for (let i = 0; i < puffCount; i++) {
      const angle = (i / puffCount) * Math.PI * 2 + 0.18;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), maneMat);
      puff.position.set(Math.cos(angle) * 0.6, Math.sin(angle) * 0.64, 0.04);
      puff.scale.set(1.15, 0.95, 0.8);
      maneGroup.add(puff);
    }

    // Topete caído
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), maneMat);
    crest.position.set(0.05, 0.7, 0.12);
    crest.scale.set(1.35, 0.8, 0.85);
    crest.rotation.z = -0.2;
    maneGroup.add(crest);

    // --- Orelhas grandes e redondas, por cima da juba ---
    this.ears = [];
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.44, 0.5, 0.1);
      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), furMat);
      outer.scale.set(1.0, 1.0, 0.5);
      earGroup.add(outer);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), pinkMat);
      inner.position.set(0, 0, 0.05);
      inner.scale.set(1.0, 1.0, 0.35);
      earGroup.add(inner);
      head.add(earGroup);
      this.ears.push({ group: earGroup, side });
    }

    // --- Focinho pequeno e baixo ---
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.19, seg, seg), creamMat);
    muzzle.position.set(0, -0.2, 0.42);
    muzzle.scale.set(1.2, 0.8, 0.85);
    head.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), pinkMat);
    nose.position.set(0, -0.13, 0.57);
    nose.scale.set(1.3, 0.8, 0.7);
    head.add(nose);

    // Bochechas rosadas
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), blushMat);
      blush.position.set(side * 0.36, -0.16, 0.4);
      blush.scale.set(1.15, 0.7, 0.35);
      blush.rotation.y = side * 0.5;
      head.add(blush);
    }

    this.setupFace(head, furColor);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 1.05, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.5, height: 2.25 };

    this.director.register({
      roar: { duration: 2.4, weight: 1.1, cooldown: 14 },
      wag: { duration: 2.0, weight: 1.0, cooldown: 9 },
      tilt: { duration: 1.6, weight: 1.2, cooldown: 6 },
    });

    this.setPersona({
      idleMoods: { happy: 4, thinking: 2, celebrate: 2 },
      moodGestures: { happy: "wag", thinking: "tilt", celebrate: "roar" },
      speechGestures: { thinking: "tilt", happy: "wag", celebrate: "roar" },
    });
  }

  setupFace(head, furColor) {
    const q = this.quality;
    const lid = furColor.clone().offsetHSL(0, -0.05, -0.08).getHex();

    for (const side of [-1, 1]) {
      // Olhos enormes, juntos e baixos: o coração do fofinho
      const eye = new Eye({ radius: 0.2, iris: 0x3a2110, lid, irisSize: 0.85, pupilSize: 0.55, quality: q });
      eye.group.position.set(side * 0.21, 0.02, 0.44);
      eye.group.rotation.y = side * 0.14;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: 0xb05a28, length: 0.12, quality: q });
      brow.place(side * 0.21, 0.27, 0.47);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    // Boca pertinho dos olhos
    this.mouth = new Mouth({ width: 0.15, height: 0.1, lip: 0x8a4b2a, quality: q });
    this.mouth.group.position.set(0, -0.25, 0.56);
    this.mouth.group.rotation.x = -0.08;
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    let bounce = Math.sin(t * 2.2) * 0.01 + d.breath * 0.004;
    if (g.name === "roar") bounce += 0.03 * g.s;
    this.bodyGroup.position.y = damp(this.bodyGroup.position.y, bounce, 8, dt);

    this.legs.forEach((leg, i) => {
      const step = talking ? Math.sin(t * 7 + i * Math.PI) * 0.035 : 0;
      leg.rotation.x = damp(leg.rotation.x, step, 8, dt);
    });

    let tailWag = Math.sin(t * 2.8) * 0.12;
    if (g.name === "wag") tailWag = Math.sin(t * 14) * 0.32 * (g.s || 1);
    this.tailPivot.rotation.z = damp(this.tailPivot.rotation.z, tailWag, 8, dt);

    let headX = -talking * 0.07 - d.head.y * 0.22;
    let headY = d.head.x * 0.38;
    let headZ = c.tilt * 0.75;
    if (g.name === "roar") headX -= 0.32 * g.s;
    if (g.name === "tilt") headZ += 0.22 * g.s;
    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);

    for (const ear of this.ears) {
      const earTwitch = Math.sin(t * 3 + ear.side) * 0.04;
      ear.group.rotation.z = damp(ear.group.rotation.z, earTwitch, 8, dt);
    }
  }
}
