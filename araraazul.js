// Arara-Azul — Meio Termo (Corpo separado no chão + Bico articulado de 2 mandíbulas)
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, damp, smooth } from "../rig.js";

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ Bico Articulado de Arara
// Substitui o Mouth padrão: duas mandíbulas curvas (superior preta com gancho + inferior amarela/escura)
class MacawBeak {
  constructor(quality) {
    const seg = [14, 22, 30][quality];
    const topMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1c23, roughness: 0.28, clearcoat: 0.65, clearcoatRoughness: 0.2 });
    const lowMat = new THREE.MeshPhysicalMaterial({ color: 0x2a2d37, roughness: 0.35, clearcoat: 0.45 });
    const yellowMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.42 });

    this.group = new THREE.Group();
    this.tilt = 0.22;
    this.size = 1.0;

    const mandible = (w, h, len, hook, curvePower = 2.5) => {
      const g = new THREE.SphereGeometry(1, seg, seg);
      g.rotateX(Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const u = (z + 1) / 2; // 0 base ... 1 ponta
        const taper = Math.pow(1 - u * 0.88, 0.62);
        p.setXYZ(
          i,
          x * w * taper,
          y * h * taper - hook * Math.pow(u, curvePower),
          Math.pow(u, 0.85) * len - len * 0.22
        );
      }
      g.computeVertexNormals();
      return g;
    };

    // Mandíbula superior forte e curvada para baixo
    this.upper = new THREE.Mesh(mandible(0.11, 0.09, 0.29, 0.135, 2.6), topMat);

    // Base amarela discreta na raiz do bico
    const cere = new THREE.Mesh(new THREE.SphereGeometry(0.105, seg, seg), yellowMat);
    cere.scale.set(1.15, 0.68, 0.72);
    cere.position.set(0, -0.02, -0.015);
    this.group.add(cere);

    // Mandíbula inferior articulada (abre e fecha ao falar)
    this.lowerPivot = new THREE.Group();
    this.lowerPivot.position.set(0, -0.036, -0.015);
    this.lower = new THREE.Mesh(mandible(0.084, 0.052, 0.19, 0.02, 2.0), lowMat);
    this.lower.position.set(0, -0.014, 0.01);
    this.lowerPivot.add(this.lower);

    // Interior da boca e língua
    this.inside = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0x3b0c1a }));
    this.inside.scale.set(0.07, 0.05, 0.1);
    this.inside.position.set(0, -0.04, 0.01);

    this.tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe0526c }));
    this.tongue.scale.set(0.05, 0.02, 0.08);
    this.tongue.position.set(0, 0.012, 0.045);
    this.lowerPivot.add(this.tongue);

    this.group.add(this.upper, this.lowerPivot, this.inside);
  }

  set({ open, smile, frown, round }) {
    const jaw = Math.min(1, open * 0.92 + round * 0.55);
    this.lowerPivot.rotation.x = jaw * 0.85;
    this.upper.rotation.x = -jaw * 0.25;
    this.group.rotation.x = this.tilt - jaw * 0.22;
    const k = this.size;
    this.group.scale.set(k * (1 + smile * 0.05 - frown * 0.04 + round * 0.06), k, k);
  }
}

// ------------------------------------------------------------------ Arara-Azul
export class AraraAzul extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    // --- Cores (Suporta troca via options.color) ---
    const blueMain = new THREE.Color(options.color || "#1d63dc");
    const blueLight = new THREE.Color("#5499f8");
    const blueDark = new THREE.Color("#103a8c");
    const yellowColor = new THREE.Color("#facc15");

    const bodyMat = new THREE.MeshStandardMaterial({ color: blueMain, roughness: 0.48 });
    const lightMat = new THREE.MeshStandardMaterial({ color: blueLight, roughness: 0.48 });
    const darkMat = new THREE.MeshStandardMaterial({ color: blueDark, roughness: 0.52 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: yellowColor, roughness: 0.4 });

    this.headHeight = 2.25;

    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Corpo Redondinho Apoiado no Chão (y = 0, sem galho) ---
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.0;
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    // Tronco oval separado da cabeça (proporção de papagaio/arara)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.31, seg, seg), bodyMat);
    torso.position.set(0, 0.36, -0.02);
    torso.scale.set(0.95, 1.16, 0.9);
    bodyGroup.add(torso);

    // Peitoral azul mais claro
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.23, seg, seg), lightMat);
    chest.position.set(0, 0.34, 0.13);
    chest.scale.set(0.84, 1.02, 0.65);
    bodyGroup.add(chest);

    // --- Asas Laterais Articuladas ---
    this.wings = [];
    for (const side of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.28, 0.52, 0.0);

      const wingUpper = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), lightMat);
      wingUpper.position.set(side * 0.03, -0.14, -0.02);
      wingUpper.scale.set(0.4, 1.35, 0.92);
      wingUpper.rotation.z = side * -0.14;
      wingPivot.add(wingUpper);

      const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 12), darkMat);
      wingTip.position.set(side * 0.05, -0.34, -0.06);
      wingTip.rotation.x = Math.PI - 0.15;
      wingTip.rotation.z = side * 0.12;
      wingTip.scale.set(0.45, 1.0, 0.85);
      wingPivot.add(wingTip);

      bodyGroup.add(wingPivot);
      this.wings.push({ pivot: wingPivot, side });
    }

    // --- Patas Amarelas Firmes no Chão (y = 0) ---
    this.legs = [];
    for (const side of [-1, 1]) {
      const footPivot = new THREE.Group();
      footPivot.position.set(side * 0.14, 0.08, 0.06);

      for (const toe of [-1, 0, 1]) {
        const toeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.085, 6, 10), yellowMat);
        toeMesh.rotation.x = Math.PI / 2;
        toeMesh.rotation.y = toe * 0.26;
        toeMesh.position.set(toe * 0.03, -0.056, 0.05);
        footPivot.add(toeMesh);
      }

      bodyGroup.add(footPivot);
      this.legs.push(footPivot);
    }

    // --- Cauda Longa de Arara ---
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.18, -0.25);
    bodyGroup.add(this.tailPivot);

    const tailConfigs = [
      { x: 0, len: 0.72, rotZ: 0, mat: darkMat },
      { x: -0.055, len: 0.56, rotZ: 0.12, mat: bodyMat },
      { x: 0.055, len: 0.56, rotZ: -0.12, mat: bodyMat },
    ];
    tailConfigs.forEach((cfg) => {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.055, cfg.len, 10), cfg.mat);
      feather.position.set(cfg.x, -0.06, -cfg.len * 0.45);
      feather.rotation.x = -Math.PI / 2 + 0.18;
      feather.rotation.z = cfg.rotZ;
      feather.scale.set(1.0, 1.0, 0.35);
      this.tailPivot.add(feather);
    });

    // --- Cabeça Grande Expressiva ---
    const head = new THREE.Group();
    head.position.set(0, 1.13, 0.06);
    this.float.add(head);
    this.head = head;

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.51, seg, seg), bodyMat);
    headMesh.scale.set(1.01, 0.98, 0.96);
    head.add(headMesh);

    // Topete de penas azuis no topo da cabeça
    for (let i = 0; i < 3; i++) {
      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24 - i * 0.03, 10), i === 0 ? lightMat : bodyMat);
      feather.position.set((i - 1) * 0.05, 0.54 - i * 0.02, -0.04 - i * 0.05);
      feather.rotation.set(-0.32 - i * 0.14, 0, (1 - i) * 0.15);
      feather.scale.set(1.0, 1.0, 0.45);
      head.add(feather);
    }

    // --- Rosto (Olhos com aro amarelo fino + Bico articulado de 2 mandíbulas) ---
    this.setupFace(head, blueMain, yellowMat);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 1.05, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.45, height: 2.2 };

    this.director.register({
      flap: { duration: 1.8, weight: 1.2, cooldown: 9 },
      wag: { duration: 2.0, weight: 1.0, cooldown: 8 },
      tilt: { duration: 1.6, weight: 1.1, cooldown: 6 },
      squawk: { duration: 1.6, weight: 0.8, cooldown: 16 },
    });

    this.setPersona({
      idleMoods: { happy: 4, thinking: 2, celebrate: 2 },
      moodGestures: { happy: "flap", thinking: "tilt", celebrate: "flap" },
      speechGestures: { thinking: "tilt", happy: "flap", celebrate: "flap" },
    });
  }

  setupFace(head, furColor, yellowMat) {
    const q = this.quality;
    const lid = furColor.clone().offsetHSL(0, -0.05, -0.08).getHex();

    for (const side of [-1, 1]) {
      // Aro amarelo fino e discreto (não parece óculos de coruja)
      const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.018, 10, 24), yellowMat);
      eyeRing.position.set(side * 0.22, 0.07, 0.422);
      eyeRing.rotation.y = side * 0.16;
      head.add(eyeRing);

      const eye = new Eye({ radius: 0.148, iris: 0xd97706, lid, irisSize: 0.82, pupilSize: 0.52, quality: q });
      eye.group.position.set(side * 0.22, 0.07, 0.415);
      eye.group.rotation.y = side * 0.16;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: 0x103a8c, length: 0.12, quality: q });
      brow.place(side * 0.22, 0.26, 0.455);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    // Bico articulado é o próprio this.mouth (sem boca humana duplicada embaixo)
    this.mouth = new MacawBeak(q);
    this.mouth.group.position.set(0, -0.09, 0.49);
    this.mouth.tilt = 0.22;
    this.mouth.size = 1.18;
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    // Corpo firme no chão (y = 0) com respiração sutil
    this.bodyGroup.position.y = 0.0;
    const breathScale = 1 + d.breath * 0.012;
    this.bodyGroup.scale.set(1, breathScale, 1);

    // Bater de asas ao falar ou celebrar
    for (const wing of this.wings) {
      let flapAngle = Math.sin(t * 2.5) * 0.04;
      if (g.name === "flap") {
        flapAngle = (0.35 + Math.sin(t * 18) * 0.35) * (g.s || 1);
      } else if (talking > 0.1) {
        flapAngle = 0.12 + Math.sin(t * 10) * 0.1 * talking;
      }
      wing.pivot.rotation.z = damp(wing.pivot.rotation.z, wing.side * flapAngle, 10, dt);
    }

    // Balanço suave da cauda
    let tailWag = Math.sin(t * 2.4) * 0.08;
    if (g.name === "wag") tailWag = Math.sin(t * 12) * 0.25 * (g.s || 1);
    this.tailPivot.rotation.y = damp(this.tailPivot.rotation.y, tailWag, 8, dt);

    // Movimento da cabeça
    this.head.position.y = damp(this.head.position.y, 1.13 + d.breath * 0.005, 8, dt);
    let headX = -talking * 0.07 - d.head.y * 0.22;
    let headY = d.head.x * 0.38;
    let headZ = c.tilt * 0.75;

    if (g.name === "tilt") headZ += 0.24 * g.s;
    if (g.name === "squawk") headX -= Math.sin(g.p * Math.PI) * 0.15 * g.s;

    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);
  }
}
