// Zebra em Pé (Quadrúpede, sem cartola, apoiada firmemente no chão)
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
    const muzzleColor = new THREE.Color("#222328");                // Focinho e cascos escuros

    const bodyMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.5 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.5 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: muzzleColor, roughness: 0.3 });

    this.headHeight = 2.15;

    // Grupo Principal
    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Tronco e Corpo (Postura Quadrúpede em Pé) ---
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.0; // Base firme no nível 0
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    // Dorso horizontal alongado
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.42, 6 + q * 2, seg), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.52, -0.04);
    bodyGroup.add(torso);

    // Peitoral / Barriga arredondada
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, seg, seg), bodyMat);
    belly.scale.set(0.92, 0.85, 1.15);
    belly.position.set(0, 0.48, -0.02);
    bodyGroup.add(belly);

    // --- 4 Patas Retas com Cascos Apoiados no Chão (y = 0) ---
    this.legs = [];
    const legPositions = [
      { x: -0.2, z: 0.22 },   // Frontal Esquerda
      { x: 0.2, z: 0.22 },    // Frontal Direita
      { x: -0.2, z: -0.24 },  // Traseira Esquerda
      { x: 0.2, z: -0.24 },   // Traseira Direita
    ];

    legPositions.forEach((pos) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(pos.x, 0.44, pos.z);

      // Perna reta (altura 0.36, centro em -0.18 -> vai de y=0.44 até y=0.08)
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.36, 16), bodyMat);
      legMesh.position.y = -0.18;
      legPivot.add(legMesh);

      // Casco Preto assentado no chão (altura 0.08, centro em -0.40 -> base exata em y = 0)
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 16), muzzleMat);
      hoof.position.y = -0.40;
      legPivot.add(hoof);

      bodyGroup.add(legPivot);
      this.legs.push(legPivot);
    });

    // --- Cauda na Traseira ---
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.58, -0.42);
    bodyGroup.add(this.tailPivot);

    const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.36, 12), bodyMat);
    tailMesh.position.set(0, -0.14, -0.08);
    tailMesh.rotation.x = 0.45;
    this.tailPivot.add(tailMesh);

    const tailTuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 12), stripeMat);
    tailTuft.position.set(0, -0.32, -0.17);
    tailTuft.rotation.x = Math.PI + 0.45;
    this.tailPivot.add(tailTuft);

    // --- Cabeça (Sem cartola) ---
    const head = new THREE.Group();
    head.position.set(0, 1.18, 0.24);
    this.float.add(head);
    this.head = head;

    // Base da Cabeça
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.52, seg, seg), bodyMat);
    headMesh.scale.set(1.03, 0.97, 0.96);
    head.add(headMesh);

    // Focinho Escuro Proporcional
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.29, seg, seg), muzzleMat);
    muzzle.position.set(0, -0.14, 0.29);
    muzzle.scale.set(1.0, 0.8, 1.05);
    head.add(muzzle);

    // Narinas no focinho
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.5 }));
      nostril.position.set(side * 0.11, -0.08, 0.56);
      head.add(nostril);
    }

    // Listras na cabeça
    for (const [y, z, w] of [[0.34, 0.18, 0.5], [0.42, -0.05, 0.56], [0.4, -0.28, 0.5]]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 8, seg), stripeMat);
      stripe.position.set(0, y - 0.1, z);
      stripe.scale.set(w / 0.5 * 0.52, 0.62, 1);
      stripe.rotation.x = 0.5;
      head.add(stripe);
    }

    // Crina listrada no topo (sem cartola)
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.42), stripeMat);
    mane.position.set(0, 0.46, -0.14);
    mane.rotation.x = -0.15;
    head.add(mane);
    for (let i = 0; i < 3; i++) {
      const maneStripe = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.09), bodyMat);
      maneStripe.position.set(0, 0.56 - i * 0.02, -0.28 + i * 0.14);
      maneStripe.rotation.x = -0.15;
      head.add(maneStripe);
    }

    // Orelhas de zebra
    this.ears = [];
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.34, 0.42, -0.05);
      const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, seg), bodyMat);
      outerEar.rotation.set(-0.1, 0, side * -0.25);
      earGroup.add(outerEar);
      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, seg), stripeMat);
      innerEar.position.set(0, 0, 0.02);
      innerEar.rotation.set(-0.1, 0, side * -0.25);
      earGroup.add(innerEar);
      head.add(earGroup);
      this.ears.push({ group: earGroup, side });
    }

    // Listras no dorso
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 8, seg), stripeMat);
      stripe.position.set(0, 0.52, 0.18 - i * 0.17);
      stripe.scale.set(0.95, 1.0, 1);
      bodyGroup.add(stripe);
    }

    // Listras nas patas
    for (const leg of this.legs) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), stripeMat);
      stripe.position.y = -0.22;
      stripe.rotation.x = Math.PI / 2;
      leg.add(stripe);
    }

    // --- Rosto (Olhos e Boca) ---
    this.setupFace(head, baseColor);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 1.05, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.3, height: 2.2 };

    this.director.register({
      paw: { duration: 1.8, weight: 1.0, cooldown: 10 },    // bate o casco no chão
      wag: { duration: 2.0, weight: 0.9, cooldown: 10 },    // balança a cauda
      tilt: { duration: 1.5, weight: 1.1, cooldown: 6 },    // cabecinha de lado
    });

    this.setPersona({
      idleMoods: { happy: 3, thinking: 2, celebrate: 1 },
      moodGestures: { happy: "wag", thinking: "tilt", celebrate: "paw" },
      speechGestures: { thinking: "tilt", happy: "wag", celebrate: "paw" },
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

    // Respiração leve, cascos firmes no chão
    const bounce = Math.sin(t * 2) * 0.008 + d.breath * 0.004;
    this.bodyGroup.position.y = damp(this.bodyGroup.position.y, bounce, 8, dt);

    // Patas: passo leve falando; casco batendo no "paw"
    this.legs.forEach((leg, i) => {
      let step = talking ? Math.sin(t * 7 + i * 1.6) * 0.04 : Math.sin(t * 1.5 + i) * 0.01;
      if (g.name === "paw" && i === 1) step = Math.sin(t * 14) * 0.35 * g.s;
      leg.rotation.x = damp(leg.rotation.x, step, 8, dt);
    });

    let tailWag = Math.sin(t * 3) * 0.12;
    if (g.name === "wag") tailWag = Math.sin(t * 16) * 0.4 * (g.s || 1);
    this.tailPivot.rotation.y = damp(this.tailPivot.rotation.y, tailWag, 10, dt);

    let headX = -talking * 0.08 - d.head.y * 0.22;
    let headY = d.head.x * 0.38;
    let headZ = c.tilt * 0.75;
    if (g.name === "tilt") headZ += 0.22 * g.s;
    if (g.name === "paw") headX += 0.1 * g.s;
    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);

    for (const ear of this.ears) {
      const earTwitch = Math.sin(t * 3 + ear.side) * 0.04;
      ear.group.rotation.z = damp(ear.group.rotation.z, ear.side * -0.08 + earTwitch, 8, dt);
    }
  }
}
