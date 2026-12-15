// Tubarão Fofinho (ChatToon Custom Character — Nadando no ar)
// Cabeça com boca articulada e dentinhos + corpo hidrodinâmico nadando:
// focinho pontudo, nadadeira dorsal, guelras e cauda em meia-lua.
import * as THREE from "../../vendor/three/three.module.js";
import { Brow, Character, Eye, damp } from "../rig.js";

// ------------------------------------------------------------------ Boca Articulada de Tubarão
// Mandíbula inferior articulada + fileiras de dentinhos brancos
class SharkMouth {
  constructor(quality) {
    const seg = [14, 20, 28][quality];
    const insideMat = new THREE.MeshBasicMaterial({ color: 0x5c1124 });
    const gumMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const jawMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });

    this.group = new THREE.Group();
    this.size = 1.0;

    const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.18, seg, seg), insideMat);
    cavity.scale.set(1.35, 0.72, 0.65);
    this.group.add(cavity);

    const upperGum = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20, Math.PI), gumMat);
    upperGum.rotation.x = Math.PI / 2;
    upperGum.position.set(0, 0.04, 0.05);
    upperGum.scale.set(1.25, 0.7, 1.0);
    this.group.add(upperGum);

    const toothGeo = new THREE.ConeGeometry(0.024, 0.055, 6);
    for (let i = -3; i <= 3; i++) {
      const ang = (i / 3.5) * 1.15;
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.position.set(Math.sin(ang) * 0.19, 0.02, Math.cos(ang) * 0.11 + 0.04);
      tooth.rotation.x = Math.PI - 0.15;
      tooth.rotation.z = -ang * 0.2;
      this.group.add(tooth);
    }

    this.lowerPivot = new THREE.Group();
    this.lowerPivot.position.set(0, -0.02, -0.02);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.19, seg, seg), jawMat);
    chin.position.set(0, -0.05, 0.04);
    chin.scale.set(1.25, 0.52, 0.75);
    this.lowerPivot.add(chin);

    const lowerGum = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 8, 18, Math.PI), gumMat);
    lowerGum.rotation.x = Math.PI / 2;
    lowerGum.position.set(0, -0.015, 0.06);
    lowerGum.scale.set(1.2, 0.65, 1.0);
    this.lowerPivot.add(lowerGum);

    for (let i = -2; i <= 2; i++) {
      const ang = (i / 2.6) * 1.05;
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.scale.setScalar(0.85);
      tooth.position.set(Math.sin(ang) * 0.165, 0.005, Math.cos(ang) * 0.095 + 0.055);
      tooth.rotation.x = 0.15;
      this.lowerPivot.add(tooth);
    }

    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), gumMat);
    tongue.position.set(0, -0.02, 0.07);
    tongue.scale.set(1.15, 0.35, 1.1);
    this.lowerPivot.add(tongue);

    this.group.add(this.lowerPivot);
  }

  set({ open, smile, frown, round }) {
    const jaw = Math.min(1, open * 0.95 + round * 0.55);
    this.lowerPivot.rotation.x = 0.15 + jaw * 0.68;
    const k = this.size;
    this.group.scale.set(
      k * (1 + smile * 0.08 - frown * 0.05 + round * 0.06),
      k * (1 + open * 0.08),
      k
    );
  }
}

// ------------------------------------------------------------------ Tubarão
export class Tubarao extends Character {
  constructor(options) {
    super(options);
    const q = this.quality;
    const seg = [20, 32, 48][q];

    const sharkMain = new THREE.Color(options.color || "#3b82f6");
    const sharkDark = sharkMain.clone().offsetHSL(0, 0.05, -0.14);
    const bellyWhite = new THREE.Color("#f8fafc");
    const gillColor = new THREE.Color("#1e3a8a");

    const bodyMat = new THREE.MeshStandardMaterial({ color: sharkMain, roughness: 0.42 });
    const darkMat = new THREE.MeshStandardMaterial({ color: sharkDark, roughness: 0.45 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: bellyWhite, roughness: 0.5 });
    const gillMat = new THREE.MeshStandardMaterial({ color: gillColor, roughness: 0.5 });

    this.headHeight = 2.2;
    this.float = new THREE.Group();
    this.root.add(this.float);

    // --- Corpo hidrodinâmico nadando (fusiforme, inclinado para frente) ---
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.55;
    bodyGroup.rotation.x = 0.12;
    this.float.add(bodyGroup);
    this.bodyGroup = bodyGroup;

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, seg, seg), bodyMat);
    torso.scale.set(0.92, 0.95, 1.35);
    bodyGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.38, seg, seg), bellyMat);
    belly.position.set(0, -0.14, 0.1);
    belly.scale.set(0.85, 0.8, 1.25);
    bodyGroup.add(belly);

    // Nadadeiras peitorais
    this.fins = [];
    for (const side of [-1, 1]) {
      const finPivot = new THREE.Group();
      finPivot.position.set(side * 0.34, -0.18, 0.22);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, seg), darkMat);
      fin.position.set(side * 0.2, -0.08, -0.05);
      fin.rotation.z = side * (Math.PI / 2 + 0.5);
      fin.scale.set(0.35, 1.0, 1.1);
      finPivot.add(fin);
      bodyGroup.add(finPivot);
      this.fins.push({ pivot: finPivot, side });
    }

    // Cauda em meia-lua
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.02, -0.52);
    bodyGroup.add(this.tailPivot);

    const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, seg), bodyMat);
    tailBase.position.set(0, 0, -0.2);
    tailBase.rotation.x = -Math.PI / 2;
    tailBase.scale.set(0.8, 1.0, 0.9);
    this.tailPivot.add(tailBase);

    const upperLobe = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, seg), darkMat);
    upperLobe.position.set(0, 0.26, -0.48);
    upperLobe.rotation.x = -0.55;
    upperLobe.scale.set(0.25, 1.0, 1.0);
    this.tailPivot.add(upperLobe);

    const lowerLobe = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.4, seg), darkMat);
    lowerLobe.position.set(0, -0.18, -0.44);
    lowerLobe.rotation.x = Math.PI + 0.5;
    lowerLobe.scale.set(0.25, 1.0, 1.0);
    this.tailPivot.add(lowerLobe);

    // --- Cabeça grande com focinho pontudo (na frente do corpo) ---
    const head = new THREE.Group();
    head.position.set(0, 0.18, 0.5);
    bodyGroup.add(head);
    this.head = head;

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.48, seg, seg), bodyMat);
    headMesh.scale.set(1.04, 0.96, 1.08);
    head.add(headMesh);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.34, seg, seg), bodyMat);
    snout.position.set(0, 0.04, 0.32);
    snout.scale.set(1.05, 0.72, 1.12);
    head.add(snout);

    const lowerFace = new THREE.Mesh(new THREE.SphereGeometry(0.4, seg, seg), bellyMat);
    lowerFace.position.set(0, -0.14, 0.15);
    lowerFace.scale.set(1.02, 0.72, 1.05);
    head.add(lowerFace);

    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), gillMat);
      nostril.position.set(side * 0.13, 0.03, 0.63);
      nostril.scale.set(1.2, 0.6, 0.5);
      head.add(nostril);
    }

    // Guelras nas laterais
    for (const side of [-1, 1]) {
      for (let g = 0; g < 3; g++) {
        const gill = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.12, 4, 8), gillMat);
        gill.position.set(side * 0.46, -0.06, -0.06 - g * 0.065);
        gill.rotation.set(0.15, side * 0.25, side * -0.18);
        head.add(gill);
      }
    }

    // Barbatana dorsal no topo da cabeça
    const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 14), darkMat);
    dorsalFin.position.set(0, 0.54, -0.06);
    dorsalFin.rotation.x = -0.35;
    dorsalFin.scale.set(0.32, 1.0, 1.25);
    head.add(dorsalFin);

    this.setupFace(head, sharkMain, sharkDark);

    this.bubbleAnchor = new THREE.Object3D();
    this.bubbleAnchor.position.set(0, 0.95, 0.2);
    head.add(this.bubbleAnchor);
    this.extent = { width: 1.5, height: 2.2 };

    this.director.register({
      swim: { duration: 2.2, weight: 1.2, cooldown: 8 },
      chomp: { duration: 1.4, weight: 1.0, cooldown: 12 },
      tilt: { duration: 1.6, weight: 1.0, cooldown: 7 },
    });

    this.setPersona({
      idleMoods: { happy: 4, thinking: 2, celebrate: 2 },
      moodGestures: { happy: "swim", thinking: "tilt", celebrate: "chomp" },
      speechGestures: { thinking: "tilt", happy: "swim", celebrate: "chomp" },
    });
  }

  setupFace(head, furColor, darkColor) {
    const q = this.quality;
    const lid = furColor.clone().offsetHSL(0, -0.04, -0.1).getHex();

    for (const side of [-1, 1]) {
      const eye = new Eye({ radius: 0.145, iris: 0x0f172a, lid, irisSize: 0.85, pupilSize: 0.58, quality: q });
      eye.group.position.set(side * 0.27, 0.12, 0.38);
      eye.group.rotation.y = side * 0.34;
      head.add(eye.group);
      this.eyes.push(eye);

      const brow = new Brow({ side, color: darkColor.getHex(), length: 0.13, quality: q });
      brow.place(side * 0.27, 0.3, 0.41);
      head.add(brow.mesh);
      this.brows.push(brow);
    }

    this.mouth = new SharkMouth(q);
    this.mouth.group.position.set(0, -0.11, 0.46);
    this.mouth.size = 1.05;
    head.add(this.mouth.group);
  }

  animate(dt, t, state) {
    const c = this.cur, d = this.director;
    const g = d.curve();
    const talking = c.speak;

    // Nado: corpo ondula, cauda balança de um lado para o outro
    const swimSpeed = g.name === "swim" ? 10 : 4.5;
    const swimAmp = g.name === "swim" ? 0.45 : 0.26;
    this.tailPivot.rotation.y = damp(this.tailPivot.rotation.y,
      Math.sin(t * swimSpeed) * swimAmp, 8, dt);
    this.bodyGroup.rotation.y = damp(this.bodyGroup.rotation.y,
      Math.sin(t * swimSpeed - 0.6) * swimAmp * 0.35, 8, dt);

    let bob = Math.sin(t * 1.9) * 0.035 + d.breath * 0.01;
    if (g.name === "swim") bob += Math.sin(t * 10) * 0.02 * g.s;
    this.bodyGroup.position.y = damp(this.bodyGroup.position.y, 0.55 + bob, 8, dt);

    for (const fin of this.fins) {
      let flap = Math.sin(t * swimSpeed - 0.4 + fin.side) * 0.12;
      if (talking > 0.1) flap += 0.12 * talking;
      fin.pivot.rotation.z = damp(fin.pivot.rotation.z, fin.side * flap, 8, dt);
    }

    let headX = -talking * 0.05 - d.head.y * 0.2;
    let headY = d.head.x * 0.4 + Math.sin(t * swimSpeed - 1.0) * swimAmp * 0.2;
    let headZ = c.tilt * 0.7;
    if (g.name === "tilt") headZ += 0.24 * g.s;
    if (g.name === "chomp") headX += Math.abs(Math.sin(t * 16)) * 0.16 * g.s;
    this.head.rotation.x = damp(this.head.rotation.x, headX, 8, dt);
    this.head.rotation.y = damp(this.head.rotation.y, headY, 8, dt);
    this.head.rotation.z = damp(this.head.rotation.z, headZ, 8, dt);
    this.head.position.z = damp(this.head.position.z,
      0.5 + (g.name === "chomp" ? 0.12 * g.s : 0), 8, dt);
  }
}
