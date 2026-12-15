// Capivara Fofinha (ChatToon Custom Character — Apoiada no chão)
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, Mouth, damp } from "../rig.js";

export class Capivara extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    // --- Cores e Materiais (Suporta troca de cor via options.color) ---
    const furMain = new THREE.Color(options.color || "#9c6b43"); // Marrom caramelo/terroso típico
    const furDark = new THREE.Color("#52331c");                    // Focinho, orelhas e patinhas escuras
    const furLight = new THREE.Color("#bd8c62");                   // Barriga levemente mais clara
    const blushColor = new THREE.Color("#e88c94");                 // Bochechas rosadas discretas

    const bodyMat = new THREE.MeshStandardMaterial({ color: furMain, roughness: 0.68 });
    const darkMat = new THREE.MeshStandardMaterial({ color: furDark, roughness: 0.62 });
    const lightMat = new THREE.MeshStandardMaterial({ color: furLight, roughness: 0.68 });
    const blushMat = new THREE.MeshBasicMaterial({ color: blushColor, transparent: true, opacity: 0.45 });

    this.headHeight = 2.15;

    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Corpo Rechonchudo Sentado no Chão (y = 0, sem cauda) ---
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.0;
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    // Tronco gordinho e robusto em formato de barril/pêra
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, seg, seg), bodyMat);
    torso.position.set(0, 0.34, -0.03);
    torso.scale.set(1.06, 1.0, 1.04);
    bodyGroup.add(torso);

    // Barriguinha suave
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, seg, seg), lightMat);
    belly.position.set(0, 0.31, 0.14);
    belly.scale.set(0.9, 0.94, 0.68);
    bodyGroup.add(belly);

    // --- Patas Dianteiras Curtas (Apoiadas no chão em y = 0) ---
    this.legs = [];
    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.19, 0.24, 0.21);

      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 6, 12), bodyMat);
      leg.position.y = -0.09;
      legPivot.add(leg);

      // Patinha escura no chão (y = 0)
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), darkMat);
      paw.position.set(0, -0.195, 0.025);
      paw.scale.set(1.05, 0.55, 1.25);
      legPivot.add(paw);

      bodyGroup.add(legPivot);
      this.legs.push(legPivot);
    }

    // --- Patas Traseiras Dobradas no Chão (y = 0) ---
    for (const side of [-1, 1]) {
      const hip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), bodyMat);
      hip.position.set(side * 0.29, 0.17, -0.06);
      hip.scale.set(0.9, 0.95, 1.12);
      bodyGroup.add(hip);

      const backPaw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), darkMat);
      backPaw.position.set(side * 0.31, 0.052, 0.11);
      backPaw.scale.set(1.0, 0.55, 1.32);
      bodyGroup.add(backPaw);
    }

    // --- Cabeça Alongada / Bloco Arredondado de Capivara ---
    const head = new THREE.Group();
    head.position.set(0, 1.06, 0.08);
    this.float.add(head);
    this.head = head;

    // Crânio largo e levemente alongado para frente
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.51, seg, seg), bodyMat);
    headMesh.scale.set(1.02, 0.94, 1.12);
    head.add(headMesh);

    // --- Focinho Quadrado/Arredondado Característico da Capivara ---
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.3, seg, seg), darkMat);
    snout.position.set(0, -0.05, 0.43);
    snout.scale.set(1.18, 0.88, 0.92);
    head.add(snout);

    // Parte superior do focinho (ponte nasal reta típica de capivara)
    const noseBridge = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), bodyMat);
    noseBridge.position.set(0, 0.11, 0.35);
    noseBridge.scale.set(1.12, 0.65, 0.95);
    head.add(noseBridge);

    // Narinas bem separadas na frente do focinho
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0x1f1209, roughness: 0.4 })
      );
      nostril.position.set(side * 0.13, 0.03, 0.67);
      nostril.scale.set(0.85, 1.15, 0.55);
      nostril.rotation.z = side * -0.25;
      head.add(nostril);
    }

    // Bochechas rosadas discretas
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), blushMat);
      blush.position.set(side * 0.38, -0.1, 0.38);
      blush.scale.set(1.1, 0.65, 0.35);
      blush.rotation.y = side * 0.55;
      head.add(blush);
    }

    // --- Orelhinhas Pequenas e Arredondadas no Topo da Cabeça ---
    this.ears = [];
    for (const side of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.34, 0.41, -0.08);
      earPivot.rotation.set(-0.25, side * 0.25, side * -0.35);

      const outerEar = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), darkMat);
      outerEar.scale.set(0.95, 1.05, 0.42);
      earPivot.add(outerEar);

      head.add(earPivot);
      this.ears.push({ pivot: earPivot, side, baseZ: side * -0.35 });
    }

    // --- Olhos Tranquilos e Boca ---
    this.setupFace(head, furMain, furDark);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 1.0, 0);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.45, height: 2.1 };

    this.director.register({
      chill: { duration: 2.4, weight: 1.2, cooldown: 10 },
      earWiggle: { duration: 1.5, weight: 1.1, cooldown: 8 },
      tilt: { duration: 1.8, weight: 1.0, cooldown: 7 },
    });

    this.setPersona({
      idleMoods: { happy: 4, thinking: 3, celebrate: 1 },
      moodGestures: { happy: "earWiggle", thinking: "chill", celebrate: "earWiggle" },
      speechGestures: { thinking: "tilt", happy: "earWiggle", celebrate: "earWiggle" },
    });
  }

  setupFace(head, furColor, darkColor) {
    const q = this.quality;
    const lid = furColor.clone().offsetHSL(0, -0.05, -0.08).getHex();

    for (const side of [-1, 1]) {
      // Olhos posicionados mais para o alto e laterais, com expressão serena
      const eye = new Eye({ radius: 0.135, iris: 0x2b180a, lid, irisSize: 0.82, pupilSize: 0.55, quality: q });
      eye.group.position.set(side * 0.27, 0.16, 0.42);
      eye.group.rotation.y = side * 0.26;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: darkColor.getHex(), length: 0.11, quality: q });
      brow.place(side * 0.27, 0.32, 0.45);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    // Boquinha tranquila na parte inferior do focinho
    this.mouth = new Mouth({ width: 0.15, height: 0.08, lip: 0x3b2110, quality: q });
    this.mouth.group.position.set(0, -0.17, 0.65);
    this.mouth.group.rotation.x = 0.08;
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    // Respiração calma e pesada no chão (y = 0)
    this.bodyGroup.position.y = 0.0;
    const breathScale = 1 + Math.sin(t * 1.8) * 0.012 + d.breath * 0.008;
    this.bodyGroup.scale.set(1 + d.breath * 0.006, breathScale, 1 + d.breath * 0.006);

    // Orelhinhas mexendo rápido (típico de capivara)
    for (const ear of this.ears) {
      let wiggle = Math.sin(t * 2.2 + ear.side) * 0.03;
      if (g.name === "earWiggle") {
        wiggle = Math.sin(t * 26 + ear.side) * 0.18 * (g.s || 1);
      }
      ear.pivot.rotation.z = damp(ear.pivot.rotation.z, ear.baseZ + wiggle, 12, dt);
    }

    // Movimento sereno da cabeça
    this.head.position.y = damp(this.head.position.y, 1.06 + d.breath * 0.004, 6, dt);
    let headX = -talking * 0.05 - d.head.y * 0.18;
    let headY = d.head.x * 0.32;
    let headZ = c.tilt * 0.65;

    if (g.name === "chill") {
      headX += 0.08 * g.s;
      headZ += Math.sin(t * 1.5) * 0.06 * g.s;
    }
    if (g.name === "tilt") headZ += 0.2 * g.s;

    this.head.rotation.x = damp(this.head.rotation.x, headX, 6, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 6, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 6, dt);
  }
}
