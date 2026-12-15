// Tucano de Bico Grande (ChatToon Custom Character — Empoleirado)
// Anatomia de tucano de verdade: bico enorme laranja curvado para baixo,
// garganta branca, corpo preto pequeno, cauda longa e pezinhos de poleiro.
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, Mouth, damp } from "../rig.js";

export class Tucano extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    // --- Cores do tucano-toco ---
    const feather = new THREE.Color(options.color || "#2b2b33"); // preto azulado
    const throatColor = new THREE.Color("#fff6e8");              // garganta branca
    const beakColor = new THREE.Color("#f59e0b");                // bico laranja
    const beakTipColor = new THREE.Color("#1f2937");             // ponta do bico
    const eyePatchColor = new THREE.Color("#38bdf8");            // pele azul ao redor do olho
    const blushColor = new THREE.Color("#f2a0a8");

    const featherMat = new THREE.MeshStandardMaterial({ color: feather, roughness: 0.65 });
    const throatMat = new THREE.MeshStandardMaterial({ color: throatColor, roughness: 0.65 });
    const beakMat = new THREE.MeshStandardMaterial({ color: beakColor, roughness: 0.45 });
    const beakTipMat = new THREE.MeshStandardMaterial({ color: beakTipColor, roughness: 0.5 });
    const patchMat = new THREE.MeshStandardMaterial({ color: eyePatchColor, roughness: 0.55 });
    const blushMat = new THREE.MeshBasicMaterial({ color: blushColor, transparent: true, opacity: 0.45 });

    this.headHeight = 2.2;
    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Corpo pequeno e oval, empoleirado ---
    const bodyGroup = new THREE.Group();
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.34, seg, seg), featherMat);
    torso.position.set(0, 0.42, -0.04);
    torso.scale.set(0.95, 1.15, 0.95);
    bodyGroup.add(torso);

    // Peito branco subindo até a garganta
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.27, seg, seg), throatMat);
    chest.position.set(0, 0.5, 0.12);
    chest.scale.set(0.85, 1.15, 0.7);
    bodyGroup.add(chest);

    // Asinhas coladas nas laterais
    this.wings = [];
    for (const side of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.3, 0.62, -0.02);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.2, seg, seg), featherMat);
      wing.position.set(side * 0.05, -0.2, -0.04);
      wing.scale.set(0.45, 1.25, 0.8);
      wing.rotation.z = side * 0.18;
      wingPivot.add(wing);
      bodyGroup.add(wingPivot);
      this.wings.push({ pivot: wingPivot, side });
    }

    // Cauda longa para trás e para baixo, marca do tucano
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.22, -0.26);
    bodyGroup.add(this.tailPivot);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.06), featherMat);
    tail.position.set(0, -0.26, -0.1);
    tail.rotation.x = 0.5;
    this.tailPivot.add(tail);
    const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.065), throatMat);
    tailTip.position.set(0, -0.52, -0.24);
    tailTip.rotation.x = 0.5;
    this.tailPivot.add(tailTip);

    // Pezinhos cinza de poleiro (dois dedos para frente, dois para trás)
    const footMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.6 });
    for (const side of [-1, 1]) {
      const foot = new THREE.Group();
      foot.position.set(side * 0.14, 0.05, 0.08);
      for (const [dx, dz, ry] of [[-0.05, 0.09, 0.4], [0.05, 0.09, -0.4], [-0.05, -0.08, -0.4], [0.05, -0.08, 0.4]]) {
        const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 5, 10), footMat);
        toe.position.set(dx, 0, dz);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.y = ry;
        foot.add(toe);
      }
      bodyGroup.add(foot);
    }

    // --- Cabeça: o bico manda ---
    const head = new THREE.Group();
    head.position.set(0, 1.08, 0.1);
    this.float.add(head);
    this.head = head;

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, seg, seg), featherMat);
    headMesh.scale.set(0.95, 1.0, 1.0);
    head.add(headMesh);

    // Garganta branca envolvendo a base do bico
    const throat = new THREE.Mesh(new THREE.SphereGeometry(0.36, seg, seg), throatMat);
    throat.position.set(0, -0.16, 0.14);
    throat.scale.set(0.9, 0.95, 0.85);
    head.add(throat);

    // --- Bico enorme, curvado para baixo ---
    this.beakPivot = new THREE.Group();
    this.beakPivot.position.set(0, 0.08, 0.34);
    head.add(this.beakPivot);

    // Parte de cima do bico: cone longo e achatado, apontando para frente e baixo
    const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.95, seg), beakMat);
    upperBeak.position.set(0, -0.08, 0.42);
    upperBeak.rotation.x = Math.PI / 2 + 0.32;
    upperBeak.scale.set(0.72, 1.0, 1.15);
    this.beakPivot.add(upperBeak);

    // Base larga do bico junto ao rosto
    const beakBase = new THREE.Mesh(new THREE.SphereGeometry(0.22, seg, seg), beakMat);
    beakBase.position.set(0, 0.02, 0.05);
    beakBase.scale.set(0.85, 1.1, 0.9);
    this.beakPivot.add(beakBase);

    // Ponta escura do bico
    const beakTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, seg), beakTipMat);
    beakTip.position.set(0, -0.34, 0.8);
    beakTip.rotation.x = Math.PI / 2 + 0.55;
    beakTip.scale.set(0.7, 1.0, 1.1);
    this.beakPivot.add(beakTip);

    // Parte de baixo do bico, menor (abre ao falar)
    this.lowerBeakPivot = new THREE.Group();
    this.lowerBeakPivot.position.set(0, -0.16, 0.08);
    this.beakPivot.add(this.lowerBeakPivot);
    const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.72, seg), beakMat);
    lowerBeak.position.set(0, -0.05, 0.32);
    lowerBeak.rotation.x = Math.PI / 2 + 0.22;
    lowerBeak.scale.set(0.65, 1.0, 0.8);
    this.lowerBeakPivot.add(lowerBeak);

    // Pele azul ao redor dos olhos
    for (const side of [-1, 1]) {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), patchMat);
      patch.position.set(side * 0.3, 0.14, 0.3);
      patch.scale.set(0.55, 1.0, 0.9);
      patch.rotation.y = side * 0.5;
      head.add(patch);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), blushMat);
      blush.position.set(side * 0.34, -0.12, 0.3);
      blush.scale.set(0.6, 0.8, 0.9);
      head.add(blush);
    }

    this.setupFace(head, feather);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 0.95, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.3, height: 2.1 };

    this.director.register({
      flap: { duration: 2.0, weight: 1.1, cooldown: 12 },   // bate as asinhas
      hop: { duration: 1.8, weight: 1.0, cooldown: 9 },     // pulinho no poleiro
      tilt: { duration: 1.8, weight: 1.2, cooldown: 6 },    // cabecinha de lado, curioso
    });

    this.setPersona({
      idleMoods: { happy: 4, thinking: 2, celebrate: 2 },
      moodGestures: { happy: "hop", thinking: "tilt", celebrate: "flap" },
      speechGestures: { thinking: "tilt", happy: "hop", celebrate: "flap" },
    });
  }

  setupFace(head, feather) {
    const q = this.quality;
    const lid = feather.clone().offsetHSL(0, 0, 0.06).getHex();

    for (const side of [-1, 1]) {
      // Olhos nas laterais da cabeça, sobre a pele azul
      const eye = new Eye({ radius: 0.11, iris: 0x1f2937, lid, irisSize: 0.8, pupilSize: 0.55, quality: q });
      eye.group.position.set(side * 0.33, 0.15, 0.33);
      eye.group.rotation.y = side * 0.55;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: 0x111827, length: 0.09, quality: q });
      brow.place(side * 0.33, 0.3, 0.35);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    // Boca escondida sob o bico (o bico é que abre ao falar)
    this.mouth = new Mouth({ width: 0.1, height: 0.06, lip: 0x92400e, quality: q });
    this.mouth.group.position.set(0, -0.24, 0.42);
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    // Balanço de poleiro; pulinho no "hop"
    let bounce = Math.sin(t * 2.0) * 0.008 + d.breath * 0.004;
    if (g.name === "hop") bounce += Math.abs(Math.sin(t * 9)) * 0.07 * g.s;
    this.bodyGroup.position.y = damp(this.bodyGroup.position.y, bounce, 8, dt);
    this.bodyGroup.rotation.z = damp(this.bodyGroup.rotation.z,
      Math.sin(t * 1.7) * 0.02 + (g.name === "hop" ? Math.sin(t * 9) * 0.05 * g.s : 0), 8, dt);

    // Asinhas: tremem falando, abrem no "flap"
    for (const wing of this.wings) {
      let rotZ = wing.side * (talking ? Math.sin(t * 8) * 0.06 : Math.sin(t * 2) * 0.02);
      if (g.name === "flap") rotZ = wing.side * (0.9 + Math.sin(t * 18) * 0.45) * g.s;
      wing.pivot.rotation.z = damp(wing.pivot.rotation.z, rotZ, 10, dt);
    }

    // Cauda balança para equilibrar
    this.tailPivot.rotation.x = damp(this.tailPivot.rotation.x,
      Math.sin(t * 2.0) * 0.05 + (g.name === "hop" ? Math.sin(t * 9) * 0.12 * g.s : 0), 8, dt);

    // Bico de baixo abre ao falar
    const beakOpen = talking ? 0.1 + Math.abs(Math.sin(t * 11)) * 0.16 : 0;
    this.lowerBeakPivot.rotation.x = damp(this.lowerBeakPivot.rotation.x, beakOpen, 12, dt);

    let headX = -talking * 0.05 - d.head.y * 0.2;
    let headY = d.head.x * 0.45;
    let headZ = c.tilt * 0.7;
    if (g.name === "tilt") headZ += 0.3 * g.s;
    if (g.name === "flap") headX -= 0.15 * g.s;
    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);
  }
}
