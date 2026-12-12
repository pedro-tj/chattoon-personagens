// Zebra de Cartola
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, Mouth, damp } from "../rig.js";

export class Zebra extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    // --- Cores e Materiais (Opção de cor via options.color) ---
    const baseColor = new THREE.Color(options.color || "#ffffff"); // Cor do corpo
    const stripeColor = new THREE.Color("#1a1a1d");                // Listras pretas
    const muzzleColor = new THREE.Color("#222328");                // Focinho escuro
    const goldColor = new THREE.Color("#facc15");                  // Faixa da cartola

    const bodyMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.5 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.5 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: muzzleColor, roughness: 0.3 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.35 });
    const bandMat = new THREE.MeshStandardMaterial({ color: goldColor, roughness: 0.3, metalness: 0.3 });

    this.headHeight = 2.4;

    // Grupo Principal de Animação
    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Tronco e Corpo ---
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.65;
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    // Dorso Principal
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.45, 6 + q * 2, seg), bodyMat);
    torso.rotation.x = Math.PI / 2.2;
    torso.position.set(0, 0.2, -0.05);
    bodyGroup.add(torso);

    // Peitoral/Barriga
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, seg, seg), bodyMat);
    belly.scale.set(0.92, 0.85, 1.05);
    belly.position.set(0, -0.02, 0.1);
    torso.add(belly);

    // --- Patas com Cascos ---
    this.legs = [];
    const legPositions = [
      { x: -0.24, z: 0.22 },  // Frontal Esquerda
      { x: 0.24, z: 0.22 },   // Frontal Direita
      { x: -0.24, z: -0.2 },  // Traseira Esquerda
      { x: 0.24, z: -0.2 },   // Traseira Direita
    ];

    legPositions.forEach((pos) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(pos.x, 0.2, pos.z);

      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.38, 16), bodyMat);
      legMesh.position.y = -0.15;
      legPivot.add(legMesh);

      // Casco Preto
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.125, 0.1, 16), muzzleMat);
      hoof.position.y = -0.32;
      legPivot.add(hoof);

      bodyGroup.add(legPivot);
      this.legs.push(legPivot);
    });

    // --- Cauda ---
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.35, -0.38);
    bodyGroup.add(this.tailPivot);

    const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.38, 12), bodyMat);
    tailMesh.position.set(0, 0.12, -0.1);
    tailMesh.rotation.x = -Math.PI / 4;
    this.tailPivot.add(tailMesh);

    const tailTuft = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 12), stripeMat);
    tailTuft.position.set(0, -0.06, -0.22);
    tailTuft.rotation.x = Math.PI / 1.5;
    this.tailPivot.add(tailTuft);

    // --- Cabeça ---
    const head = new THREE.Group();
    head.position.set(0, 1.45, 0.12);
    this.float.add(head);
    this.head = head;

    // Base da Cabeça
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.56, seg, seg), bodyMat);
    head.add(headMesh);

    // Focinho Escuro Proporcional (Encaixado)
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.32, seg, seg), muzzleMat);
    muzzle.position.set(0, -0.15, 0.3);
    muzzle.scale.set(1.0, 0.8, 1.05);
    head.add(muzzle);

    // Nariz (Pequeno relevo nas narinas)
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), muzzleMat);
    nose.position.set(0, -0.08, 0.58);
    head.add(nose);

    // Crina Listrada no Topo
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.35), stripeMat);
    mane.position.set(0, 0.38, -0.15);
    head.add(mane);

    // Orelhas de Zebra (Inclinadas e visíveis)
    this.ears = [];
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.32, 0.42, -0.05);

      const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, seg), bodyMat);
      outerEar.rotation.x = -0.1;
      outerEar.rotation.z = side * -0.25;
      earGroup.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, seg), stripeMat);
      innerEar.position.set(0, 0, 0.02);
      innerEar.rotation.x = -0.1;
      innerEar.rotation.z = side * -0.25;
      earGroup.add(innerEar);

      head.add(earGroup);
      this.ears.push({ group: earGroup, side });
    }

    // --- Cartola Ajustada ---
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.58, -0.02);
    hatGroup.rotation.x = -0.05;

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.025, seg), hatMat);
    hatGroup.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.36, seg), hatMat);
    crown.position.y = 0.18;
    hatGroup.add(crown);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.222, 0.065, seg), bandMat);
    band.position.y = 0.05;
    hatGroup.add(band);

    head.add(hatGroup);

    // --- Rosto (Olhos e Boca) ---
    this.setupFace(head, baseColor);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 1.1, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.3, height: 2.3 };

    this.director.register({
      pant: { duration: 1.8, weight: 1.0, cooldown: 8, states: ["idle", "speaking"] },
      wag: { duration: 2.0, weight: 0.9, cooldown: 10 },
      tilt: { duration: 1.5, weight: 1.1, cooldown: 6 },
    });

    this.setPersona({
      idleMoods: { happy: 3, thinking: 2 },
      moodGestures: { happy: "wag", thinking: "tilt" },
      speechGestures: { thinking: "tilt", happy: "wag" },
    });
  }

  setupFace(head, color) {
    const q = this.quality;
    const lid = color.clone().offsetHSL(0, -0.05, -0.1).getHex();

    for (const side of [-1, 1]) {
      const eye = new Eye({ radius: 0.16, iris: 0x1a1a1d, lid, irisSize: 0.8, pupilSize: 0.52, quality: q });
      eye.group.position.set(side * 0.22, 0.08, 0.44);
      eye.group.rotation.y = side * 0.12;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: 0x1a1a1d, length: 0.15, quality: q });
      brow.place(side * 0.22, 0.3, 0.48);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    this.mouth = new Mouth({ width: 0.17, height: 0.11, lip: 0x1a1a1d, quality: q });
    this.mouth.group.position.set(0, -0.22, 0.51);
    this.mouth.group.rotation.x = -0.12;
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    let bounce = Math.sin(t * 2) * 0.015 + d.breath * 0.006;
    this.bodyGroup.position.y = damp(this.bodyGroup.position.y, 0.65 + bounce, 8, dt);

    this.legs.forEach((leg, i) => {
      const offset = (i % 2 === 0 ? 1 : -1) * 0.04;
      const step = talking ? Math.sin(t * 8 + i) * 0.05 : Math.sin(t * 1.5 + offset) * 0.015;
      leg.rotation.x = damp(leg.rotation.x, step, 8, dt);
    });

    let tailWag = Math.sin(t * 3) * 0.12;
    if (g.name === "wag") tailWag = Math.sin(t * 16) * 0.4 * (g.s || 1);
    this.tailPivot.rotation.y = damp(this.tailPivot.rotation.y, tailWag, 10, dt);

    let headX = -talking * 0.08 - d.head.y * 0.22;
    let headY = d.head.x * 0.38;
    let headZ = c.tilt * 0.75;

    if (g.name === "tilt") headZ += 0.22 * g.s;

    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);

    for (const ear of this.ears) {
      const earTwitch = Math.sin(t * 3 + ear.side) * 0.04;
      ear.group.rotation.z = damp(ear.group.rotation.z, ear.side * -0.08 + earTwitch, 8, dt);
    }
  }
}
