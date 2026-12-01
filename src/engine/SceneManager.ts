import * as THREE from 'three';
import { SceneId } from '../config/shipConfig';
import { CastCharacter, CORE_CAST_AND_RESIDENTS } from '../config/castRoster';
import { gameStore } from '../state/gameStore';
import { CharacterSystem } from '../world/CharacterSystem';
import { audioManager } from './AudioManager';
import { buildExteriorScene, ExteriorAnimator } from '../world/ExteriorScene';
import { buildConcourseScene, ConcourseAnimator } from '../world/ConcourseScene';
import { buildDeckAndStoryScene, DeckSceneAnimator, getVipCorridorLength } from '../world/DecksAndStoryScenes';
import { buildPodInteriorScene } from '../world/PodScene';

export interface InteractiveTarget {
  mesh: THREE.Object3D;
  label: string;
  sublabel: string;
  onInteract: () => void;
}

export class SceneManager {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private worldRoot: THREE.Group;
  private characterSystem: CharacterSystem;

  private interactives: InteractiveTarget[] = [];
  private focusedInteractive: InteractiveTarget | null = null;
  private onFocusChange: (target: InteractiveTarget | null) => void;

  // Deterministic Camera State
  private currentSceneId: SceneId = 'exterior';
  private lastPodNumber: number;
  private lastPodViewMode: 'walk' | 'look';
  private lastLightsOn: boolean;
  private orbitYaw = -0.62;
  private orbitPitch = 0.28;
  private orbitDistance = 42;

  private playerPos = new THREE.Vector3(0, 1.65, 5.5);
  private playerYaw = 0;
  private playerPitch = 0;
  private walkBounds = { minX: -7, maxX: 7, minZ: -8, maxZ: 8 };
  private walkTargetPos: THREE.Vector3 | null = null;

  // Input flags
  private keysPressed: Set<string> = new Set();
  private dpadState = { up: false, down: false, left: false, right: false };
  private isPointerDown = false;
  private pointerMoved = false;
  private lastPointer = { x: 0, y: 0 };

  // Scene animators
  private exteriorAnimator: ExteriorAnimator | null = null;
  private concourseAnimator: ConcourseAnimator | null = null;
  private deckAnimator: DeckSceneAnimator | null = null;
  private clock = new THREE.Clock();

  constructor(
    canvas: HTMLCanvasElement,
    nametagsEl: HTMLElement,
    onFocusChange: (target: InteractiveTarget | null) => void,
    onSelectCharacter: (char: CastCharacter) => void
  ) {
    this.canvas = canvas;
    this.onFocusChange = onFocusChange;

    const initState = gameStore.getState();
    this.currentSceneId = initState.currentScene;
    this.lastPodNumber = initState.activePodNumber;
    this.lastPodViewMode = initState.podViewMode;
    this.lastLightsOn = initState.deckLightsOn;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !initState.lowDetailMode,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, initState.lowDetailMode ? 1 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.32;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070b19');

    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 450);
    this.worldRoot = new THREE.Group();
    this.scene.add(this.worldRoot);

    this.characterSystem = new CharacterSystem(nametagsEl, onSelectCharacter);

    this.bindEvents();
    this.loadScene(initState.currentScene);

    // Reactive subscription: ANY scene change (including stepping out of a pod door, clicking directory tiles, or toggling LED lights) immediately updates the 3D world!
    gameStore.subscribe(() => {
      const st = gameStore.getState();
      const sceneChanged = st.currentScene !== this.currentSceneId;
      const podChanged = st.currentScene === 'pod' && (st.activePodNumber !== this.lastPodNumber || st.podViewMode !== this.lastPodViewMode);
      const lightsChanged = st.deckLightsOn !== this.lastLightsOn;

      if (sceneChanged || podChanged) {
        this.currentSceneId = st.currentScene;
        this.lastPodNumber = st.activePodNumber;
        this.lastPodViewMode = st.podViewMode;
        this.lastLightsOn = st.deckLightsOn;
        this.loadScene(st.currentScene, false);
      } else if (lightsChanged) {
        this.lastLightsOn = st.deckLightsOn;
        this.loadScene(this.currentSceneId, true);
      }
    });

    this.animate();
  }

  public registerInteractive = (
    mesh: THREE.Object3D,
    label: string,
    sublabel: string,
    onInteract: () => void
  ): void => {
    this.interactives.push({ mesh, label, sublabel, onInteract });
  };

  public loadScene(sceneId: SceneId, preservePosition = false): void {
    const prevPos = this.playerPos.clone();
    const prevYaw = this.playerYaw;
    const prevPitch = this.playerPitch;

    this.currentSceneId = sceneId;
    this.interactives = [];
    this.focusedInteractive = null;
    this.onFocusChange(null);
    this.walkTargetPos = null;
    this.exteriorAnimator = null;
    this.concourseAnimator = null;
    this.deckAnimator = null;

    while (this.worldRoot.children.length > 0) {
      const child = this.worldRoot.children[0];
      this.worldRoot.remove(child);
    }
    this.characterSystem.clear();

    const state = gameStore.getState();

    // Rich Hemisphere Fill Light across all scenes
    const hemi = new THREE.HemisphereLight('#d6e4ff', '#261b38', 1.15);
    this.worldRoot.add(hemi);

    if (sceneId === 'exterior') {
      this.scene.background = new THREE.Color('#060a17');
      this.scene.fog = new THREE.FogExp2('#070d1f', 0.0045);
      if (!preservePosition) {
        this.orbitYaw = -0.64;
        this.orbitPitch = 0.24;
        this.orbitDistance = 38;
      }
      this.exteriorAnimator = buildExteriorScene(this.worldRoot, this.registerInteractive);
    } else if (sceneId === 'concourse') {
      this.scene.background = new THREE.Color('#070c1b');
      this.scene.fog = new THREE.FogExp2('#181326', 0.0075);
      if (!preservePosition) {
        this.playerPos.set(0, 1.65, 6.8);
        this.playerYaw = 0;
        this.playerPitch = -0.02;
      }
      this.walkBounds = { minX: -8.4, maxX: 8.4, minZ: -7.6, maxZ: 7.8 };
      this.concourseAnimator = buildConcourseScene(this.worldRoot, this.registerInteractive);
      this.spawnSceneCharacters('concourse');
    } else if (sceneId === 'pod') {
      this.scene.background = new THREE.Color('#060a17');
      this.scene.fog = new THREE.FogExp2('#0b1224', 0.008);
      if (!preservePosition) {
        this.playerPos.set(0, 1.62, 1.6);
        this.playerYaw = 0;
        this.playerPitch = -0.05;
        this.orbitYaw = 0.68;
        this.orbitPitch = 0.56;
        this.orbitDistance = 8.4;
      }
      this.walkBounds = { minX: -2.2, maxX: 2.2, minZ: -2.1, maxZ: 2.3 };
      buildPodInteriorScene(
        this.worldRoot,
        state.activePodNumber,
        state.podViewMode === 'look',
        this.registerInteractive
      );
    } else {
      this.scene.background = new THREE.Color('#060b18');
      this.scene.fog = new THREE.FogExp2('#1c152b', 0.007);
      const vipHalfLen = getVipCorridorLength(state.pods.length) / 2;
      if (!preservePosition) {
        const startZ =
          sceneId === 'basic'
            ? 14.2
            : sceneId === 'premium'
            ? 12.2
            : sceneId === 'vip'
            ? vipHalfLen - 2.6
            : 6.2;
        this.playerPos.set(0, 1.65, startZ);
        this.playerYaw = 0;
        this.playerPitch = -0.02;
      }
      this.walkBounds =
        sceneId === 'basic'
          ? { minX: -4.6, maxX: 4.6, minZ: -15.5, maxZ: 15.5 }
          : sceneId === 'premium'
          ? { minX: -4.8, maxX: 4.8, minZ: -13.5, maxZ: 13.5 }
          : sceneId === 'vip'
          ? { minX: -2.9, maxX: 2.9, minZ: -vipHalfLen + 1.5, maxZ: vipHalfLen - 1.5 }
          : { minX: -6.5, maxX: 6.5, minZ: -7.2, maxZ: 7.2 };

      this.deckAnimator = buildDeckAndStoryScene(sceneId, this.worldRoot, this.registerInteractive);
      this.spawnSceneCharacters(sceneId);
    }

    if (preservePosition) {
      this.playerPos.copy(prevPos);
      this.playerYaw = prevYaw;
      this.playerPitch = prevPitch;
    }
  }

  private spawnSceneCharacters(sceneId: SceneId): void {
    const chars = CORE_CAST_AND_RESIDENTS.filter((c) => c.deckId === sceneId);
    this.characterSystem.spawnCharactersForDeck(this.worldRoot, chars, this.registerInteractive);
  }

  public setDpadDirection(dir: 'up' | 'down' | 'left' | 'right', active: boolean): void {
    this.dpadState[dir] = active;
  }

  public triggerFocusedInteraction(): void {
    if (this.focusedInteractive) {
      audioManager.playUiTap();
      this.focusedInteractive.onInteract();
    }
  }

  public syncQualitySettings(): void {
    const low = gameStore.getState().lowDetailMode;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, low ? 1 : 2));
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const key = e.key.toLowerCase();
      this.keysPressed.add(key);

      if (key === 'e' && this.focusedInteractive) {
        e.preventDefault();
        this.triggerFocusedInteraction();
      }
      if (key === 'l') {
        e.preventDefault();
        audioManager.playUiTap();
        gameStore.toggleDeckLights();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysPressed.delete(e.key.toLowerCase());
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isPointerDown = true;
      this.pointerMoved = false;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        this.pointerMoved = true;
      }
      this.lastPointer = { x: e.clientX, y: e.clientY };

      const sens = 0.0042 * gameStore.getState().cameraSensitivity;
      const isOrbitMode =
        this.currentSceneId === 'exterior' ||
        (this.currentSceneId === 'pod' && gameStore.getState().podViewMode === 'look');

      if (isOrbitMode) {
        this.orbitYaw -= dx * sens;
        this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * sens, 0.1, 1.35);
      } else {
        this.playerYaw -= dx * sens;
        this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens, -0.75, 0.75);
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.isPointerDown && !this.pointerMoved && e.target === this.canvas) {
        this.handleCanvasClick(e.clientX, e.clientY);
      }
      this.isPointerDown = false;
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        const isOrbitMode =
          this.currentSceneId === 'exterior' ||
          (this.currentSceneId === 'pod' && gameStore.getState().podViewMode === 'look');
        if (!isOrbitMode) return;
        e.preventDefault();
        const minD = this.currentSceneId === 'exterior' ? 20 : 5.2;
        const maxD = this.currentSceneId === 'exterior' ? 68 : 13.5;
        this.orbitDistance = THREE.MathUtils.clamp(this.orbitDistance + e.deltaY * 0.02, minD, maxD);
      },
      { passive: false }
    );
  }

  private isDescendantOf(obj: THREE.Object3D, parent: THREE.Object3D): boolean {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr === parent) return true;
      curr = curr.parent;
    }
    return false;
  }

  private handleCanvasClick(clientX: number, clientY: number): void {
    if (this.interactives.length === 0) return;

    const mouse = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);

    const meshes = this.interactives.map((i) => i.mesh);
    const hits = raycaster.intersectObjects(meshes, true);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const match = this.interactives.find((item) => this.isDescendantOf(hitObj, item.mesh));
      if (match) {
        audioManager.playUiTap();
        const isOrbit =
          this.currentSceneId === 'exterior' ||
          (this.currentSceneId === 'pod' && gameStore.getState().podViewMode === 'look');
        if (!isOrbit && hits[0].distance > 3.2) {
          const targetWorld = new THREE.Vector3();
          match.mesh.getWorldPosition(targetWorld);
          const dir = targetWorld.clone().sub(this.playerPos).setY(0).normalize();
          this.walkTargetPos = targetWorld.clone().sub(dir.multiplyScalar(2.1));
          this.walkTargetPos.y = this.playerPos.y;
        }
        match.onInteract();
      }
    }
  }

  private updateCameraAndMovement(dt: number): void {
    const state = gameStore.getState();
    const isPodLook = this.currentSceneId === 'pod' && state.podViewMode === 'look';

    if (this.currentSceneId === 'exterior' || isPodLook) {
      const targetCenter = isPodLook ? new THREE.Vector3(0, 1.1, 0) : new THREE.Vector3(0, 2.2, 0);
      if (!state.reducedMotion && this.currentSceneId === 'exterior' && !this.isPointerDown) {
        this.orbitYaw += dt * 0.045;
      }
      const cx = targetCenter.x + this.orbitDistance * Math.cos(this.orbitPitch) * Math.sin(this.orbitYaw);
      const cy = targetCenter.y + this.orbitDistance * Math.sin(this.orbitPitch);
      const cz = targetCenter.z + this.orbitDistance * Math.cos(this.orbitPitch) * Math.cos(this.orbitYaw);

      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(targetCenter);
      return;
    }

    let forward = 0;
    let strafe = 0;
    if (this.keysPressed.has('w') || this.keysPressed.has('arrowup') || this.dpadState.up) forward += 1;
    if (this.keysPressed.has('s') || this.keysPressed.has('arrowdown') || this.dpadState.down) forward -= 1;
    if (this.keysPressed.has('a') || this.keysPressed.has('arrowleft') || this.dpadState.left) strafe -= 1;
    if (this.keysPressed.has('d') || this.keysPressed.has('arrowright') || this.dpadState.right) strafe += 1;

    if (forward !== 0 || strafe !== 0) {
      this.walkTargetPos = null;
      const moveSpeed = 5.2;
      const forwardVec = new THREE.Vector3(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
      const rightVec = new THREE.Vector3(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

      this.playerPos.addScaledVector(forwardVec, forward * moveSpeed * dt);
      this.playerPos.addScaledVector(rightVec, strafe * moveSpeed * dt);
    } else if (this.walkTargetPos) {
      this.playerPos.lerp(this.walkTargetPos, Math.min(1, dt * 6));
      if (this.playerPos.distanceTo(this.walkTargetPos) < 0.15) {
        this.walkTargetPos = null;
      }
    }

    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, this.walkBounds.minX, this.walkBounds.maxX);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, this.walkBounds.minZ, this.walkBounds.maxZ);

    this.camera.position.copy(this.playerPos);
    const lookTarget = new THREE.Vector3(
      this.playerPos.x - Math.sin(this.playerYaw) * Math.cos(this.playerPitch),
      this.playerPos.y + Math.sin(this.playerPitch),
      this.playerPos.z - Math.cos(this.playerYaw) * Math.cos(this.playerPitch)
    );
    this.camera.lookAt(lookTarget);

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    raycaster.far = 8.0;
    const hits = raycaster.intersectObjects(
      this.interactives.map((i) => i.mesh),
      true
    );

    let nextFocus: InteractiveTarget | null = null;
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      nextFocus = this.interactives.find((item) => this.isDescendantOf(hitObj, item.mesh)) || null;
    }

    if (nextFocus !== this.focusedInteractive) {
      this.focusedInteractive = nextFocus;
      this.onFocusChange(this.focusedInteractive);
    }
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();
    const reduced = gameStore.getState().reducedMotion;

    this.updateCameraAndMovement(dt);

    if (this.exteriorAnimator) this.exteriorAnimator(elapsed, reduced);
    if (this.concourseAnimator) this.concourseAnimator(elapsed, reduced);
    if (this.deckAnimator) this.deckAnimator(elapsed, reduced);

    this.characterSystem.update(elapsed, this.camera, dt);
    this.renderer.render(this.scene, this.camera);
  };
}
