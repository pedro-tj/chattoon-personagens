// Robôzinho de Bancada — no estilo dos personagens do ChatToon
// Cabeça grande e redonda, olhos enormes, corpinho pequeno e barriga-medidor.
// Como robô não é orgânico, a fofura vem das proporções: tudo arredondado,
// cores suaves e bochechas rosadas, igual ao cão e à gata.
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, Mouth, damp } from "../rig.js";

// Caixa de cantos arredondados (retângulo extrudado com chanfro macio)
function roundedBox(w, h, d, r, seg) {
  const x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  const shape = new THREE.Shape();
  shape.moveTo(x, y + H);
  shape.lineTo(x + W, y + H);
  shape.absarc(x + W, y + H, r, Math.PI / 2, 0, true);
  shape.lineTo(x + W + r, y);
  shape.absarc(x + W, y, r, 0, -Math.PI / 2, true);
  shape.lineTo(x, y - r);
  shape.absarc(x, y, r, -Math.PI / 2, Math.PI, true);
  shape.lineTo(x - r, y + H);
  shape.absarc(x, y + H, r, Math.PI, Math.PI / 2, true);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(d - 2 * r * 0.6, 0.05),
    bevelEnabled: true,
    bevelThickness: r * 0.6,
    bevelSize: r * 0.55,
    bevelSegments: Math.max(3, Math.floor(seg / 6)),
    curveSegments: Math.max(6, Math.floor(seg / 3)),
  });
  geo.center();
  return geo;
}

export class Robo extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    // --- Cores suaves de lata pintada, pouco contraste ---
    const shellColor = new THREE.Color(options.color || "#a8d8ea"); // azul clarinho
    const creamColor = new THREE.Color("#fff6e8");                  // rosto e barriga
    const accentColor = new THREE.Color("#f2a65a");                 // laranja macio
    const pinkColor = new THREE.Color("#f2a0a8");                   // bochechas
    const darkColor = new THREE.Color("#4a5a6a");                   // detalhes

    const shellMat = new THREE.MeshStandardMaterial({ color: shellColor, roughness: 0.45, metalness: 0.15 });
    const creamMat = new THREE.MeshStandardMaterial({ color: creamColor, roughness: 0.6 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.5 });
    const darkMat = new THREE.MeshStandardMaterial({ color: darkColor, roughness: 0.5, metalness: 0.3 });
    const blushMat = new THREE.MeshBasicMaterial({ color: pinkColor, transparent: true, opacity: 0.55 });
    // Luzinha da antena e do peito (acende nos gestos)
    this.lampMat = new THREE.MeshStandardMaterial({
      color: 0xffd166, emissive: 0xffb703, emissiveIntensity: 0.7, roughness: 0.4,
    });

    this.headHeight = 2.3;
    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Corpo pequeno e redondo (a cabeça manda) ---
    const bodyGroup = new THREE.Group();
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, seg, seg), shellMat);
    torso.position.set(0, 0.3, -0.03);
    torso.scale.set(1.0, 1.05, 0.95);
    bodyGroup.add(torso);

    // Barriga-medidor: painel creme com ponteiro e luzinha
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, seg, seg), creamMat);
    belly.position.set(0, 0.28, 0.13);
    belly.scale.set(0.85, 1.0, 0.65);
    bodyGroup.add(belly);

    this.needlePivot = new THREE.Group();
    this.needlePivot.position.set(0, 0.3, 0.29);
    bodyGroup.add(this.needlePivot);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.13, 0.012), darkMat);
    needle.position.y = 0.05;
    this.needlePivot.add(needle);
    const needleHub = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), accentMat);
    this.needlePivot.add(needleHub);
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.01), darkMat);
      tick.position.set(Math.sin(a) * 0.14, 0.3 + Math.cos(a) * 0.14, 0.285);
      tick.rotation.z = -a;
      bodyGroup.add(tick);
    }
    const chestLamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), this.lampMat);
    chestLamp.position.set(0, 0.13, 0.27);
    bodyGroup.add(chestLamp);

    // Bracinhos curtos com mãozinhas de pinça arredondada
    this.arms = [];
    for (const side of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.3, 0.42, 0.02);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.13, 6, 14), shellMat);
      arm.position.set(side * 0.05, -0.12, 0);
      arm.rotation.z = side * 0.35;
      armPivot.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), accentMat);
      hand.position.set(side * 0.11, -0.26, 0.02);
      hand.scale.set(1.0, 0.9, 1.0);
      armPivot.add(hand);
      bodyGroup.add(armPivot);
      this.arms.push({ pivot: armPivot, side });
    }

    // Pezinhos de rodinha
    this.wheels = [];
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 20), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.16, 0.02, 0.05);
      bodyGroup.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 14), accentMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.copy(wheel.position);
      bodyGroup.add(hub);
      this.wheels.push(wheel);
    }

    // --- Cabeça grande e redonda, capacete de lata ---
    const head = new THREE.Group();
    head.position.set(0, 1.12, 0.06);
    this.float.add(head);
    this.head = head;

    // Cabeça retangular de cantos bem arredondados: quadradinha, mas fofa
    const headMesh = new THREE.Mesh(roundedBox(1.15, 1.02, 0.92, 0.24, seg), shellMat);
    head.add(headMesh);

    // Rosto creme embutido, como uma telinha fofa
    const face = new THREE.Mesh(roundedBox(0.94, 0.82, 0.3, 0.2, seg), creamMat);
    face.position.set(0, -0.04, 0.34);
    head.add(face);

    // Antena com luzinha que pisca
    this.antennaPivot = new THREE.Group();
    this.antennaPivot.position.set(0, 0.51, 0);
    head.add(this.antennaPivot);
    const antennaRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 10), darkMat);
    antennaRod.position.y = 0.15;
    this.antennaPivot.add(antennaRod);
    const antennaBall = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), this.lampMat);
    antennaBall.position.y = 0.36;
    this.antennaPivot.add(antennaBall);

    // "Orelhas" de parafuso redondo nas laterais
    this.ears = [];
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.58, 0.05, 0);
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20), accentMat);
      outer.rotation.z = Math.PI / 2;
      earGroup.add(outer);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 16), creamMat);
      inner.rotation.z = Math.PI / 2;
      earGroup.add(inner);
      head.add(earGroup);
      this.ears.push({ group: earGroup, side });
    }

    // Bochechas rosadas
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), blushMat);
      blush.position.set(side * 0.34, -0.18, 0.5);
      blush.scale.set(1.15, 0.7, 0.35);
      blush.rotation.y = side * 0.5;
      head.add(blush);
    }

    this.setupFace(head, creamColor);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 1.05, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.5, height: 2.3 };

    this.director.register({
      spin: { duration: 2.2, weight: 1.1, cooldown: 14 },   // gira feliz nas rodinhas
      beep: { duration: 1.8, weight: 1.0, cooldown: 9 },    // antena pisca, bracinhos sobem
      tilt: { duration: 1.6, weight: 1.2, cooldown: 6 },    // cabecinha de lado, pensando
    });

    this.setPersona({
      idleMoods: { happy: 4, thinking: 2, celebrate: 2 },
      moodGestures: { happy: "beep", thinking: "tilt", celebrate: "spin" },
      speechGestures: { thinking: "tilt", happy: "beep", celebrate: "spin" },
    });
  }

  setupFace(head, creamColor) {
    const q = this.quality;
    const lid = creamColor.clone().offsetHSL(0, -0.05, -0.08).getHex();

    for (const side of [-1, 1]) {
      // Olhos enormes, juntos e baixos: o coração do fofinho
      const eye = new Eye({ radius: 0.2, iris: 0x2a4a5a, lid, irisSize: 0.85, pupilSize: 0.55, quality: q });
      eye.group.position.set(side * 0.21, 0.02, 0.5);
      eye.group.rotation.y = side * 0.14;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: 0x4a5a6a, length: 0.12, quality: q });
      brow.place(side * 0.21, 0.27, 0.52);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    // Boquinha pertinho dos olhos
    this.mouth = new Mouth({ width: 0.15, height: 0.1, lip: 0x8a5a3a, quality: q });
    this.mouth.group.position.set(0, -0.27, 0.54);
    this.mouth.group.rotation.x = -0.08;
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    // Flutua de leve nas rodinhas; pula no "beep"
    let bounce = Math.sin(t * 2.2) * 0.01 + d.breath * 0.004;
    if (g.name === "beep") bounce += Math.abs(Math.sin(t * 10)) * 0.05 * g.s;
    this.bodyGroup.position.y = damp(this.bodyGroup.position.y, bounce, 8, dt);

    // Gira nas rodinhas ao comemorar
    let spinY = 0;
    if (g.name === "spin") spinY = g.s * Math.PI * 2;
    this.float.rotation.y = damp(this.float.rotation.y, spinY, 6, dt);
    for (const wheel of this.wheels) {
      wheel.rotation.x += dt * (g.name === "spin" ? 14 * g.s : 0.6);
    }

    // Bracinhos: balançam falando, sobem no "beep"
    for (const arm of this.arms) {
      let rotZ = arm.side * (talking ? Math.sin(t * 7) * 0.08 : Math.sin(t * 2 + arm.side) * 0.04);
      if (g.name === "beep") rotZ = arm.side * -2.4 * g.s;
      arm.pivot.rotation.z = damp(arm.pivot.rotation.z, rotZ, 8, dt);
    }

    // Antena balança e a luzinha pisca com o humor
    this.antennaPivot.rotation.z = damp(
      this.antennaPivot.rotation.z, Math.sin(t * 3.2) * 0.12, 8, dt);
    const blink = g.name === "beep" ? (Math.sin(t * 16) > 0 ? 2.2 : 0.3) : 0.7 + Math.sin(t * 2.5) * 0.25;
    this.lampMat.emissiveIntensity = damp(this.lampMat.emissiveIntensity, blink, 10, dt);

    // Ponteiro do medidor acompanha a fala
    const needleTarget = talking ? Math.sin(t * 9) * 0.7 : Math.sin(t * 1.4) * 0.25;
    this.needlePivot.rotation.z = damp(this.needlePivot.rotation.z, needleTarget, 8, dt);

    let headX = -talking * 0.07 - d.head.y * 0.22;
    let headY = d.head.x * 0.38;
    let headZ = c.tilt * 0.75;
    if (g.name === "tilt") headZ += 0.22 * g.s;
    if (g.name === "beep") headX -= 0.12 * g.s;
    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);

    for (const ear of this.ears) {
      ear.group.rotation.x = damp(ear.group.rotation.x, Math.sin(t * 2.4 + ear.side) * 0.06, 8, dt);
    }
  }
}
