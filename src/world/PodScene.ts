import * as THREE from 'three';
import { DECOR_CATALOG } from '../config/catalogData';
import { TextureFactory } from '../engine/TextureFactory';
import { gameStore } from '../state/gameStore';
import { FurnitureBuilder } from './FurnitureBuilder';

/**
 * Builds the 3D Pod Interior for both First-Person 'Walk in' mode and Isometric Cutaway 'Look' mode.
 */
export function buildPodInteriorScene(
  root: THREE.Group,
  podNumber: number,
  isIsometricCutaway: boolean,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): void {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;
  const pod = state.pods.find((p) => p.podNumber === podNumber) || state.pods[0];
  const canEdit = gameStore.isPodOwner(pod.podNumber);

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 6, 6);

  if (lightsOn) {
    const warmCabinLight = new THREE.PointLight('#ffe8b8', 2.8, 18);
    warmCabinLight.position.set(0, 3.1, 0);
    root.add(warmCabinLight);
  }

  const wallMat = new THREE.MeshStandardMaterial({
    color: pod.wallColor || '#341d3b',
    roughness: 0.48,
    metalness: 0.15,
  });
  const floorTex = TextureFactory.createCheckeredMarbleTexture(4, 4);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.32,
    metalness: 0.15,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e5c787',
    roughness: 0.25,
    metalness: 0.85,
  });

  // 1. Pod Floor & Subtle Placement Grid
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 5.6), floorMat);
  floor.position.set(0, -0.11, 0);
  root.add(floor);

  const gridHelper = new THREE.GridHelper(4.8, 4, '#d8b266', '#2c3d59');
  gridHelper.position.y = 0.015;
  root.add(gridHelper);

  // 2. Pod Bulkhead Back Wall (-Z)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 0.26), wallMat);
  backWall.position.set(0, 1.6, -2.8);
  root.add(backWall);

  // Left Wall (-X): Solid Enclosed Wall with a Punched Mullioned Ocean Window & Side Pillars
  const leftWindowedWall = FurnitureBuilder.createSolidWallWithWindows({
    totalLength: 5.6,
    wallHeight: 3.2,
    thickness: 0.26,
    windowCenterY: 1.7,
    windowHeight: 1.45,
    windowWidth: 2.5,
    windowOffsets: [0],
    wallMaterial: wallMat,
  });
  leftWindowedWall.position.set(-2.8, 0, 0);
  leftWindowedWall.rotation.y = Math.PI / 2;
  root.add(leftWindowedWall);

  // Interactive Wall Light Switch inside the Pod
  const podSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  podSwitch.position.set(2.1, 1.4, -2.64);
  root.add(podSwitch);

  // Brass Wainscot Trim on Back Wall
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.08, 0.3), brassMat);
  backTrim.position.set(0, 0.9, -2.78);
  root.add(backTrim);

  // Custom Resident Cabin Wall Plaque on Back Wall
  const plaqueTex = TextureFactory.createSignTexture(
    `SAVIOUR · POD ${pod.podNumber}`,
    `${pod.ownerHandle} · ${pod.roleBadge.toUpperCase()}`,
    { width: 512, height: 140, fontSize: 32 }
  );
  const wallPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.64),
    new THREE.MeshBasicMaterial({ map: plaqueTex })
  );
  wallPlaque.position.set(0, 2.35, -2.65);
  root.add(wallPlaque);

  if (!isIsometricCutaway) {
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.2, 5.6), wallMat);
    rightWall.position.set(2.8, 1.6, 0);
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 0.26), wallMat);
    frontWall.position.set(0, 1.6, 2.8);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 3.2;
    root.add(rightWall, frontWall, ceiling);

    const dome = FurnitureBuilder.createPendantDomeLamp(lightsOn);
    dome.position.set(0, 3.2, 0);
    root.add(dome);

    const exitDoorGroup = FurnitureBuilder.createArtDecoPodDoor(
      pod.podNumber,
      'EXIT',
      'STEP OUT TO CORRIDOR',
      'public'
    );
    exitDoorGroup.position.set(0, 0, 2.66);
    exitDoorGroup.rotation.y = Math.PI / 2;
    root.add(exitDoorGroup);

    registerInteractive(
      exitDoorGroup,
      `Step Out of Pod #${pod.podNumber}`,
      `Return to ${pod.deckId.toUpperCase()} Deck Corridor`,
      () => {
        gameStore.setScene(pod.deckId);
      }
    );
  }

  // 3. Render Placed Catalog Furniture Items on the Pod Grid (Only Pod Owner can rotate!)
  pod.items.forEach((placed, idx) => {
    const spec = DECOR_CATALOG.find((c) => c.id === placed.itemId);
    if (!spec) return;

    const itemGroup = buildCatalogItemMesh(spec.shape, spec.primaryColor, spec.secondaryColor);
    const worldX = placed.gridX * 1.35;
    const worldZ = placed.gridZ * 1.35;
    itemGroup.position.set(worldX, 0, worldZ);
    itemGroup.rotation.y = (placed.rotY || 0) * (Math.PI / 2);
    root.add(itemGroup);

    registerInteractive(
      itemGroup,
      spec.name,
      canEdit ? 'Click to rotate item 90°' : 'Decor item (Owner locked)',
      () => {
        if (!canEdit) return;
        gameStore.updatePodDecor(pod.podNumber, (p) => {
          const target = p.items[idx];
          if (target) {
            target.rotY = ((target.rotY || 0) + 1) % 4;
          }
        });
      }
    );
  });
}

function buildCatalogItemMesh(
  shape: string,
  primaryHex: string,
  secondaryHex: string
): THREE.Group {
  if (shape === 'chair') {
    return FurnitureBuilder.createLuxurySofa(primaryHex, 0.95);
  }

  const group = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.5 });
  const secondaryMat = new THREE.MeshStandardMaterial({ color: secondaryHex, roughness: 0.28, metalness: 0.7 });

  if (shape === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.32, 2.02), secondaryMat);
    frame.position.y = 0.16;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.26, 1.88), primaryMat);
    mattress.position.y = 0.42;
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.15, 0.38),
      new THREE.MeshStandardMaterial({ color: '#f6f2ea' })
    );
    pillow.position.set(0, 0.58, -0.65);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.05, 0.16), secondaryMat);
    headboard.position.set(0, 0.52, -0.95);
    group.add(frame, mattress, pillow, headboard);
  } else if (shape === 'desk') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 0.82), primaryMat);
    top.position.y = 0.78;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.74), secondaryMat);
    leg1.position.set(-0.56, 0.38, 0);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.74), secondaryMat);
    leg2.position.set(0.56, 0.38, 0);
    group.add(top, leg1, leg2);
  } else if (shape === 'lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 16), secondaryMat);
    base.position.y = 0.04;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.25, 12), secondaryMat);
    pole.position.y = 0.65;
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.38, 16),
      new THREE.MeshBasicMaterial({ color: '#ffe5a8' })
    );
    shade.position.y = 1.32;
    group.add(base, pole, shade);
  } else if (shape === 'plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.19, 0.42, 14), secondaryMat);
    pot.position.y = 0.21;
    const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), primaryMat);
    leaves.position.y = 0.65;
    group.add(pot, leaves);
  } else if (shape === 'model_ship') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.65, 16), primaryMat);
    stand.position.y = 0.32;
    const ship = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.85), secondaryMat);
    ship.position.y = 0.76;
    group.add(stand, ship);
  } else if (shape === 'globe') {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.68, 14), primaryMat);
    ped.position.y = 0.34;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), secondaryMat);
    orb.position.y = 0.88;
    group.add(ped, orb);
  } else if (shape === 'rug') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.03, 28), primaryMat);
    disc.position.y = 0.02;
    group.add(disc);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), primaryMat);
    box.position.y = 0.325;
    group.add(box);
  }

  return group;
}
