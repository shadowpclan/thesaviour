import * as THREE from 'three';
import { TextureFactory } from '../engine/TextureFactory';
import { gameStore } from '../state/gameStore';
import { FurnitureBuilder } from './FurnitureBuilder';

export type ExteriorAnimator = (elapsed: number, reducedMotion: boolean) => void;

export function buildExteriorScene(
  root: THREE.Group,
  registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
): ExteriorAnimator {
  const state = gameStore.getState();
  const lightsOn = state.deckLightsOn;

  // Crisp Moonlight & Warm Ship Illumination on the Night Ocean
  const ambient = new THREE.AmbientLight('#b8cff5', 1.35);
  root.add(ambient);

  const moonLight = new THREE.DirectionalLight('#9dc2ff', 1.85);
  moonLight.position.set(-28, 42, 26);
  root.add(moonLight);

  const warmShipGlow = new THREE.PointLight('#f3d893', lightsOn ? 3.5 : 0.8, 70);
  warmShipGlow.position.set(0, 7.5, 0);
  root.add(warmShipGlow);

  // Realistic Starry Night Sky Dome arching all the way down below the ocean horizon
  const skyTex = FurnitureBuilder.createNightSkyTexture();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(210, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  skyDome.position.y = -4;
  root.add(skyDome);

  // Full Infinite Night Ocean Plane beneath the sky dome
  const oceanGeo = new THREE.PlaneGeometry(420, 420, 56, 56);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: '#071f36',
    roughness: 0.2,
    metalness: 0.65,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = -1.2;
  root.add(oceanMesh);

  // Ship Vessel Container Group
  const shipGroup = new THREE.Group();
  root.add(shipGroup);

  const hullNavyMat = new THREE.MeshStandardMaterial({
    color: '#11233f',
    roughness: 0.45,
    metalness: 0.45,
  });
  const lowerHullMat = new THREE.MeshStandardMaterial({
    color: '#1b3554',
    roughness: 0.52,
    metalness: 0.35,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e5c787',
    roughness: 0.25,
    metalness: 0.82,
  });
  const deckStructureMat = new THREE.MeshStandardMaterial({
    color: '#183052',
    roughness: 0.45,
    metalness: 0.32,
  });

  // 1. Reinforced Lower Ark Hull + Distinctive Bow
  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.4, 26), hullNavyMat);
  mainHull.position.set(0, 0.7, 0);
  shipGroup.add(mainHull);

  const bowGeo = new THREE.ConeGeometry(6.1, 8.5, 4);
  bowGeo.rotateY(Math.PI / 4);
  bowGeo.rotateX(Math.PI / 2);
  const bowMesh = new THREE.Mesh(bowGeo, hullNavyMat);
  bowMesh.scale.set(1.0, 0.56, 1.0);
  bowMesh.position.set(0, 0.9, 17.1);
  shipGroup.add(bowMesh);

  const sternMesh = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.0, 4.2), lowerHullMat);
  sternMesh.position.set(0, 0.6, -14.8);
  shipGroup.add(sternMesh);

  const hullTrim = new THREE.Mesh(
    new THREE.BoxGeometry(8.85, 0.22, 27.6),
    lightsOn ? new THREE.MeshBasicMaterial({ color: '#f3d893' }) : brassMat
  );
  hullTrim.position.set(0, 2.35, 0.4);
  shipGroup.add(hullTrim);

  // 2. Stabilizer Fins along the Lower Hull
  for (const side of [-1, 1]) {
    for (const zOff of [-6, 4]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 3.2), lowerHullMat);
      fin.position.set(side * 5.2, -0.2, zOff);
      fin.rotation.z = side * -0.15;
      shipGroup.add(fin);
    }
  }

  // 3. Rescue Craft Pods Secured along Port & Starboard Hull
  const craftGeo = new THREE.CapsuleGeometry(0.32, 1.1, 6, 10);
  craftGeo.rotateX(Math.PI / 2);
  const craftMat = new THREE.MeshStandardMaterial({ color: '#f0b254', roughness: 0.35, metalness: 0.3 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const craft = new THREE.Mesh(craftGeo, craftMat);
      craft.position.set(side * 4.45, 1.85, -8 + i * 4.8);
      shipGroup.add(craft);
    }
  }

  // 4. Stacked Central Superstructure with Glowing LED Passenger Deck Bands
  const deckSpecs = [
    { y: 3.1, w: 7.4, l: 22.0, isService: false },
    { y: 4.1, w: 7.0, l: 20.4, isService: false },
    { y: 5.0, w: 6.7, l: 19.0, isService: true },
    { y: 5.9, w: 6.3, l: 17.2, isService: false },
    { y: 6.9, w: 5.8, l: 15.0, isService: false },
  ];

  const windowGeo = new THREE.BoxGeometry(0.14, 0.42, 0.72);
  const warmWinMat = new THREE.MeshBasicMaterial({
    color: lightsOn ? '#ffe299' : '#3a4f6e',
  });
  const cyanLedMat = new THREE.MeshBasicMaterial({
    color: lightsOn ? '#4be3c2' : '#2a4b56',
  });

  const totalWinCount = 120;
  const instancedWindows = new THREE.InstancedMesh(windowGeo, warmWinMat, totalWinCount);
  const dummy = new THREE.Object3D();
  let winIdx = 0;

  deckSpecs.forEach((tier, tIdx) => {
    const tierMesh = new THREE.Mesh(
      new THREE.BoxGeometry(tier.w, 0.88, tier.l),
      tier.isService ? lowerHullMat : deckStructureMat
    );
    tierMesh.position.set(0, tier.y, -0.5);
    shipGroup.add(tierMesh);

    if (!tier.isService) {
      const ledStrip = new THREE.Mesh(
        new THREE.BoxGeometry(tier.w + 0.16, 0.09, tier.l + 0.16),
        tIdx % 2 === 0 ? warmWinMat : cyanLedMat
      );
      ledStrip.position.set(0, tier.y + 0.44, -0.5);
      shipGroup.add(ledStrip);

      const slots = Math.floor(tier.l / 1.45);
      for (let s = 0; s < slots; s++) {
        const z = -tier.l / 2 + 1.1 + s * 1.4;
        for (const side of [-1, 1]) {
          if (winIdx < totalWinCount) {
            dummy.position.set(side * (tier.w / 2 + 0.02), tier.y, z - 0.5);
            dummy.updateMatrix();
            instancedWindows.setMatrixAt(winIdx++, dummy.matrix);
          }
        }
      }
    }
    if (tIdx === 1) {
      registerInteractive(tierMesh, 'Main Concourse & Passenger Decks', 'Click to board Saviour', () => {
        gameStore.setScene('concourse');
      });
    }
  });
  instancedWindows.instanceMatrix.needsUpdate = true;
  shipGroup.add(instancedWindows);

  // 5. Wide Forward Command Bridge at Top of Superstructure with Helm Glow
  const bridgeBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.2, 4.8), hullNavyMat);
  bridgeBase.position.set(0, 8.0, 4.6);
  shipGroup.add(bridgeBase);

  const bridgeWindshield = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 0.66, 4.9),
    new THREE.MeshBasicMaterial({
      color: lightsOn ? '#58e6d9' : '#1e4d5e',
      transparent: true,
      opacity: 0.82,
    })
  );
  bridgeWindshield.position.set(0, 8.1, 4.72);
  shipGroup.add(bridgeWindshield);

  const helmGlowLight = new THREE.PointLight('#4be3c2', lightsOn ? 2.6 : 0.5, 16);
  helmGlowLight.position.set(0, 8.2, 6.2);
  shipGroup.add(helmGlowLight);

  registerInteractive(
    bridgeBase,
    'Top Command Control Room (Bridge)',
    'Captain @jettfunn, Co-Captain @collin.etheridge & @f3lix',
    () => {
      gameStore.setScene('bridge');
    }
  );

  // 6. Legible SAVIOUR Nameplates on Bow and Bridge
  const bowSignTex = TextureFactory.createSignTexture('SAVIOUR', 'ARK VESSEL · 250,000 CAPACITY', {
    width: 512,
    height: 140,
    fontSize: 46,
  });
  const signMat = new THREE.MeshBasicMaterial({ map: bowSignTex });

  const portBowPlate = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.15), signMat);
  portBowPlate.position.set(4.36, 1.35, 9.8);
  portBowPlate.rotation.y = Math.PI / 2;
  shipGroup.add(portBowPlate);

  const starboardBowPlate = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.15), signMat);
  starboardBowPlate.position.set(-4.36, 1.35, 9.8);
  starboardBowPlate.rotation.y = -Math.PI / 2;
  shipGroup.add(starboardBowPlate);

  const bridgeNameTex = TextureFactory.createSignTexture('SAVIOUR', undefined, {
    width: 512,
    height: 128,
    fontSize: 58,
  });
  const bridgeFrontPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.85),
    new THREE.MeshBasicMaterial({ map: bridgeNameTex })
  );
  bridgeFrontPlate.position.set(0, 8.9, 7.05);
  shipGroup.add(bridgeFrontPlate);

  // 7. Top Deck Signal Mast & Bright Navigation Beacon
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 4.4, 10), brassMat);
  mastPole.position.set(0, 10.4, 2.2);
  shipGroup.add(mastPole);

  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.12), brassMat);
  crossBar.position.set(0, 11.4, 2.2);
  shipGroup.add(crossBar);

  const beaconSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 14, 14),
    new THREE.MeshBasicMaterial({ color: '#fff3d6' })
  );
  beaconSphere.position.set(0, 12.7, 2.2);
  shipGroup.add(beaconSphere);

  const beaconLight = new THREE.PointLight('#ffdfa0', 3.4, 42);
  beaconLight.position.set(0, 12.8, 2.2);
  shipGroup.add(beaconLight);

  // 8. Wake Foam Lines
  const wakeMat = new THREE.MeshBasicMaterial({
    color: '#5ec2d6',
    transparent: true,
    opacity: 0.32,
  });
  const wakeLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 34), wakeMat);
  wakeLeft.rotation.x = -Math.PI / 2;
  wakeLeft.rotation.z = -0.18;
  wakeLeft.position.set(-6.5, -1.05, -8);
  const wakeRight = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 34), wakeMat);
  wakeRight.rotation.x = -Math.PI / 2;
  wakeRight.rotation.z = 0.18;
  wakeRight.position.set(6.5, -1.05, -8);
  root.add(wakeLeft, wakeRight);

  const posAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
  const baseHeights = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    baseHeights[i] = posAttr.getY(i);
  }

  return (elapsed: number, reducedMotion: boolean) => {
    const pulse = 0.75 + Math.sin(elapsed * 2.8) * 0.25;
    beaconLight.intensity = 2.8 * pulse;

    if (reducedMotion) return;

    shipGroup.rotation.z = Math.sin(elapsed * 0.75) * 0.014;
    shipGroup.rotation.x = Math.cos(elapsed * 0.55) * 0.008;
    shipGroup.position.y = Math.sin(elapsed * 0.9) * 0.08;

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const wave =
        Math.sin(vx * 0.12 + elapsed * 1.1) * 0.22 +
        Math.cos(vz * 0.1 + elapsed * 0.9) * 0.18;
      posAttr.setY(i, baseHeights[i] + wave);
    }
    posAttr.needsUpdate = true;
  };
}
