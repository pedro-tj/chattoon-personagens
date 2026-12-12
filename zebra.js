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
