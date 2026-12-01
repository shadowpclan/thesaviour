import * as THREE from 'three';
import { TextureFactory } from '../engine/TextureFactory';
import { gameStore } from '../state/gameStore';
import { SHIP_DECKS } from '../config/shipConfig';
import { FurnitureBuilder } from './FurnitureBuilder';

export type ConcourseAnimator = (elapsed: number, reducedMotion: boolean) => void;

export function buildConcourseScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): ConcourseAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;

  FurnitureBuilder.addInteriorEnvironmentAndSeaBackdrop(root, 20, 18);

  const wallTex = TextureFactory.createArtDecoWallTexture('#3f2d4d', '#181326', '#d8b266');
  const artDecoWallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.45,
    metalness: 0.15,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: '#2b2238', roughness: 0.5 });
  const checkeredFloorTex = TextureFactory.createCheckeredMarbleTexture(12, 12);
  const floorMat = new THREE.MeshStandardMaterial({
    map: checkeredFloorTex,
    roughness: 0.28,
    metalness: 0.15,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5c787', roughness: 0.25, metalness: 0.85 });

  // 1. Checkered Marble Floor & Circular Brass Floor Compass
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 18), floorMat);
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);

  const compassTex = TextureFactory.createCompassFloorTexture();
  const compassDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 48),
    new THREE.MeshStandardMaterial({ map: compassTex, roughness: 0.25, metalness: 0.5 })
  );
  compassDisc.rotation.x = -Math.PI / 2;
  compassDisc.position.set(0, 0.02, 0.4);
  root.add(compassDisc);

  // Ceiling + Golden Planetary Orrery Chandelier + Glowing LED Rings
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(20, 18), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 6.5;
  root.add(ceiling);

  const orrery = FurnitureBuilder.createOrreryChandelier(lightsOn);
  orrery.position.set(0, 5.4, 0.4);
  root.add(orrery);

  const ledMat = new THREE.MeshBasicMaterial({
    color: lightsOn ? '#fff2d6' : '#4a435a',
  });
  for (const r of [2.6, 4.8]) {
    const lightRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 10, 48), ledMat);
    lightRing.rotation.x = Math.PI / 2;
    lightRing.position.set(0, 6.42, 0.4);
    root.add(lightRing);
  }

  // Outer Solid Art Deco Bulkhead Walls (All 4 sides completely enclosed!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 6.5, 0.36), artDecoWallMat);
  backWall.position.set(0, 3.25, -8.8);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(20, 6.5, 0.36), artDecoWallMat);
  frontWall.position.set(0, 3.25, 8.8);
  const starboardWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 6.5, 18), artDecoWallMat);
  starboardWall.position.set(9.8, 3.25, 0);
  root.add(backWall, frontWall, starboardWall);

  // Port Wall (-X): Completely Enclosed Wall with 3 Punched Mullioned Sea Windows & Solid Pillars between them!
  const portWindowedWall = FurnitureBuilder.createSolidWallWithWindows({
    totalLength: 18,
    wallHeight: 6.5,
    windowCenterY: 2.9,
    windowHeight: 3.4,
    windowWidth: 3.8,
    windowOffsets: [-5.2, 0, 5.2],
    wallMaterial: artDecoWallMat,
    onWindowInteract: (seaWin) => {
      registerInteractive(seaWin, 'Panoramic Ocean Window', 'Look outside at the night ocean & starry sky', () => {
        gameStore.setScene('exterior');
      });
    },
  });
  portWindowedWall.position.set(-9.8, 0, 0);
  portWindowedWall.rotation.y = Math.PI / 2;
  root.add(portWindowedWall);

  // Physical Interactive Wall Light Switch next to Reception
  const wallSwitch = FurnitureBuilder.createWallLightSwitch(registerInteractive);
  wallSwitch.position.set(3.8, 1.45, -8.58);
  root.add(wallSwitch);

  // 2. Brass Scale Model of SAVIOUR at the Center of the Floor
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.35, 1.05, 28),
    new THREE.MeshStandardMaterial({ color: '#1b1429', roughness: 0.35, metalness: 0.4 })
  );
  pedestal.position.set(0, 0.525, 0.4);
  root.add(pedestal);

  const pedestalRim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.055, 12, 32), brassMat);
  pedestalRim.rotation.x = Math.PI / 2;
  pedestalRim.position.set(0, 1.06, 0.4);
  root.add(pedestalRim);

  const turntableModel = new THREE.Group();
  turntableModel.position.set(0, 1.32, 0.4);
  const miniHull = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 1.8), brassMat);
  const miniSuper = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 1.2), brassMat);
  miniSuper.position.y = 0.25;
  const miniBridge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.15, 0.38), brassMat);
  miniBridge.position.set(0, 0.44, 0.36);
  turntableModel.add(miniHull, miniSuper, miniBridge);
  root.add(turntableModel);

  registerInteractive(
    pedestal,
    'Brass Scale Model of SAVIOUR',
    'Inspect Ship Exterior Orbit',
    () => {
      gameStore.setScene('exterior');
    }
  );

  // 3. Central Reception Desk & "SAVIOUR · BOARDING & RESIDENT SERVICES" Sign
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 0, -5.2);
  const deskFront = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.12, 1.1),
    new THREE.MeshStandardMaterial({ color: '#4f3222', roughness: 0.45 })
  );
  deskFront.position.y = 0.56;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 1.25), brassMat);
  deskTop.position.y = 1.14;
  deskGroup.add(deskFront, deskTop);
  root.add(deskGroup);

  const receptionSignTex = TextureFactory.createSignTexture(
    'SAVIOUR · BOARDING & RESIDENT SERVICES',
    'CLAIM PERSONAL POD · DIRECTORY & CREW ASSISTANCE',
    { width: 768, height: 150, fontSize: 30 }
  );
  const receptionSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 1.2),
    new THREE.MeshBasicMaterial({ map: receptionSignTex })
  );
  receptionSign.position.set(0, 4.15, -8.55);
  root.add(receptionSign);

  registerInteractive(
    deskFront,
    'Boarding & Resident Services Desk',
    'Claim or Edit Your Personal Pod',
    () => {
      gameStore.setDrawer('boarding');
    }
  );

  // 4. Large Clickable Color-Coded Deck Directory Behind Reception
  const dirGroup = new THREE.Group();
  dirGroup.position.set(0, 2.25, -8.55);
  root.add(dirGroup);

  const displayDecks = SHIP_DECKS.filter((d) => d.id !== 'concourse' && d.id !== 'exterior');
  displayDecks.forEach((deck, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = -3.3 + col * 2.2;
    const y = 0.42 - row * 0.82;

    const tileTex = TextureFactory.createSignTexture(`${deck.code} · ${deck.name}`, deck.accessTier, {
      width: 360,
      height: 120,
      borderHex: deck.colorHex,
      subHex: deck.colorHex,
      fontSize: 25,
    });
    const tileMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.05, 0.68),
      new THREE.MeshBasicMaterial({ map: tileTex })
    );
    tileMesh.position.set(x, y, 0);
    dirGroup.add(tileMesh);

    registerInteractive(tileMesh, `Directory: ${deck.name}`, `Travel to ${deck.code}`, () => {
      gameStore.setScene(deck.id);
    });
  });

  // 5. Starboard Side (+X): Central Deck Lift Shaft Doors & Pod Directories
  const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 3.0), brassMat);
  liftFrame.position.set(9.5, 1.8, -0.5);
  root.add(liftFrame);

  const liftDoorTex = TextureFactory.createSignTexture('CENTRAL DECK LIFT', 'BASIC · PREMIUM · VIP · BRIDGE · GALLEY', {
    width: 512,
    height: 220,
    fontSize: 34,
  });
  const liftDoors = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 3.2),
    new THREE.MeshBasicMaterial({ map: liftDoorTex })
  );
  liftDoors.position.set(9.3, 1.75, -0.5);
  liftDoors.rotation.y = -Math.PI / 2;
  root.add(liftDoors);

  registerInteractive(liftDoors, 'Central Deck Lift', 'Fast Travel Between All Ship Decks', () => {
    gameStore.setDrawer('lift');
  });

  for (const zOff of [-4.2, 3.2]) {
    const podDirTex = TextureFactory.createSignTexture('PASSENGER MANIFEST', '112+ ABOARD · SEARCH SEATS & PODS', {
      width: 384,
      height: 180,
      borderHex: '#4be3c2',
      subHex: '#4be3c2',
      fontSize: 28,
    });
    const podDirKiosk = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 2.1, 1.5),
      new THREE.MeshStandardMaterial({ color: '#1b152a' })
    );
    podDirKiosk.position.set(9.45, 1.4, zOff);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.8),
      new THREE.MeshBasicMaterial({ map: podDirTex })
    );
    screen.position.set(9.28, 1.6, zOff);
    screen.rotation.y = -Math.PI / 2;
    root.add(podDirKiosk, screen);

    registerInteractive(podDirKiosk, '112+ Follower Seat & Pod Directory', 'Search by @username or Deck', () => {
      gameStore.setDrawer('crew');
    });
  }

  // 6. Real Detailed 3D Velvet Sofa Clusters & Pedestal Tables
  const clusterCoords: [number, number, string, number][] = [
    [-6.0, -3.5, '#8c2f43', Math.PI / 2],
    [-6.0, 4.0, '#235b66', Math.PI / 2],
    [5.8, -4.4, '#8c2f43', -Math.PI / 2],
    [5.8, 4.4, '#235b66', -Math.PI / 2],
  ];
  clusterCoords.forEach(([cx, cz, hex, rotY]) => {
    const sofa = FurnitureBuilder.createLuxurySofa(hex, 2.2);
    sofa.position.set(cx, 0, cz);
    sofa.rotation.y = rotY;

    const table = FurnitureBuilder.createPedestalTable(0.52, 0.62);
    table.position.set(cx + (cx < 0 ? 1.25 : -1.25), 0, cz);
    root.add(sofa, table);
  });

  // Aft (+Z) Concourse Grand Arch Sign on Front Wall so turning around 180° looks architectural
  const aftSignTex = TextureFactory.createSignTexture(
    'GRAND COMPASS ATRIUM · SAVIOUR',
    'USE STARBOARD DECK LIFT TO VISIT PODS, GALLEY & BRIDGE',
    { width: 640, height: 140, fontSize: 28 }
  );
  const aftSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.1),
    new THREE.MeshBasicMaterial({ map: aftSignTex })
  );
  aftSign.position.set(0, 3.6, 8.58);
  aftSign.rotation.y = Math.PI;
  root.add(aftSign);

  for (const [lx, lz] of [
    [-5.5, -3.5],
    [-5.5, 4.0],
    [5.5, -4.0],
    [5.5, 4.0],
  ]) {
    const dome = FurnitureBuilder.createPendantDomeLamp(lightsOn);
    dome.position.set(lx, 6.45, lz);
    root.add(dome);
  }

  return (elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) return;
    turntableModel.rotation.y = elapsed * 0.4;
    orrery.rotation.y = elapsed * 0.12;
  };
}
