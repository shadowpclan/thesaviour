import * as THREE from 'three';
import { TextureFactory } from '../engine/TextureFactory';
import { gameStore } from '../state/gameStore';

export class FurnitureBuilder {
  /**
   * Builds a procedural starry cosmic night sky dome texture matching livetheship.vip's deep night atmosphere.
   */
  public static createNightSkyTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#040711');
    grad.addColorStop(0.45, '#091229');
    grad.addColorStop(0.75, '#13254a');
    grad.addColorStop(0.95, '#1d3c6e');
    grad.addColorStop(1, '#26528c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    const neb1 = ctx.createRadialGradient(320, 180, 10, 320, 180, 220);
    neb1.addColorStop(0, 'rgba(92, 64, 150, 0.25)');
    neb1.addColorStop(1, 'rgba(10, 18, 40, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, 1024, 512);

    const neb2 = ctx.createRadialGradient(740, 140, 10, 740, 140, 260);
    neb2.addColorStop(0, 'rgba(56, 130, 180, 0.22)');
    neb2.addColorStop(1, 'rgba(10, 18, 40, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, 1024, 512);

    for (let i = 0; i < 420; i++) {
      const sx = (Math.sin(i * 127.1) * 0.5 + 0.5) * 1024;
      const sy = (Math.cos(i * 311.7) * 0.5 + 0.5) * 420;
      const r = i % 15 === 0 ? 1.8 : i % 4 === 0 ? 1.2 : 0.7;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = i % 9 === 0 ? '#ffe8b5' : i % 5 === 0 ? '#a8d8ff' : '#ffffff';
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  /**
   * Adds bright interior ambient + directional lighting + realistic Night Sky Dome & Infinite Moonlit Ocean outside transparent windows!
   */
  public static addInteriorEnvironmentAndSeaBackdrop(
    root: THREE.Group,
    roomWidth: number,
    roomLength: number
  ): void {
    const state = gameStore.getState();
    const lightsOn = state.deckLightsOn;

    const ambientIntensity = lightsOn ? 2.25 : 0.85;
    const ambient = new THREE.AmbientLight('#fff6e8', ambientIntensity);
    root.add(ambient);

    const fillDir = new THREE.DirectionalLight('#fff2db', lightsOn ? 1.45 : 0.55);
    fillDir.position.set(6, 12, 8);
    root.add(fillDir);

    const bounceDir = new THREE.DirectionalLight('#ffdca8', lightsOn ? 0.85 : 0.25);
    bounceDir.position.set(-6, -4, -6);
    root.add(bounceDir);

    const outerOcean = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      new THREE.MeshStandardMaterial({
        color: '#071d34',
        roughness: 0.22,
        metalness: 0.65,
      })
    );
    outerOcean.rotation.x = -Math.PI / 2;
    outerOcean.position.y = -1.6;
    root.add(outerOcean);

    const shimmerMat = new THREE.MeshBasicMaterial({
      color: '#5ec8f2',
      transparent: true,
      opacity: 0.35,
    });
    for (let i = 0; i < 28; i++) {
      const waveStrip = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.35), shimmerMat);
      waveStrip.rotation.x = -Math.PI / 2;
      const side = i % 2 === 0 ? -1 : 1;
      waveStrip.position.set(
        side * (roomWidth / 2 + 8 + (i % 5) * 6),
        -1.48,
        -roomLength / 2 - 10 + i * 2.2
      );
      root.add(waveStrip);
    }

    const skyTex = FurnitureBuilder.createNightSkyTexture();
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(220, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    skyDome.position.y = -4;
    root.add(skyDome);
  }

  /**
   * Builds a completely solid, leak-free wall of `totalLength` and `wallHeight` with punched window openings!
   * Includes:
   * - Solid Top Header Beam above windows
   * - Solid Bottom Wainscot Wall below windows
   * - Solid Vertical Pillars between every window and at both ends of the wall
   * - Framed Mullioned Transparent Glass Windows inside each opening
   * This guarantees the outside night sky & ocean are ONLY visible through the glass windows and NEVER leak through wall gaps!
   */
  public static createSolidWallWithWindows(options: {
    totalLength: number;
    wallHeight: number;
    thickness?: number;
    windowCenterY: number;
    windowHeight: number;
    windowWidth: number;
    windowOffsets: number[];
    wallMaterial: THREE.Material;
    trimMaterial?: THREE.Material;
    onWindowInteract?: (winGroup: THREE.Group, index: number) => void;
  }): THREE.Group {
    const {
      totalLength,
      wallHeight,
      thickness = 0.36,
      windowCenterY,
      windowHeight,
      windowWidth,
      windowOffsets,
      wallMaterial,
      onWindowInteract,
    } = options;

    const group = new THREE.Group();
    const brassMat =
      options.trimMaterial ||
      new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.25, metalness: 0.85 });

    const winBottomY = windowCenterY - windowHeight / 2;
    const winTopY = windowCenterY + windowHeight / 2;

    // 1. Solid Lower Wainscot Band (from floor y=0 to winBottomY)
    if (winBottomY > 0.02) {
      const lowerBand = new THREE.Mesh(
        new THREE.BoxGeometry(totalLength, winBottomY, thickness),
        wallMaterial
      );
      lowerBand.position.set(0, winBottomY / 2, 0);
      group.add(lowerBand);

      // Continuous Brass Chair-Rail Molding along window sill height
      const sillRail = new THREE.Mesh(
        new THREE.BoxGeometry(totalLength + 0.04, 0.07, thickness + 0.04),
        brassMat
      );
      sillRail.position.set(0, winBottomY, 0);
      group.add(sillRail);
    }

    // 2. Solid Upper Header Band (from winTopY to wallHeight)
    const upperHeight = wallHeight - winTopY;
    if (upperHeight > 0.02) {
      const upperBand = new THREE.Mesh(
        new THREE.BoxGeometry(totalLength, upperHeight, thickness),
        wallMaterial
      );
      upperBand.position.set(0, winTopY + upperHeight / 2, 0);
      group.add(upperBand);

      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(totalLength + 0.04, 0.07, thickness + 0.04),
        brassMat
      );
      topRail.position.set(0, winTopY, 0);
      group.add(topRail);
    }

    // 3. Sort window offsets and fill every single gap between windows (and from the ends of the wall) with solid wall pillars!
    const sorted = [...windowOffsets].sort((a, b) => a - b);
    let cursorX = -totalLength / 2;

    sorted.forEach((winX, idx) => {
      const winLeft = winX - windowWidth / 2;
      const winRight = winX + windowWidth / 2;

      const pillarWidth = winLeft - cursorX;
      if (pillarWidth > 0.01) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(pillarWidth, windowHeight, thickness),
          wallMaterial
        );
        pillar.position.set(cursorX + pillarWidth / 2, windowCenterY, 0);
        group.add(pillar);
      }

      // Mount the Mullioned Transparent Sea Window inside the opening
      const seaWin = FurnitureBuilder.createTransparentSeaWindow(windowWidth, windowHeight);
      seaWin.position.set(winX, windowCenterY, 0);
      group.add(seaWin);

      if (onWindowInteract) {
        onWindowInteract(seaWin, idx);
      }

      cursorX = winRight;
    });

    // Final end pillar from last window right edge to +totalLength / 2
    const endPillarWidth = totalLength / 2 - cursorX;
    if (endPillarWidth > 0.01) {
      const endPillar = new THREE.Mesh(
        new THREE.BoxGeometry(endPillarWidth, windowHeight, thickness),
        wallMaterial
      );
      endPillar.position.set(cursorX + endPillarWidth / 2, windowCenterY, 0);
      group.add(endPillar);
    }

    return group;
  }

  /**
   * Builds a realistic Framed Architectural Ship Window with Brass Mullions, Sill, Glass Pane Reflections, and Clear View to the Night Ocean & Starry Sky outside!
   */
  public static createTransparentSeaWindow(
    width: number,
    height: number
  ): THREE.Group {
    const group = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#d8b266',
      roughness: 0.24,
      metalness: 0.86,
    });
    const darkFrameMat = new THREE.MeshStandardMaterial({
      color: '#17233b',
      roughness: 0.4,
      metalness: 0.5,
    });

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.14, 0.4), brassMat);
    topBar.position.y = height / 2;
    const botSill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.16, 0.44), brassMat);
    botSill.position.y = -height / 2;
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, height, 0.4), brassMat);
    leftBar.position.x = -width / 2;
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, height, 0.4), brassMat);
    rightBar.position.x = width / 2;
    group.add(topBar, botSill, leftBar, rightBar);

    const paneCols = Math.max(2, Math.round(width / 1.4));
    for (let c = 1; c < paneCols; c++) {
      const mx = -width / 2 + (c * width) / paneCols;
      const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, height - 0.1, 0.22), darkFrameMat);
      vMullion.position.x = mx;
      const vBrass = new THREE.Mesh(new THREE.BoxGeometry(0.03, height - 0.1, 0.24), brassMat);
      vBrass.position.x = mx;
      group.add(vMullion, vBrass);
    }

    const hMullion = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.05, 0.22), brassMat);
    hMullion.position.y = height * 0.22;
    group.add(hMullion);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#7cd4ff',
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      metalness: 0.15,
    });
    const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, height - 0.08), glassMat);
    group.add(glassPane);

    const streakMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.12,
    });
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.12, height * 0.75), streakMat);
    streak.rotation.z = -0.35;
    streak.position.set(-width * 0.18, 0, 0.01);
    group.add(streak);

    return group;
  }

  /**
   * Builds an Interactive Illuminated LED Wall Light Switch Panel.
   */
  public static createWallLightSwitch(
    registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void
  ): THREE.Group {
    const state = gameStore.getState();
    const group = new THREE.Group();

    const plateMat = new THREE.MeshStandardMaterial({ color: '#1b2438', roughness: 0.4, metalness: 0.6 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#e5c787', roughness: 0.25, metalness: 0.85 });

    const backplate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.08), brassMat);
    const innerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.54, 0.1), plateMat);
    group.add(backplate, innerPlate);

    const ledColor = state.deckLightsOn ? '#4be3c2' : '#ff6b6b';
    const rocker = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.24, 0.14),
      new THREE.MeshBasicMaterial({ color: ledColor })
    );
    rocker.position.y = -0.04;
    group.add(rocker);

    const labelTex = TextureFactory.createSignTexture(
      'DECK LED SWITCH',
      state.deckLightsOn ? 'STATUS: ON' : 'STATUS: STANDBY',
      {
        width: 256,
        height: 96,
        borderHex: ledColor,
        subHex: ledColor,
        fontSize: 22,
      }
    );
    const labelPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.14),
      new THREE.MeshBasicMaterial({ map: labelTex })
    );
    labelPlane.position.set(0, 0.17, 0.06);
    group.add(labelPlane);

    registerInteractive(
      group,
      'Deck LED Lighting Switch',
      state.deckLightsOn ? 'Click or [E] to Dim Deck LEDs' : 'Click or [E] to Turn On Deck LEDs',
      () => {
        gameStore.toggleDeckLights();
      }
    );

    return group;
  }

  /**
   * Builds a Glowing Pendant Dome Ceiling Light.
   */
  public static createPendantDomeLamp(lightsOn: boolean): THREE.Group {
    const group = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: '#e5c787', roughness: 0.25, metalness: 0.85 });

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 10), brassMat);
    rod.position.y = -0.375;

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.08, 24), brassMat);
    rim.position.y = -0.75;

    const domeMat = new THREE.MeshBasicMaterial({
      color: lightsOn ? '#fff2f5' : '#4a3d54',
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.44, 20, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      domeMat
    );
    dome.position.y = -0.75;

    group.add(rod, rim, dome);

    if (lightsOn) {
      const pt = new THREE.PointLight('#ffe8f0', 2.2, 16);
      pt.position.y = -1.0;
      group.add(pt);
    }

    return group;
  }

  /**
   * Builds the Golden Planetary Orrery Chandelier.
   */
  public static createOrreryChandelier(lightsOn: boolean): THREE.Group {
    const group = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#f3d893',
      roughness: 0.2,
      metalness: 0.9,
      emissive: lightsOn ? '#5c4314' : '#000000',
    });
    const globeMat = new THREE.MeshBasicMaterial({
      color: lightsOn ? '#fff9e6' : '#555566',
    });

    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), globeMat);
    group.add(sun);

    const radii = [1.0, 1.55, 2.1, 2.65];
    const tilts = [
      [0.25, 0.1, 0.15],
      [-0.2, 0.3, -0.18],
      [0.18, -0.25, 0.22],
      [-0.12, 0.15, -0.28],
    ];

    radii.forEach((r, idx) => {
      const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 10, 48), brassMat);
      orbitRing.rotation.set(Math.PI / 2 + tilts[idx][0], tilts[idx][1], tilts[idx][2]);
      group.add(orbitRing);

      const angle = idx * 1.7;
      const planet = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (idx % 2) * 0.05, 14, 14), globeMat);
      planet.position.set(Math.cos(angle) * r, Math.sin(angle) * 0.25, Math.sin(angle) * r);
      group.add(planet);
    });

    if (lightsOn) {
      const mainLight = new THREE.PointLight('#fff0c8', 3.5, 28);
      mainLight.position.set(0, -0.4, 0);
      group.add(mainLight);
    }

    return group;
  }

  /**
   * Builds a Real 3D Luxury Velvet Sofa Booth.
   */
  public static createLuxurySofa(
    fabricHex = '#8c2f43',
    width = 2.1
  ): THREE.Group {
    const group = new THREE.Group();
    const fabricMat = new THREE.MeshStandardMaterial({ color: fabricHex, roughness: 0.58 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.28, metalness: 0.85 });
    const darkBaseMat = new THREE.MeshStandardMaterial({ color: '#1b1424', roughness: 0.5 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, 0.86), brassMat);
    plinth.position.y = 0.07;
    group.add(plinth);

    const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 0.24, 0.82), darkBaseMat);
    seatFrame.position.y = 0.26;
    group.add(seatFrame);

    const cushionW = (width - 0.26) / 2;
    for (const side of [-1, 1]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(cushionW, 0.14, 0.78), fabricMat);
      cushion.position.set(side * (cushionW / 2 + 0.02), 0.44, 0.03);
      group.add(cushion);
    }

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.58, 0.22), fabricMat);
    backrest.position.set(0, 0.76, -0.3);
    backrest.rotation.x = -0.08;
    group.add(backrest);

    for (const side of [-1, 1]) {
      const armX = side * (width / 2 - 0.09);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.86), fabricMat);
      arm.position.set(armX, 0.44, 0);
      const brassCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.88), brassMat);
      brassCap.position.set(armX, 0.71, 0);
      group.add(arm, brassCap);
    }

    return group;
  }

  /**
   * Builds a Detailed 3D Dining / Lounge Chair.
   */
  public static createDetailedChair(fabricHex = '#235b66'): THREE.Group {
    const group = new THREE.Group();
    const fabricMat = new THREE.MeshStandardMaterial({ color: fabricHex, roughness: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.25, metalness: 0.88 });

    const legGeo = new THREE.CylinderGeometry(0.025, 0.02, 0.46, 10);
    const legOffsets = [
      [-0.24, -0.22],
      [0.24, -0.22],
      [-0.24, 0.22],
      [0.24, 0.22],
    ];
    legOffsets.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, brassMat);
      leg.position.set(lx, 0.23, lz);
      group.add(leg);
    });

    const seatRim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.56), brassMat);
    seatRim.position.y = 0.46;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.54), fabricMat);
    cushion.position.y = 0.52;
    group.add(seatRim, cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.1), fabricMat);
    backrest.position.set(0, 0.82, -0.23);
    const brassTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.035, 0.11), brassMat);
    brassTopBar.position.set(0, 1.09, -0.23);
    group.add(backrest, brassTopBar);

    return group;
  }

  /**
   * Builds a Round Café / Lounge Pedestal Table.
   */
  public static createPedestalTable(radius = 0.55, height = 0.76): THREE.Group {
    const group = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.25, metalness: 0.88 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: '#e8e5df', roughness: 0.3, metalness: 0.1 });

    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.58, radius * 0.64, 0.05, 24), brassMat);
    baseDisc.position.y = 0.025;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, height - 0.08, 16), brassMat);
    column.position.y = height / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.02, radius + 0.02, 0.05, 28), brassMat);
    rim.position.y = height - 0.025;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.06, 28), marbleMat);
    top.position.y = height - 0.02;

    group.add(baseDisc, column, rim, top);
    return group;
  }

  /**
   * Builds the exact livetheship.vip Art Deco VIP Pod Door.
   */
  public static createArtDecoPodDoor(
    podNumber: number,
    deckCode: string,
    ownerHandle: string,
    privacy: 'public' | 'friends' | 'private'
  ): THREE.Group {
    const group = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.26, metalness: 0.85 });
    const burgundyMat = new THREE.MeshStandardMaterial({ color: '#4f1224', roughness: 0.42, metalness: 0.3 });
    const lilacTrimMat = new THREE.MeshStandardMaterial({ color: '#b48cb8', roughness: 0.4, metalness: 0.35 });
    const cyanGlassMat = new THREE.MeshBasicMaterial({ color: '#9cd8db' });

    const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.1, 1.72), brassMat);
    outerFrame.position.y = 1.55;
    group.add(outerFrame);

    const innerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.94, 1.54), lilacTrimMat);
    innerFrame.position.y = 1.49;
    group.add(innerFrame);

    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.8, 1.4), burgundyMat);
    doorLeaf.position.y = 1.44;
    group.add(doorLeaf);

    const numTex = TextureFactory.createPodNumberPlaque(podNumber);
    const numPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.46),
      new THREE.MeshBasicMaterial({ map: numTex })
    );
    numPlaque.position.set(-0.14, 2.48, 0);
    numPlaque.rotation.y = -Math.PI / 2;
    group.add(numPlaque);

    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.62, 1.12), lilacTrimMat);
    winFrame.position.set(0, 1.82, 0);
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.52), cyanGlassMat);
    winPane.position.set(-0.145, 1.82, 0);
    winPane.rotation.y = -Math.PI / 2;
    group.add(winFrame, winPane);

    const handleTex = TextureFactory.createPodDoorPlaque(podNumber, deckCode, ownerHandle, privacy);
    const handlePlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.36),
      new THREE.MeshBasicMaterial({ map: handleTex })
    );
    handlePlaque.position.set(-0.145, 1.24, 0);
    handlePlaque.rotation.y = -Math.PI / 2;
    group.add(handlePlaque);

    const keypad = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.16),
      new THREE.MeshStandardMaterial({ color: '#8a8294', metalness: 0.6 })
    );
    keypad.position.set(-0.14, 0.82, -0.44);

    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.32, 12), brassMat);
    handleBar.rotation.x = Math.PI / 2;
    handleBar.position.set(-0.17, 0.85, 0.38);

    const louverPlate = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.44, 1.18), lilacTrimMat);
    louverPlate.position.set(0, 0.36, 0);

    group.add(keypad, handleBar, louverPlate);
    return group;
  }

  /**
   * Builds a Heavy Locked & Sealed Ship Bulkhead Door at the end of a Corridor.
   */
  public static createSealedCorridorEndDoor(
    title: string,
    subtitle: string,
    registerInteractive: (mesh: THREE.Object3D, label: string, sublabel: string, onInteract: () => void) => void,
    onInteract: () => void
  ): THREE.Group {
    const group = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: '#261c2e', roughness: 0.45, metalness: 0.65 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b266', roughness: 0.25, metalness: 0.85 });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.6, 0.35), brassMat);
    frame.position.y = 1.8;
    const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.3, 0.4), steelMat);
    doorSlab.position.y = 1.72;
    group.add(frame, doorSlab);

    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 12, 24), brassMat);
    wheelRim.position.set(0, 1.55, 0.24);
    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.05), brassMat);
    spoke1.position.set(0, 1.55, 0.24);
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.05), brassMat);
    spoke2.position.set(0, 1.55, 0.24);
    group.add(wheelRim, spoke1, spoke2);

    const bannerTex = TextureFactory.createSignTexture(
      `▲ ${title} ▲`,
      subtitle,
      {
        width: 512,
        height: 120,
        bgHex: '#8c2332',
        borderHex: '#f3d893',
        titleHex: '#ffffff',
        subHex: '#ffd8a8',
        fontSize: 30,
      }
    );
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.56),
      new THREE.MeshBasicMaterial({ map: bannerTex })
    );
    banner.position.set(0, 3.05, 0.25);
    group.add(banner);

    for (const side of [-1.4, 1.4]) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#ff4d4d' })
      );
      lamp.position.set(side, 2.35, 0.22);
      group.add(lamp);
    }

    registerInteractive(group, title, subtitle, onInteract);
    return group;
  }
}
