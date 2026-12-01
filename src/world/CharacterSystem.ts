import * as THREE from 'three';
import { CastCharacter } from '../config/castRoster';
import { gameStore } from '../state/gameStore';

export interface SpawnedCharacterNode {
  data: CastCharacter;
  group: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  tagEl: HTMLDivElement;
  basePos: THREE.Vector3;
  phaseOffset: number;
  patrolDir: number;
}

export class CharacterSystem {
  private containerEl: HTMLElement;
  private activeNodes: SpawnedCharacterNode[] = [];
  private onSelectCharacter: (char: CastCharacter) => void;

  constructor(containerEl: HTMLElement, onSelectCharacter: (char: CastCharacter) => void) {
    this.containerEl = containerEl;
    this.onSelectCharacter = onSelectCharacter;
  }

  public clear(): void {
    this.activeNodes.forEach((n) => n.tagEl.remove());
    this.activeNodes = [];
    this.containerEl.innerHTML = '';
  }

  public spawnCharactersForDeck(
    sceneGroup: THREE.Group,
    characters: CastCharacter[],
    registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
  ): void {
    this.clear();

    characters.forEach((char, idx) => {
      const { group, headGroup, leftArm, rightArm, leftLeg, rightLeg, hitMesh } =
        this.buildStylizedCharacterMesh(char);

      const startY = char.activity === 'seated' ? char.position[1] - 0.14 : char.position[1];
      group.position.set(char.position[0], startY, char.position[2]);
      group.rotation.y = char.rotationY;
      sceneGroup.add(group);

      registerInteractive(hitMesh, char.handle, `${char.roleTitle} · ${char.statusLine}`, () => {
        this.onSelectCharacter(char);
      });

      const tagEl = document.createElement('div');
      tagEl.className = `nametag-pill ${char.isCrew ? 'is-crew' : ''}`;
      tagEl.innerHTML = `
        <span class="nametag-dot ${char.isCrew ? 'crew-dot' : ''}"></span>
        <span class="nametag-handle">${char.handle}</span>
        <span class="nametag-role">${char.roleTitle}</span>
      `;
      tagEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onSelectCharacter(char);
      });
      this.containerEl.appendChild(tagEl);

      this.activeNodes.push({
        data: char,
        group,
        headGroup,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        tagEl,
        basePos: new THREE.Vector3(char.position[0], startY, char.position[2]),
        phaseOffset: idx * 1.43,
        patrolDir: idx % 2 === 0 ? 1 : -1,
      });
    });
  }

  private buildStylizedCharacterMesh(char: CastCharacter): {
    group: THREE.Group;
    headGroup: THREE.Group;
    leftArm: THREE.Mesh;
    rightArm: THREE.Mesh;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    hitMesh: THREE.Mesh;
  } {
    const group = new THREE.Group();

    const uniformMat = new THREE.MeshStandardMaterial({
      color: char.uniformColor,
      roughness: 0.48,
      metalness: 0.18,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: char.accentColor,
      roughness: 0.28,
      metalness: 0.75,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: char.skinTone,
      roughness: 0.55,
    });
    const trouserMat = new THREE.MeshStandardMaterial({
      color: '#162238',
      roughness: 0.65,
    });

    // Legs (With top pivot so walking swings from the hip naturally)
    const legGeo = new THREE.CapsuleGeometry(0.105, 0.48, 6, 10);
    legGeo.translate(0, -0.24, 0);
    const leftLeg = new THREE.Mesh(legGeo, trouserMat);
    leftLeg.position.set(-0.14, 0.62, 0);
    const rightLeg = new THREE.Mesh(legGeo, trouserMat);
    rightLeg.position.set(0.14, 0.62, 0);

    if (char.activity === 'seated') {
      leftLeg.rotation.x = -Math.PI / 2.4;
      rightLeg.rotation.x = -Math.PI / 2.4;
    }
    group.add(leftLeg, rightLeg);

    // Torso coat / jacket
    const torsoGeo = new THREE.CapsuleGeometry(0.23, 0.46, 8, 14);
    const torso = new THREE.Mesh(torsoGeo, uniformMat);
    torso.position.set(0, 1.02, 0);
    group.add(torso);

    // Brass chest stripe / badge (Positioned on the front +Z side where the eyes are!)
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.06), accentMat);
    badge.position.set(0, 1.18, 0.22);
    group.add(badge);

    // Epaulettes for Officers / Captain
    if (char.isCrew) {
      const epL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.18), accentMat);
      epL.position.set(-0.24, 1.32, 0);
      const epR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.18), accentMat);
      epR.position.set(0.24, 1.32, 0);
      group.add(epL, epR);
    }

    // Arms (With shoulder pivot at top so arm gestures and swings look natural and never bend backward!)
    const armGeo = new THREE.CapsuleGeometry(0.082, 0.44, 6, 10);
    armGeo.translate(0, -0.22, 0);
    const leftArm = new THREE.Mesh(armGeo, uniformMat);
    leftArm.position.set(-0.33, 1.24, 0);
    const rightArm = new THREE.Mesh(armGeo, uniformMat);
    rightArm.position.set(0.33, 1.24, 0);
    group.add(leftArm, rightArm);

    // Head Group (Eyes and Hat Visor face +Z consistently!)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.56, 0);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
    headGroup.add(headMesh);

    const eyeMat = new THREE.MeshBasicMaterial({ color: '#091322' });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
    leftEye.position.set(-0.07, 0.03, 0.19);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
    rightEye.position.set(0.07, 0.03, 0.19);
    headGroup.add(leftEye, rightEye);

    // Role Hats
    if (char.hatType === 'captain' || char.hatType === 'officer') {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.2, 0.12, 16),
        char.hatType === 'captain'
          ? new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.4 })
          : uniformMat
      );
      crown.position.set(0, 0.18, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.22), accentMat);
      visor.position.set(0, 0.13, 0.12);
      headGroup.add(crown, visor);
    } else if (char.hatType === 'chef') {
      const toque = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.18, 0.28, 16),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
      );
      toque.position.set(0, 0.26, 0);
      headGroup.add(toque);
    } else if (char.hatType === 'guard' || char.hatType === 'beanie') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        accentMat
      );
      cap.position.set(0, 0.04, 0);
      headGroup.add(cap);
    }

    group.add(headGroup);

    // Invisible interaction hitbox
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.9, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(0, 0.95, 0);
    group.add(hitMesh);

    return { group, headGroup, leftArm, rightArm, leftLeg, rightLeg, hitMesh };
  }

  public update(elapsedTime: number, camera: THREE.Camera, dt = 0.016): void {
    const showTags = gameStore.getState().showNametags;
    const reducedMotion = gameStore.getState().reducedMotion;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const projVec = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);

    this.activeNodes.forEach((node) => {
      const t = elapsedTime + node.phaseOffset;
      const char = node.data;

      if (!reducedMotion) {
        // 1. Active Guard Patrol along X-axis at the Command Bridge entrance
        if (char.activity === 'guard_patrol' && char.patrolRangeX) {
          const speed = char.walkSpeed || 1.3;
          node.group.position.x += node.patrolDir * speed * dt;
          if (node.group.position.x > char.patrolRangeX[1]) {
            node.group.position.x = char.patrolRangeX[1];
            node.patrolDir = -1;
          } else if (node.group.position.x < char.patrolRangeX[0]) {
            node.group.position.x = char.patrolRangeX[0];
            node.patrolDir = 1;
          }
          node.group.rotation.y = node.patrolDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          node.headGroup.rotation.y = Math.sin(t * 1.6) * 0.3;

          const stride = Math.sin(t * 6.0) * 0.42;
          node.leftLeg.rotation.x = stride;
          node.rightLeg.rotation.x = -stride;
          node.leftArm.rotation.x = -stride * 0.65;
          node.rightArm.rotation.x = stride * 0.65;
          node.group.position.y = node.basePos.y + Math.abs(Math.sin(t * 6.0)) * 0.03;
        }
        // 2. Normal NPC Passengers Walking Up and Down Clear Corridor Lanes
        else if (char.activity === 'walking' && char.patrolRangeZ) {
          const speed = char.walkSpeed || 1.05;
          node.group.position.z += node.patrolDir * speed * dt;
          if (node.group.position.z > char.patrolRangeZ[1]) {
            node.group.position.z = char.patrolRangeZ[1];
            node.patrolDir = -1;
          } else if (node.group.position.z < char.patrolRangeZ[0]) {
            node.group.position.z = char.patrolRangeZ[0];
            node.patrolDir = 1;
          }
          // Face direction of travel (+Z = 0, -Z = Math.PI)
          node.group.rotation.y = node.patrolDir > 0 ? 0 : Math.PI;
          node.headGroup.rotation.y = Math.sin(t * 1.1) * 0.2;

          const stride = Math.sin(t * 5.2) * 0.36;
          node.leftLeg.rotation.x = stride;
          node.rightLeg.rotation.x = -stride;
          node.leftArm.rotation.x = -stride * 0.6;
          node.rightArm.rotation.x = stride * 0.6;
          node.group.position.y = node.basePos.y + Math.abs(Math.sin(t * 5.2)) * 0.025;
        }
        // 3. Captain @jettfunn Actively Steering Helm & Scanning Instruments (Forward arm reach = negative X rotation!)
        else if (char.activity === 'helm') {
          node.group.position.y = node.basePos.y + Math.sin(t * 2.0) * 0.012;
          node.headGroup.rotation.y = Math.sin(t * 1.1) * 0.38;
          node.headGroup.rotation.x = Math.cos(t * 0.8) * 0.06;
          // Arms reach forward (+Z in local character space) to grip and turn the ship wheel
          node.leftArm.rotation.x = -0.95 + Math.sin(t * 2.8) * 0.22;
          node.rightArm.rotation.x = -0.95 - Math.sin(t * 2.8) * 0.22;
        }
        // 4. Co-Captain @collin.etheridge, Navigator @f3lix & Chef @makieruo Operating Consoles/Counters
        else if (char.activity === 'console' || char.activity === 'cooking') {
          node.group.position.y = node.basePos.y + Math.sin(t * 2.0) * 0.012;
          node.headGroup.rotation.y = Math.sin(t * 1.4) * 0.32;
          node.headGroup.rotation.x = -0.1 + Math.cos(t * 1.7) * 0.07;
          // Alternating forward button-pressing gestures without moving into the counter!
          node.leftArm.rotation.x = -0.82 + Math.sin(t * 4.2) * 0.22;
          node.rightArm.rotation.x = -0.82 + Math.cos(t * 4.8) * 0.25;
        }
        // 5. Seated Passengers in Basic & Premium Decks
        else {
          node.group.position.y = node.basePos.y + Math.sin(t * 1.8) * 0.008;
          node.headGroup.rotation.y = Math.sin(t * 0.85) * 0.22;
          node.leftArm.rotation.x = -0.45 + Math.sin(t * 1.3) * 0.05;
          node.rightArm.rotation.x = -0.45 - Math.sin(t * 1.3) * 0.05;
        }
      }

      if (!showTags) {
        node.tagEl.style.display = 'none';
        return;
      }

      node.group.getWorldPosition(projVec);
      projVec.y += char.activity === 'seated' ? 1.82 : 1.98;
      const dist = camPos.distanceTo(projVec);

      if (dist > 18.5) {
        node.tagEl.style.display = 'none';
        return;
      }

      projVec.project(camera);
      if (projVec.z > 1 || projVec.z < -1) {
        node.tagEl.style.display = 'none';
        return;
      }

      const x = (projVec.x * 0.5 + 0.5) * width;
      const y = (-(projVec.y * 0.5) + 0.5) * height;

      if (x < -80 || x > width + 80 || y < -40 || y > height + 40) {
        node.tagEl.style.display = 'none';
        return;
      }

      node.tagEl.style.display = 'inline-flex';
      node.tagEl.style.left = `${x.toFixed(1)}px`;
      node.tagEl.style.top = `${y.toFixed(1)}px`;
    });
  }
}
