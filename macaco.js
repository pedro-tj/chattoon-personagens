// Macaco Fofinho (ChatToon Custom Character — Apoiado no chão)
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, Mouth, damp } from "../rig.js";

export class Macaco extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    // --- Cores e Materiais (Suporta troca de cor via options.color) ---
    const furMainColor = new THREE.Color(options.color || "#92522e"); // Castanho quente
    const skinColor = new THREE.Color("#f6cba0");                     // Pele bege/pêssego (rosto, orelhas, barriga, mãos)
    const darkHairColor = new THREE.Color("#592d14");                 // Topete e pontas escuras
    const pinkBlush = new THREE.Color("#f0929a");                     // Bochechas rosadas

    const furMat = new THREE.MeshStandardMaterial({ color: furMainColor, roughness: 0.62 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
    const darkMat = new THREE.MeshStandardMaterial({ color: darkHairColor, roughness: 0.65 });
    const blushMat = new THREE.MeshBasicMaterial({ color: pinkBlush, transparent: true, opacity: 0.5 });

    this.headHeight = 2.2;

    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Tronco e Corpo Sentado (Apoiado no chão y = 0) ---
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.0;
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    // Corpo gordinho em pêra
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.31, seg, seg), furMat);
    torso.position.set(0, 0.32, -0.04);
    torso.scale.set(1.02, 1.1, 0.96);
    bodyGroup.add(torso);

    // Barriga clarinha em pêssego
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, seg, seg), skinMat);
    belly.position.set(0, 0.28, 0.12);
    belly.scale.set(0.88, 1.0, 0.65);
    bodyGroup.add(belly);

    // --- Patas Dianteiras / Braços (Apoiados no chão ao lado) ---
    this.legs = [];
    for (const side of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.16, 0.38, 0.14);

      // Braço comprido de macaco
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.2, 6, 14), furMat);
      arm.position.y = -0.12;
      arm.rotation.z = side * 0.12;
      armPivot.add(arm);

      // Mãozinha pêssego apoiada no chão (y = 0)
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), skinMat);
      hand.position.set(0, -0.3, 0.04);
      hand.scale.set(1.1, 0.55, 1.15);
      armPivot.add(hand);

      bodyGroup.add(armPivot);
      this.legs.push(armPivot);
    }

    // --- Patas Traseiras / Pés Dobrados (Sentado no chão) ---
    for (const side of [-1, 1]) {
      const legBase = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), furMat);
      legBase.position.set(side * 0.26, 0.16, -0.05);
      legBase.scale.set(0.85, 1.0, 1.1);
      bodyGroup.add(legBase);

      // Pezinhos pêssego voltados para a frente no chão
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), skinMat);
      foot.position.set(side * 0.28, 0.055, 0.12);
      foot.scale.set(1.0, 0.52, 1.35);
      bodyGroup.add(foot);
    }

    // --- Cauda Longa e Curvada de Macaco ---
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.18, -0.22);
    bodyGroup.add(this.tailPivot);

    // Curva em espiral/gancho típica de macaco
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.16, 0.08, -0.05),
      new THREE.Vector3(-0.35, 0.26, -0.02),
      new THREE.Vector3(-0.38, 0.54, 0.06),
      new THREE.Vector3(-0.25, 0.68, 0.12),
      new THREE.Vector3(-0.14, 0.62, 0.15),
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.022, 8, false), furMat);
    this.tailPivot.add(tailMesh);

    // --- Cabeça Grande de Macaco ---
    const head = new THREE.Group();
    head.position.set(0, 1.12, 0.06);
    this.float.add(head);
    this.head = head;

    // Cabeça base redonda
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.53, seg, seg), furMat);
    headMesh.scale.set(1.04, 0.98, 0.96);
    head.add(headMesh);

    // Topete/Mecha de cabelo rebelde no topo
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 10), darkMat);
    tuft.position.set(0.02, 0.58, 0.05);
    tuft.rotation.set(0.2, 0, -0.25);
    head.add(tuft);

    // --- Máscara Facial em Pêssego (Formato Clássico) ---
    const faceMaskGroup = new THREE.Group();
    faceMaskGroup.position.set(0, -0.02, 0.05);
    head.add(faceMaskGroup);

    // Globo ocular esquerdo da máscara
    const maskL = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
    maskL.position.set(-0.13, 0.06, 0.38);
    maskL.scale.set(1.1, 1.0, 0.8);

    // Globo ocular direito da máscara
    const maskR = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
    maskR.position.set(0.13, 0.06, 0.38);
    maskR.scale.set(1.1, 1.0, 0.8);

    // Focinho/Boca proeminente
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, seg, seg), skinMat);
    muzzle.position.set(0, -0.13, 0.4);
    muzzle.scale.set(1.22, 0.84, 0.92);

    faceMaskGroup.add(maskL, maskR, muzzle);

    // Narizinho escuro discreto
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), darkMat);
    nose.position.set(0, -0.075, 0.55);
    nose.scale.set(1.25, 0.75, 0.8);
    head.add(nose);

    // Bochechas Rosadas fofas
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), blushMat);
      blush.position.set(side * 0.34, -0.12, 0.42);
      blush.scale.set(1.1, 0.7, 0.35);
      blush.rotation.y = side * 0.5;
      head.add(blush);
    }

    // --- Orelhas Grandes de Macaco ---
    this.ears = [];
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.54, 0.08, -0.02);

      const outerEar = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), furMat);
      outerEar.scale.set(1.0, 1.0, 0.45);
      outerEar.rotation.y = side * -0.15;
      earGroup.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), skinMat);
      innerEar.position.set(side * 0.01, 0, 0.045);
      innerEar.scale.set(1.0, 1.0, 0.35);
      earGroup.add(innerEar);

      head.add(earGroup);
      this.ears.push({ group: earGroup, side });
    }

    // --- Olhos e Boca ---
    this.setupFace(head, furMainColor, darkHairColor);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 1.05, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.5, height: 2.15 };

    this.director.register({
      giggle: { duration: 2.0, weight: 1.1, cooldown: 12 },
      scratch: { duration: 2.4, weight: 1.0, cooldown: 15 },
      wag: { duration: 2.2, weight: 1.0, cooldown: 8 },
      tilt: { duration: 1.6, weight: 1.1, cooldown: 6 },
    });

    this.setPersona({
      idleMoods: { happy: 4, thinking: 2, celebrate: 2 },
      moodGestures: { happy: "wag", thinking: "tilt", celebrate: "giggle" },
      speechGestures: { thinking: "tilt", happy: "wag", celebrate: "giggle" },
    });
  }

  setupFace(head, furColor, browColor) {
    const q = this.quality;
    const lid = furColor.clone().offsetHSL(0, -0.05, -0.08).getHex();

    for (const side of [-1, 1]) {
      // Olhos grandes expressivos e amigáveis
      const eye = new Eye({ radius: 0.165, iris: 0x3d2314, lid, irisSize: 0.85, pupilSize: 0.54, quality: q });
      eye.group.position.set(side * 0.2, 0.05, 0.43);
      eye.group.rotation.y = side * 0.14;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: browColor.getHex(), length: 0.12, quality: q });
      brow.place(side * 0.2, 0.25, 0.47);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    // Sorriso fofo do macaquinho
    this.mouth = new Mouth({ width: 0.15, height: 0.09, lip: 0x7a3a18, quality: q });
    this.mouth.group.position.set(0, -0.19, 0.55);
    this.mouth.group.rotation.x = -0.06;
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    // Respiração suave com base fixa no chão (y = 0)
    let bounce = Math.sin(t * 2.4) * 0.008 + d.breath * 0.003;
    if (g.name === "giggle") bounce += Math.sin(t * 18) * 0.015 * g.s;
    this.bodyGroup.position.y = damp(this.bodyGroup.position.y, bounce, 8, dt);

    // Pequeno balanço nos bracinhos ao falar ou rir
    this.legs.forEach((arm, i) => {
      const step = talking ? Math.sin(t * 7 + i * Math.PI) * 0.04 : 0;
      arm.rotation.x = damp(arm.rotation.x, step, 8, dt);
    });

    // Balanço e curvatura da cauda de macaco
    let tailWag = Math.sin(t * 2.2) * 0.1;
    if (g.name === "wag") tailWag = Math.sin(t * 12) * 0.35 * (g.s || 1);
    this.tailPivot.rotation.z = damp(this.tailPivot.rotation.z, tailWag, 8, dt);

    // Movimentação da cabeça
    let headX = -talking * 0.06 - d.head.y * 0.22;
    let headY = d.head.x * 0.38;
    let headZ = c.tilt * 0.75;

    if (g.name === "giggle") {
      headX += Math.sin(t * 16) * 0.05 * g.s;
      headZ += Math.cos(t * 10) * 0.04 * g.s;
    }
    if (g.name === "tilt") headZ += 0.22 * g.s;

    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);

    // Mexer de orelhas
    for (const ear of this.ears) {
      const earTwitch = Math.sin(t * 3 + ear.side) * 0.04;
      ear.group.rotation.z = damp(ear.group.rotation.z, earTwitch, 8, dt);
    }
  }
}
