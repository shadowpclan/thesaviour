import * as THREE from 'three';
import { SceneId } from '../config/shipConfig';
import { BASIC_FOLLOWERS, PREMIUM_FOLLOWERS } from '../config/castRoster';
import { TextureFactory } from '../engine/TextureFactory';
import { gameStore } from '../state/gameStore';
import { FurnitureBuilder } from './FurnitureBuilder';

export type DeckSceneAnimator = (elapsed: number, reducedMotion: boolean) => void;

export function buildDeckAndStoryScene(
  sceneId: SceneId,
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  if (sceneId === 'bridge') {
    return buildBridgeControlRoomScene(root, registerInteractive);
  }
  if (sceneId === 'galley') {
    return buildGalleyCafeScene(root, registerInteractive);
  }
  if (sceneId === 'observatory') {
    return buildObservatoryScene(root, registerInteractive);
  }
  if (sceneId === 'service') {
    return buildServiceDeckScene(root, registerInteractive);
  }
  if (sceneId === 'vip') {
    return buildVipCorridorScene(root, registerInteractive);
  }
  if (sceneId === 'premium') {
    return buildPremiumLoungeDeckScene(root, registerInteractive);
  }
  return buildBasicPassengerDeckScene(root, registerInteractive);
}

export function getVipCorridorLength(podCount: number): number {
  const doorCount = Math.min(Math.max(podCount, 8), 30);
  const pairCount = Math.ceil(doorCount / 2);
  return Math.max(26, pairCount * 4.8 + 8);
}

/**
 * 1. VIP DECK CORRIDOR (Completely enclosed on all 4 sides, dynamically expanding up to 30 Pod Doors!)
 */
function buildVipCorridorScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;
  const vipPods = state.pods;
  const doorCount = Math.min(Math.max(vipPods.length, 8), 30);
  const pairCount = Math.ceil(doorCount / 2);
  const corridorLen = getVipCorridorLength(vipPods.length);
  const halfLen = corridorLen / 2;

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 9, corridorLen);

  const wallTex = TextureFactory.createArtDecoWallTexture('#4c3556', '#21172b', '#e5c787');
  wallTex.repeat.set(Math.ceil(corridorLen / 4.2), 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.42, metalness: 0.15 });
  const endWallTex = TextureFactory.createArtDecoWallTexture('#4c3556', '#21172b', '#e5c787');
  endWallTex.repeat.set(2, 1);
  const endWallMat = new THREE.MeshStandardMaterial({ map: endWallTex, roughness: 0.42, metalness: 0.15 });

  const ceilingMat = new THREE.MeshStandardMaterial({ color: '#45354f', roughness: 0.45 });
  const marbleBorderMat = new THREE.MeshStandardMaterial({ color: '#e6e4e0', roughness: 0.25, metalness: 0.1 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5c787', roughness: 0.25, metalness: 0.85 });

  const marbleFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, corridorLen), marbleBorderMat);
  marbleFloor.rotation.x = -Math.PI / 2;
  root.add(marbleFloor);

  const carpetTex = TextureFactory.createRunnerCarpetTexture(Math.ceil(corridorLen / 3.7));
  const runnerCarpet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, corridorLen),
    new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.65 })
  );
  runnerCarpet.rotation.x = -Math.PI / 2;
  runnerCarpet.position.y = 0.015;
  root.add(runnerCarpet);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.6, corridorLen), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.2;
  root.add(ceiling);

  for (let z = -halfLen + 3; z <= halfLen - 3; z += 4.4) {
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.07, 0.09), brassMat);
    crossBar.position.set(0, 4.15, z);
    root.add(crossBar);

    const domeLamp = FurnitureBuilder.createPendantDomeLamp(lightsOn);
    domeLamp.position.set(0, 4.2, z);
    root.add(domeLamp);
  }

  // Left, Right, Forward (-Z), and Aft (+Z) Solid Corridor Bulkhead Walls (Zero gaps!)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.2, corridorLen), wallMat);
  leftWall.position.set(-3.8, 2.1, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.2, corridorLen), wallMat);
  rightWall.position.set(3.8, 2.1, 0);
  const forwardEndWall = new THREE.Mesh(new THREE.BoxGeometry(7.9, 4.2, 0.36), endWallMat);
  forwardEndWall.position.set(0, 2.1, -halfLen + 0.1);
  const aftEndWall = new THREE.Mesh(new THREE.BoxGeometry(7.9, 4.2, 0.36), endWallMat);
  aftEndWall.position.set(0, 2.1, halfLen - 0.1);
  root.add(leftWall, rightWall, forwardEndWall, aftEndWall);

  const lightSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  lightSwitch.position.set(-3.58, 1.45, halfLen - 3.2);
  lightSwitch.rotation.y = Math.PI / 2;
  root.add(lightSwitch);

  const startSlotZ = halfLen - 6.8;
  for (let idx = 0; idx < pairCount; idx++) {
    const z = startSlotZ - idx * 4.8;
    const leftPod = vipPods[idx * 2];
    if (leftPod) {
      const leftDoor = FurnitureBuilder.createArtDecoPodDoor(
        leftPod.podNumber,
        'VIP D-09',
        leftPod.ownerHandle,
        leftPod.privacy
      );
      leftDoor.position.set(-3.62, 0, z);
      leftDoor.rotation.y = Math.PI;
      root.add(leftDoor);

      registerInteractive(
        leftDoor,
        `VIP Pod #${leftPod.podNumber} · ${leftPod.ownerHandle}`,
        'Click or [E] to Inspect or Enter VIP Pod',
        () => {
          gameStore.setDrawer('pod_inspect', leftPod.podNumber);
        }
      );
    }

    const rightPod = vipPods[idx * 2 + 1];
    if (rightPod) {
      const rightDoor = FurnitureBuilder.createArtDecoPodDoor(
        rightPod.podNumber,
        'VIP D-09',
        rightPod.ownerHandle,
        rightPod.privacy
      );
      rightDoor.position.set(3.62, 0, z);
      root.add(rightDoor);

      registerInteractive(
        rightDoor,
        `VIP Pod #${rightPod.podNumber} · ${rightPod.ownerHandle}`,
        'Click or [E] to Inspect or Enter VIP Pod',
        () => {
          gameStore.setDrawer('pod_inspect', rightPod.podNumber);
        }
      );
    }

    if (idx < pairCount - 1) {
      const sconceMat = new THREE.MeshBasicMaterial({ color: lightsOn ? '#fff6e5' : '#4a3d52' });
      for (const side of [-1, 1]) {
        const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.24), sconceMat);
        sconce.position.set(side * 3.58, 1.85, z - 2.4);
        root.add(sconce);
      }
    }
  }

  const sealedDoor = FurnitureBuilder.createSealedCorridorEndDoor(
    'RESTRICTED · SEALED BULKHEAD',
    'AFT VIP PRESSURE LOCK · CREW CLEARANCE ONLY',
    registerInteractive,
    () => {
      gameStore.setScene('service');
    }
  );
  sealedDoor.position.set(0, 0, -halfLen + 0.45);
  root.add(sealedDoor);

  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.4, 0.2), brassMat);
  liftFrame.position.set(0, 1.7, halfLen - 0.32);
  const liftDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 3.2),
    new THREE.MeshBasicMaterial({
      map: TextureFactory.createSignTexture('VIP DECK LIFT', 'RETURN TO CONCOURSE OR OTHER DECKS', {
        width: 512,
        height: 200,
      }),
    })
  );
  liftDoor.position.set(0, 1.65, halfLen - 0.44);
  liftDoor.rotation.y = Math.PI;
  root.add(liftFrame, liftDoor);
  registerInteractive(liftDoor, 'VIP Deck Lift', 'Open Deck Lift Panel', () => gameStore.setDrawer('lift'));

  return () => {};
}

/**
 * 2. PREMIUM DECK LOUNGE & PROMENADE
 * Completely enclosed on all 4 sides: Forward End Bulkhead Wall (-Z), Aft Lift Bulkhead Wall (+Z),
 * and Port/Starboard Windowed Walls with solid pillars between every window!
 */
function buildPremiumLoungeDeckScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 12, 30);

  const wallTex = TextureFactory.createArtDecoWallTexture('#4a3228', '#1f1512', '#e5c787');
  wallTex.repeat.set(4, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.45 });
  const endWallTex = TextureFactory.createArtDecoWallTexture('#4a3228', '#1f1512', '#e5c787');
  endWallTex.repeat.set(3, 1);
  const endWallMat = new THREE.MeshStandardMaterial({ map: endWallTex, roughness: 0.45 });

  const floorTex = TextureFactory.createCheckeredMarbleTexture(8, 18);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.3 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5c787', roughness: 0.25, metalness: 0.85 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 30),
    new THREE.MeshStandardMaterial({ map: TextureFactory.createRunnerCarpetTexture(8), roughness: 0.65 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.y = 0.015;
  root.add(carpet);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 30),
    new THREE.MeshStandardMaterial({ color: '#38293d', roughness: 0.5 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.5;
  root.add(ceiling);

  // Solid Forward (-Z) and Aft (+Z) End Bulkhead Walls (Fixes the missing wall behind "PREMIUM DECK LIFT"!)
  const forwardWall = new THREE.Mesh(new THREE.BoxGeometry(11.8, 4.5, 0.36), endWallMat);
  forwardWall.position.set(0, 2.25, -14.9);
  const aftWall = new THREE.Mesh(new THREE.BoxGeometry(11.8, 4.5, 0.36), endWallMat);
  aftWall.position.set(0, 2.25, 14.9);
  root.add(forwardWall, aftWall);

  // Port (-X) and Starboard (+X) Solid Walls with Punched Mullioned Windows & Solid Pillars between every window!
  for (const side of [-1, 1]) {
    const sideWall = FurnitureBuilder.createSolidWallWithWindows({
      totalLength: 30,
      wallHeight: 4.5,
      windowCenterY: 2.25,
      windowHeight: 2.1,
      windowWidth: 3.4,
      windowOffsets: [-10, -5, 0, 5, 10],
      wallMaterial: wallMat,
    });
    sideWall.position.set(side * 5.7, 0, 0);
    sideWall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(sideWall);
  }

  const centerOrrery = FurnitureBuilder.createOrreryChandelier(lightsOn);
  centerOrrery.position.set(0, 3.8, 0);
  root.add(centerOrrery);

  for (let z = -12; z <= 12; z += 6) {
    if (z !== 0) {
      const dome = FurnitureBuilder.createPendantDomeLamp(lightsOn);
      dome.position.set(0, 4.45, z);
      root.add(dome);
    }
  }

  const lightSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  lightSwitch.position.set(-5.45, 1.45, 12.6);
  lightSwitch.rotation.y = Math.PI / 2;
  root.add(lightSwitch);

  PREMIUM_FOLLOWERS.forEach((rawHandle, idx) => {
    const handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const seatCode = `P-${String(idx + 1).padStart(2, '0')}`;
    const row = Math.floor(idx / 2);
    const side = idx % 2 === 0 ? -1 : 1;
    const zPos = -11.5 + row * 1.95;

    const chair = FurnitureBuilder.createLuxurySofa(
      idx % 2 === 0 ? '#8c2f43' : '#235b66',
      1.15
    );
    chair.position.set(side * 3.5, 0, zPos);
    chair.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(chair);

    const plateTex = TextureFactory.createSignTexture(`${seatCode} · ${handle}`, 'PREMIUM LUXURY LOUNGE', {
      width: 320,
      height: 96,
      fontSize: 22,
    });
    const seatPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.28),
      new THREE.MeshBasicMaterial({ map: plateTex })
    );
    seatPlaque.position.set(side * 4.2, 1.02, zPos);
    seatPlaque.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(seatPlaque);

    if (idx % 2 === 0) {
      const sideTable = FurnitureBuilder.createPedestalTable(0.36, 0.58);
      sideTable.position.set(side * 3.5, 0, zPos + 0.95);
      root.add(sideTable);

      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.22, 14),
        new THREE.MeshBasicMaterial({ color: lightsOn ? '#ffe6a8' : '#554d3d' })
      );
      lampShade.position.set(side * 3.5, 0.78, zPos + 0.95);
      const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.22, 10), brassMat);
      lampStand.position.set(side * 3.5, 0.64, zPos + 0.95);
      root.add(lampStand, lampShade);
    }

    registerInteractive(
      chair,
      `Premium Seat ${seatCode} · ${handle}`,
      'Reserved Luxury Lounge Seat & Brass Side Table',
      () => {
        gameStore.setDrawer('crew');
      }
    );
  });

  const sealedDoor = FurnitureBuilder.createSealedCorridorEndDoor(
    'SEALED BULKHEAD · CREW ONLY',
    'FORWARD PREMIUM WATERTIGHT SECTION',
    registerInteractive,
    () => gameStore.setScene('service')
  );
  sealedDoor.position.set(0, 0, -14.55);
  root.add(sealedDoor);

  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.4, 0.2), brassMat);
  liftFrame.position.set(0, 1.7, 14.68);
  const liftDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 3.2),
    new THREE.MeshBasicMaterial({
      map: TextureFactory.createSignTexture('PREMIUM DECK LIFT', 'TRAVEL TO OTHER DECKS', {
        width: 512,
        height: 200,
      }),
    })
  );
  liftDoor.position.set(0, 1.65, 14.56);
  liftDoor.rotation.y = Math.PI;
  root.add(liftFrame, liftDoor);
  registerInteractive(liftDoor, 'Premium Deck Lift', 'Open Deck Lift Panel', () => gameStore.setDrawer('lift'));

  return (elapsed: number, reducedMotion: boolean) => {
    if (!reducedMotion) {
      centerOrrery.rotation.y = elapsed * 0.14;
    }
  };
}

/**
 * 3. BASIC DECK CORRIDOR & PASSENGER SEATING HALL
 * Completely enclosed on all 4 sides: Forward Sealed Bulkhead Wall (-Z), Aft Lift Bulkhead Wall (+Z),
 * and Port/Starboard Solid Steel Walls with Punched Mullioned Ocean Windows & Solid Pillars between them!
 */
function buildBasicPassengerDeckScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 12, 34);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#24344d', roughness: 0.5, metalness: 0.25 });
  const floorTex = TextureFactory.createCheckeredMarbleTexture(8, 22);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.28, metalness: 0.8 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 34), floorMat);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const aisleStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 34),
    new THREE.MeshStandardMaterial({ color: '#17263b', roughness: 0.45 })
  );
  aisleStrip.rotation.x = -Math.PI / 2;
  aisleStrip.position.y = 0.015;
  root.add(aisleStrip);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 34), wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.2;
  root.add(ceiling);

  // Solid Forward (-Z) and Aft (+Z) End Bulkhead Walls
  const forwardWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.2, 0.36), wallMat);
  forwardWall.position.set(0, 2.1, -16.9);
  const aftWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.2, 0.36), wallMat);
  aftWall.position.set(0, 2.1, 16.9);
  root.add(forwardWall, aftWall);

  // Port (-X) and Starboard (+X) Solid Bulkhead Walls with Punched Mullioned Windows & Pillars
  for (const side of [-1, 1]) {
    const sideWall = FurnitureBuilder.createSolidWallWithWindows({
      totalLength: 34,
      wallHeight: 4.2,
      windowCenterY: 2.05,
      windowHeight: 1.7,
      windowWidth: 2.8,
      windowOffsets: [-12, -7.2, -2.4, 2.4, 7.2, 12],
      wallMaterial: wallMat,
    });
    sideWall.position.set(side * 5.6, 0, 0);
    sideWall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(sideWall);

    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 32, 10), brassMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 5.35, 1.15, 0);
    root.add(rail);
  }

  const ledStripMat = new THREE.MeshBasicMaterial({
    color: lightsOn ? '#e6fbff' : '#3a4a5e',
  });
  for (let z = -14; z <= 14; z += 4) {
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.09, 0.36), ledStripMat);
    ledBar.position.set(0, 4.14, z);
    root.add(ledBar);

    if (lightsOn) {
      const pLight = new THREE.PointLight('#fff6e5', 1.9, 14);
      pLight.position.set(0, 3.8, z);
      root.add(pLight);
    }
  }

  const lightSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  lightSwitch.position.set(-5.35, 1.45, 14.8);
  lightSwitch.rotation.y = Math.PI / 2;
  root.add(lightSwitch);

  const xCols = [-3.9, -2.7, 2.7, 3.9];
  BASIC_FOLLOWERS.forEach((rawHandle, idx) => {
    const seatCode = `B-${String(idx + 1).padStart(2, '0')}`;
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const xPos = xCols[col];
    const zPos = -14.5 + row * 1.55;

    const chair = FurnitureBuilder.createDetailedChair(col < 2 ? '#235b66' : '#283f63');
    chair.position.set(xPos, 0, zPos);
    chair.rotation.y = col < 2 ? Math.PI / 2 : -Math.PI / 2;
    root.add(chair);

    if (col === 0 || col === 3) {
      const pairHandles =
        col === 0
          ? `${seatCode} @${BASIC_FOLLOWERS[idx]} · @${BASIC_FOLLOWERS[idx + 1] || ''}`
          : `${seatCode} @${BASIC_FOLLOWERS[idx - 1] || ''} · @${BASIC_FOLLOWERS[idx]}`;
      const rowTex = TextureFactory.createSignTexture(pairHandles, 'BASIC DECK BERTH SEATS', {
        width: 420,
        height: 92,
        borderHex: '#4be3c2',
        subHex: '#4be3c2',
        fontSize: 19,
      });
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 0.25),
        new THREE.MeshBasicMaterial({ map: rowTex })
      );
      plaque.position.set(col === 0 ? -5.36 : 5.36, 0.95, zPos);
      plaque.rotation.y = col === 0 ? Math.PI / 2 : -Math.PI / 2;
      root.add(plaque);
    }
  });

  const sealedDoor = FurnitureBuilder.createSealedCorridorEndDoor(
    'SEALED BULKHEAD · LOCKED',
    'BASIC DECK FORWARD PRESSURE DOOR · CREW ACCESS',
    registerInteractive,
    () => gameStore.setScene('service')
  );
  sealedDoor.position.set(0, 0, -16.55);
  root.add(sealedDoor);

  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.4, 0.2), brassMat);
  liftFrame.position.set(0, 1.7, 16.68);
  const liftDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 3.2),
    new THREE.MeshBasicMaterial({
      map: TextureFactory.createSignTexture('BASIC DECK LIFT', 'RETURN TO CONCOURSE OR GALLEY', {
        width: 512,
        height: 200,
      }),
    })
  );
  liftDoor.position.set(0, 1.65, 16.56);
  liftDoor.rotation.y = Math.PI;
  root.add(liftFrame, liftDoor);
  registerInteractive(liftDoor, 'Basic Deck Lift', 'Open Deck Lift Panel', () => gameStore.setDrawer('lift'));

  return () => {};
}

/**
 * 4. THE GALLEY CAFÉ (Completely enclosed on all 4 sides with solid pillared ocean windows on the left wall!)
 */
function buildGalleyCafeScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 16, 18);

  const wallTex = TextureFactory.createArtDecoWallTexture('#46324d', '#181426', '#e5c787');
  wallTex.repeat.set(4, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.44 });
  const floorTex = TextureFactory.createCheckeredMarbleTexture(12, 12);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.25, metalness: 0.12 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.25, metalness: 0.85 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 18), floorMat);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 18),
    new THREE.MeshStandardMaterial({ color: '#453c4f', roughness: 0.45 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.8;
  root.add(ceiling);

  const orrery = FurnitureBuilder.createOrreryChandelier(lightsOn);
  orrery.position.set(1.8, 3.9, -1.5);
  root.add(orrery);

  const pendantCoords: [number, number][] = [
    [-4.8, -1.8],
    [-4.8, 2.4],
    [3.8, -2.5],
    [4.5, 1.8],
    [1.2, 2.8],
  ];
  pendantCoords.forEach(([px, pz]) => {
    const dome = FurnitureBuilder.createPendantDomeLamp(lightsOn);
    dome.position.set(px, 4.75, pz);
    root.add(dome);
  });

  // Back (-Z), Right (+X), and Front (+Z) Solid Art Deco Walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.36), wallMat);
  backWall.position.set(0, 2.4, -8.8);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.8, 18), wallMat);
  rightWall.position.set(7.8, 2.4, 0);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.36), wallMat);
  frontWall.position.set(0, 2.4, 8.8);
  root.add(backWall, rightWall, frontWall);

  // Left Wall (-X): Completely Solid Wall with 2 Framed Mullioned Ocean Windows & Solid Pillars
  const leftWindowedWall = FurnitureBuilder.createSolidWallWithWindows({
    totalLength: 18,
    wallHeight: 4.8,
    windowCenterY: 2.35,
    windowHeight: 2.3,
    windowWidth: 4.2,
    windowOffsets: [-3.8, 2.6],
    wallMaterial: wallMat,
  });
  leftWindowedWall.position.set(-7.8, 0, 0);
  leftWindowedWall.rotation.y = Math.PI / 2;
  root.add(leftWindowedWall);

  const wallSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  wallSwitch.position.set(7.55, 1.45, 5.5);
  wallSwitch.rotation.y = -Math.PI / 2;
  root.add(wallSwitch);

  const menuTex = TextureFactory.createGalleyMenuTexture();
  const menuBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.3),
    new THREE.MeshBasicMaterial({ map: menuTex })
  );
  menuBoard.position.set(-1.2, 2.95, -8.58);
  root.add(menuBoard);

  const galleyBannerTex = TextureFactory.createSignTexture('T H E   G A L L E Y', 'CHEF @MAKIERUO · CAFÉ & MESS', {
    width: 512,
    height: 140,
    bgHex: '#351c33',
    fontSize: 38,
  });
  const rightBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.1),
    new THREE.MeshBasicMaterial({ map: galleyBannerTex })
  );
  rightBanner.position.set(7.58, 2.65, -2.5);
  rightBanner.rotation.y = -Math.PI / 2;
  root.add(rightBanner);

  const counterBody = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 1.1, 1.15),
    new THREE.MeshStandardMaterial({ color: '#7a4b2a', roughness: 0.5 })
  );
  counterBody.position.set(-1.2, 0.55, -5.2);
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.08, 1.3),
    new THREE.MeshStandardMaterial({ color: '#c4b998', roughness: 0.3, metalness: 0.4 })
  );
  counterTop.position.set(-1.2, 1.14, -5.2);
  root.add(counterBody, counterTop);

  const espresso = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.55, 0.55),
    new THREE.MeshStandardMaterial({ color: '#1b1626', metalness: 0.6, roughness: 0.3 })
  );
  espresso.position.set(1.5, 1.45, -5.2);
  root.add(espresso);

  for (const sx of [-3.0, -1.2, 0.6]) {
    const stoolPed = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 0.62, 14), brassMat);
    stoolPed.position.set(sx, 0.31, -4.25);
    const stoolSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.09, 18),
      new THREE.MeshStandardMaterial({ color: '#8c2f43', roughness: 0.5 })
    );
    stoolSeat.position.set(sx, 0.65, -4.25);
    root.add(stoolPed, stoolSeat);
  }

  registerInteractive(
    counterBody,
    'The Galley Café Counter · Chef @makieruo',
    'Order Ark Burger / Comet Coffee or Play Tray Balance Game',
    () => {
      gameStore.setModal('games');
    }
  );

  for (const bz of [-0.5, 3.5]) {
    const sofaA = FurnitureBuilder.createLuxurySofa('#8c2f43', 2.2);
    sofaA.position.set(-4.6, 0, bz - 0.95);
    const sofaB = FurnitureBuilder.createLuxurySofa('#8c2f43', 2.2);
    sofaB.position.set(-4.6, 0, bz + 0.95);
    sofaB.rotation.y = Math.PI;

    const boothTable = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.06, 0.85),
      new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.3, metalness: 0.8 })
    );
    boothTable.position.set(-4.6, 0.72, bz);
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.72, 14), brassMat);
    tableLeg.position.set(-4.6, 0.36, bz);

    root.add(sofaA, sofaB, boothTable, tableLeg);
  }

  const cafeTableClusters: [number, number][] = [
    [2.2, -1.2],
    [4.8, -1.8],
    [2.6, 2.4],
    [5.2, 2.0],
  ];
  cafeTableClusters.forEach(([tx, tz]) => {
    const roundTable = FurnitureBuilder.createPedestalTable(0.62, 0.76);
    roundTable.position.set(tx, 0, tz);
    root.add(roundTable);

    const chairAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    chairAngles.forEach((ang) => {
      const cx = tx + Math.sin(ang) * 0.95;
      const cz = tz + Math.cos(ang) * 0.95;
      const tealChair = FurnitureBuilder.createDetailedChair('#235b66');
      tealChair.position.set(cx, 0, cz);
      tealChair.rotation.y = ang + Math.PI;
      root.add(tealChair);
    });
  });

  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.3, 0.2), brassMat);
  liftFrame.position.set(0, 1.65, 8.65);
  const liftDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 3.1),
    new THREE.MeshBasicMaterial({
      map: TextureFactory.createSignTexture('GALLEY DECK LIFT', 'RETURN TO DECKS', { width: 440, height: 180 }),
    })
  );
  liftDoor.position.set(0, 1.6, 8.54);
  liftDoor.rotation.y = Math.PI;
  root.add(liftFrame, liftDoor);
  registerInteractive(liftDoor, 'Galley Lift', 'Open Deck Lift Panel', () => gameStore.setDrawer('lift'));

  return (elapsed: number, reducedMotion: boolean) => {
    if (!reducedMotion) {
      orrery.rotation.y = elapsed * 0.16;
    }
  };
}

/**
 * 5. TOP COMMAND CONTROL ROOM (BRIDGE)
 * Completely enclosed on all 4 sides!
 * - Forward (-Z): Solid Bridge Bulkhead Wall with 3 Wide Panoramic Windshield Windows & Structural Pillars
 * - Port (-X) & Starboard (+X): Solid Bridge Side Walls with Forward Observation Windows & Solid Aft Command Bulkheads
 * - Aft (+Z): Solid Bridge Rear Bulkhead Wall behind the "BRIDGE COMMAND LIFT" door and LED switch (Fixes screenshot #2!)
 */
function buildBridgeControlRoomScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 16, 16);

  const navySteelMat = new THREE.MeshStandardMaterial({ color: '#162844', roughness: 0.42, metalness: 0.45 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#101e33', roughness: 0.35, metalness: 0.3 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5c787', roughness: 0.25, metalness: 0.85 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), navySteelMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.6;
  root.add(ceiling);

  const ledColor = lightsOn ? '#58e6d9' : '#2a4a5e';
  for (const r of [2.4, 4.8]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.055, 10, 48),
      new THREE.MeshBasicMaterial({ color: ledColor })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 4.52, -1.5);
    root.add(ring);
  }

  // 1. Forward (-Z) Bridge Wall with 3 Framed Mullioned Windshield Windows & Solid Steel Pillars
  const frontBridgeWall = FurnitureBuilder.createSolidWallWithWindows({
    totalLength: 16,
    wallHeight: 4.6,
    windowCenterY: 2.45,
    windowHeight: 2.3,
    windowWidth: 4.2,
    windowOffsets: [-4.8, 0, 4.8],
    wallMaterial: navySteelMat,
  });
  frontBridgeWall.position.set(0, 0, -7.85);
  root.add(frontBridgeWall);

  // 2. Port (-X) and Starboard (+X) Bridge Side Walls with Forward Wing Windows & Solid Aft Bulkheads
  for (const side of [-1, 1]) {
    const sideBridgeWall = FurnitureBuilder.createSolidWallWithWindows({
      totalLength: 16,
      wallHeight: 4.6,
      windowCenterY: 2.45,
      windowHeight: 2.3,
      windowWidth: 3.6,
      windowOffsets: side < 0 ? [4.2, 0] : [-4.2, 0],
      wallMaterial: navySteelMat,
    });
    sideBridgeWall.position.set(side * 7.85, 0, 0);
    sideBridgeWall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(sideBridgeWall);
  }

  // 3. Aft (+Z) Solid Bridge Rear Bulkhead Wall with Telemetry Panels, Wall Switch & Lift Door (Fixes missing rear wall!)
  const aftBridgeWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.6, 0.36), navySteelMat);
  aftBridgeWall.position.set(0, 2.3, 7.85);
  root.add(aftBridgeWall);

  // Decorative Rear Bridge Status Displays flanking the Bridge Lift Door
  for (const side of [-1, 1]) {
    const rearDisplayTex = TextureFactory.createSignTexture(
      side < 0 ? 'HULL & BULKHEAD TELEMETRY' : 'AUXILIARY POWER & BEACON',
      side < 0 ? 'ALL 8 WATERTIGHT DOORS SEALED' : 'MAST BEACON ACTIVE · 100% OUTPUT',
      { width: 440, height: 150, borderHex: '#4be3c2', subHex: '#4be3c2', fontSize: 22 }
    );
    const rearDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.1),
      new THREE.MeshBasicMaterial({ map: rearDisplayTex })
    );
    rearDisplay.position.set(side * 4.2, 2.2, 7.64);
    rearDisplay.rotation.y = Math.PI;
    root.add(rearDisplay);
  }

  const bridgeSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  bridgeSwitch.position.set(2.1, 1.45, 7.64);
  bridgeSwitch.rotation.y = Math.PI;
  root.add(bridgeSwitch);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.18, 32), navySteelMat);
  dais.position.set(0, 0.09, -4.8);
  const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.04, 10, 40), brassMat);
  daisTrim.rotation.x = Math.PI / 2;
  daisTrim.position.set(0, 0.18, -4.8);
  root.add(dais, daisTrim);

  const helmPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.22, 18), brassMat);
  helmPedestal.position.set(0, 0.7, -6.45);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 12, 28), brassMat);
  wheelRim.position.set(0, 1.35, -6.18);
  const spokeH = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.04), brassMat);
  spokeH.position.set(0, 1.35, -6.18);
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.06, 0.04), brassMat);
  spokeV.position.set(0, 1.35, -6.18);
  root.add(helmPedestal, wheelRim, spokeH, spokeV);

  const radarBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.88, 28), navySteelMat);
  radarBase.position.set(0, 0.44, -2.2);
  const radarRim = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 12, 32), brassMat);
  radarRim.rotation.x = Math.PI / 2;
  radarRim.position.set(0, 0.89, -2.2);
  const radarDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.32, 32),
    new THREE.MeshBasicMaterial({ map: TextureFactory.createCompassFloorTexture() })
  );
  radarDisc.rotation.x = -Math.PI / 2;
  radarDisc.position.set(0, 0.9, -2.2);

  const holoShip = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 1.1, 4),
    new THREE.MeshBasicMaterial({ color: '#4be3c2', wireframe: true })
  );
  holoShip.rotation.x = Math.PI / 2;
  holoShip.position.set(0, 1.25, -2.2);
  root.add(radarBase, radarRim, radarDisc, holoShip);

  registerInteractive(
    radarBase,
    'Holographic Fleet & Sea Radar Table',
    'Inspect 112+ Passenger Manifest & Navigation Status',
    () => gameStore.setDrawer('crew')
  );

  const consoles = [
    {
      x: -2.8,
      z: -5.9,
      rotY: 0.25,
      title: 'PORT NAVIGATION · @F3LIX',
      sub: state.shipConfig.currentCoordinates,
      accent: '#4be3c2',
    },
    {
      x: -1.3,
      z: -6.7,
      rotY: 0.08,
      title: 'HELM TELEMETRY · @JETTFUNN',
      sub: `HEADING 285° NW · ENGINES STANDBY`,
      accent: '#f4d998',
    },
    {
      x: 1.3,
      z: -6.7,
      rotY: -0.08,
      title: 'PASSENGER MANIFEST · 112+ ABOARD',
      sub: `VIP: 5 PODS · PREMIUM: 26 · BASIC: 76`,
      accent: '#4be3c2',
    },
    {
      x: 2.8,
      z: -5.9,
      rotY: -0.25,
      title: 'CO-CAPTAIN CONTROL · @COLLIN.ETHERIDGE',
      sub: `DAY ${state.shipConfig.dayNumber} · ${state.shipConfig.daysUntilSail} DAYS UNTIL SAIL`,
      accent: '#f4d998',
    },
  ];

  const blinkingButtons: THREE.Mesh[] = [];

  consoles.forEach((c) => {
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(c.x, 0.18, c.z);
    consoleGroup.rotation.y = c.rotY;

    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.98, 0.85), navySteelMat);
    desk.position.y = 0.49;
    consoleGroup.add(desk);

    const screenTex = TextureFactory.createSignTexture(c.title, c.sub, {
      width: 440,
      height: 150,
      borderHex: c.accent,
      subHex: c.accent,
      fontSize: 22,
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 0.54),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    screen.position.set(0, 1.24, -0.15);
    screen.rotation.x = -0.28;
    consoleGroup.add(screen);

    const btnColors = ['#4be3c2', '#f3d893', '#ff6b6b', '#58e6d9'];
    for (let b = 0; b < 6; b++) {
      const btnMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.05, 0.14),
        new THREE.MeshBasicMaterial({ color: btnColors[b % btnColors.length] })
      );
      btnMesh.position.set(-0.48 + b * 0.19, 1.0, 0.15);
      consoleGroup.add(btnMesh);
      blinkingButtons.push(btnMesh);
    }

    root.add(consoleGroup);
    registerInteractive(desk, c.title, c.sub, () => gameStore.setDrawer('crew'));
  });

  const securityLine = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 0.16),
    new THREE.MeshBasicMaterial({ color: '#f3d893' })
  );
  securityLine.rotation.x = -Math.PI / 2;
  securityLine.position.set(0, 0.02, 0.2);
  root.add(securityLine);

  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.3, 0.2), brassMat);
  liftFrame.position.set(0, 1.65, 7.68);
  const liftDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 3.1),
    new THREE.MeshBasicMaterial({
      map: TextureFactory.createSignTexture('BRIDGE COMMAND LIFT', 'RETURN TO PASSENGER DECKS', {
        width: 460,
        height: 180,
      }),
    })
  );
  liftDoor.position.set(0, 1.6, 7.56);
  liftDoor.rotation.y = Math.PI;
  root.add(liftFrame, liftDoor);
  registerInteractive(liftDoor, 'Bridge Lift', 'Select Deck Destination', () => gameStore.setDrawer('lift'));

  return (elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) return;
    wheelRim.rotation.z = Math.sin(elapsed * 1.4) * 0.35;
    spokeH.rotation.z = wheelRim.rotation.z;
    spokeV.rotation.z = wheelRim.rotation.z;
    radarDisc.rotation.z = elapsed * 0.35;
    holoShip.rotation.z = elapsed * 0.8;

    blinkingButtons.forEach((btn, idx) => {
      const s = 0.85 + Math.sin(elapsed * 4.5 + idx * 1.3) * 0.25;
      btn.scale.y = s;
    });
  };
}

/**
 * 6. OBSERVATORY & VIEWING DECK (Completely enclosed 4-wall room with panoramic windowed walls & solid ceiling!)
 */
function buildObservatoryScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 14, 14);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#17263d', roughness: 0.45, metalness: 0.35 });
  const floorTex = TextureFactory.createCheckeredMarbleTexture(10, 10);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.3 })
  );
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.6;
  root.add(ceiling);

  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5c787', roughness: 0.25, metalness: 0.85 });

  // Forward (-Z), Port (-X), and Starboard (+X) Solid Walls with Framed Mullioned Observation Windows
  const frontObsWall = FurnitureBuilder.createSolidWallWithWindows({
    totalLength: 14,
    wallHeight: 4.6,
    windowCenterY: 2.35,
    windowHeight: 2.4,
    windowWidth: 3.6,
    windowOffsets: [-4.2, 0, 4.2],
    wallMaterial: wallMat,
  });
  frontObsWall.position.set(0, 0, -6.85);
  root.add(frontObsWall);

  for (const side of [-1, 1]) {
    const sideObsWall = FurnitureBuilder.createSolidWallWithWindows({
      totalLength: 14,
      wallHeight: 4.6,
      windowCenterY: 2.35,
      windowHeight: 2.4,
      windowWidth: 3.6,
      windowOffsets: [-3.2, 2.2],
      wallMaterial: wallMat,
    });
    sideObsWall.position.set(side * 6.85, 0, 0);
    sideObsWall.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(sideObsWall);
  }

  // Solid Aft (+Z) Wall behind the Observatory Lift Door
  const aftObsWall = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 0.36), wallMat);
  aftObsWall.position.set(0, 2.3, 6.85);
  root.add(aftObsWall);

  const orrery = FurnitureBuilder.createOrreryChandelier(lightsOn);
  orrery.position.set(0, 3.9, 0);
  root.add(orrery);

  const starTable = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 0.9, 24), brassMat);
  starTable.position.set(0, 0.45, 0);
  const starMapTop = new THREE.Mesh(
    new THREE.CircleGeometry(1.42, 32),
    new THREE.MeshBasicMaterial({ map: TextureFactory.createCompassFloorTexture() })
  );
  starMapTop.rotation.x = -Math.PI / 2;
  starMapTop.position.set(0, 0.91, 0);
  root.add(starTable, starMapTop);

  registerInteractive(starTable, 'Celestial Navigation Star Map', 'Launch Navigation Star Match Mini-Game', () => {
    gameStore.setModal('games');
  });

  const tripod = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 8), brassMat);
  tripod.position.set(0, 0.68, -4.4);
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.4, 16), brassMat);
  scopeTube.rotation.x = Math.PI / 3;
  scopeTube.position.set(0, 1.45, -4.5);
  root.add(tripod, scopeTube);

  registerInteractive(
    scopeTube,
    'Brass Horizon Telescope',
    'Inspect Exterior Night Ocean & Ship Orbit',
    () => {
      gameStore.setScene('exterior');
    }
  );

  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.1, 0.2), brassMat);
  liftFrame.position.set(0, 1.55, 6.68);
  const liftDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.9),
    new THREE.MeshBasicMaterial({
      map: TextureFactory.createSignTexture('OBSERVATORY LIFT', 'RETURN TO DECKS', { width: 420, height: 180 }),
    })
  );
  liftDoor.position.set(0, 1.5, 6.56);
  liftDoor.rotation.y = Math.PI;
  root.add(liftFrame, liftDoor);
  registerInteractive(liftDoor, 'Observatory Lift', 'Open Deck Lift Panel', () => gameStore.setDrawer('lift'));

  return (elapsed: number, reducedMotion: boolean) => {
    if (!reducedMotion) {
      starMapTop.rotation.z = elapsed * 0.15;
      orrery.rotation.y = elapsed * 0.18;
    }
  };
}

/**
 * 7. LOWER SERVICE DECK CORRIDOR (Completely enclosed on all 4 sides + ceiling!)
 */
function buildServiceDeckScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): DeckSceneAnimator {
  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 10, 18);

  const steelMat = new THREE.MeshStandardMaterial({ color: '#243040', roughness: 0.55, metalness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.25, metalness: 0.85 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 18), steelMat);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(10, 18), steelMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.0;
  root.add(ceiling);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.0, 18), steelMat);
  leftWall.position.set(-4.8, 2.0, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.0, 18), steelMat);
  rightWall.position.set(4.8, 2.0, 0);
  const forwardWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.0, 0.4), steelMat);
  forwardWall.position.set(0, 2.0, -8.9);
  const aftWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.0, 0.4), steelMat);
  aftWall.position.set(0, 2.0, 8.9);
  root.add(leftWall, rightWall, forwardWall, aftWall);

  const wallSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  wallSwitch.position.set(-4.55, 1.45, 5.5);
  wallSwitch.rotation.y = Math.PI / 2;
  root.add(wallSwitch);

  const redLights: THREE.PointLight[] = [];
  for (const z of [-5, 0, 5]) {
    const rLight = new THREE.PointLight('#ff5e5e', 2.0, 14);
    rLight.position.set(0, 3.6, z);
    root.add(rLight);
    redLights.push(rLight);
  }

  const sealedDoor = FurnitureBuilder.createSealedCorridorEndDoor(
    'BULKHEAD 04 · WATERTIGHT SEALED',
    'CREW ACCESS · CLICK TO TUNE AUXILIARY RELAY',
    registerInteractive,
    () => gameStore.setModal('games')
  );
  sealedDoor.position.set(0, 0, -8.55);
  root.add(sealedDoor);

  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.1, 0.2), brassMat);
  liftFrame.position.set(0, 1.55, 8.68);
  const liftDoor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.9),
    new THREE.MeshBasicMaterial({
      map: TextureFactory.createSignTexture('SERVICE STAIR & LIFT', 'RETURN TO UPPER DECKS', { width: 420, height: 180 }),
    })
  );
  liftDoor.position.set(0, 1.5, 8.56);
  liftDoor.rotation.y = Math.PI;
  root.add(liftFrame, liftDoor);
  registerInteractive(liftDoor, 'Service Lift', 'Open Deck Lift Panel', () => gameStore.setDrawer('lift'));

  return (elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) return;
    const slowPulse = 1.3 + Math.sin(elapsed * 1.6) * 0.45;
    redLights.forEach((l) => {
      l.intensity = slowPulse;
    });
  };
}
