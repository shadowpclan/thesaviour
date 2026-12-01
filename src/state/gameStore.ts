import { DEFAULT_SHIP_CONFIG, SceneId, ShipStatusConfig } from '../config/shipConfig';
import { INITIAL_RESIDENT_PODS, ResidentPodRecord } from '../config/castRoster';
import { DECOR_CATALOG } from '../config/catalogData';

export type DrawerType =
  | null
  | 'boarding'
  | 'lift'
  | 'pod_inspect'
  | 'crew'
  | 'shop'
  | 'help'
  | 'noticeboard';

export interface StoryVoteOption {
  id: string;
  title: string;
  description: string;
  votes: number;
}

export interface CrewJobRole {
  id: string;
  title: string;
  department: string;
  description: string;
}

export const CREW_ROLES: CrewJobRole[] = [
  {
    id: 'lookout',
    title: 'Horizon Lookout',
    department: 'Bridge & Observatory',
    description: 'Assist @jettfunn, @collin.etheridge, and @f3lix by logging weather swells and beacon sightings.',
  },
  {
    id: 'galley-steward',
    title: 'Galley Provision Steward',
    department: 'The Galley Café',
    description: 'Work alongside Chef @makieruo and @person__3578 serving Ark Burgers and warm meals.',
  },
  {
    id: 'corridor-tech',
    title: 'Deck LED & Signal Tech',
    department: 'Basic & Lower Service Decks',
    description: 'Keep corridor LED fixtures bright, tune signal relays, and verify watertight bulkheads.',
  },
  {
    id: 'botanical-keeper',
    title: 'Hydro-Garden Keeper',
    department: 'Premium & VIP Lounges',
    description: 'Care for the ship’s living plants and lounge greenery during the ocean voyage.',
  },
];

export interface GameState {
  currentScene: SceneId;
  podViewMode: 'walk' | 'look';
  activePodNumber: number;
  claimedPodNumber: number | null;
  playerHandle: string;
  playerDisplayName: string;
  playerRoleTitle: string;
  freeCredits: number;
  cosmeticTokens: number;
  unlockedItems: string[];
  pods: ResidentPodRecord[];
  ownedPodTokens: Record<number, string>;
  syncStatus: 'connecting' | 'live' | 'local';
  isSavingPod: boolean;
  shipConfig: ShipStatusConfig;
  activeDrawer: DrawerType;
  activeModal: 'games' | null;
  selectedInspectPod: number | null;
  selectedCharacterHandle: string | null;
  showNametags: boolean;
  audioMuted: boolean;
  isDayMode: boolean;
  deckLightsOn: boolean;
  reducedMotion: boolean;
  lowDetailMode: boolean;
  cameraSensitivity: number;
  completedTasks: string[];
  votedChoiceId: string | null;
  storyChoices: StoryVoteOption[];
  lastSavedAt: string | null;
}

const STORAGE_KEY = 'saviour_ship_state_v2';

class GameStore {
  private state: GameState;
  private listeners: Set<() => void> = new Set();
  private podSyncTimers: Map<number, number> = new Map();

  constructor() {
    this.state = this.loadState();
    void this.syncFromServer();
    window.setInterval(() => {
      void this.syncFromServer();
    }, 25000);
  }

  private getDefaultState(): GameState {
    const starterUnlocked = DECOR_CATALOG.filter((i) => i.isStarterFree).map((i) => i.id);
    return {
      currentScene: 'exterior',
      podViewMode: 'walk',
      activePodNumber: 900,
      claimedPodNumber: null,
      playerHandle: '@resident.voyager',
      playerDisplayName: 'Voyager',
      playerRoleTitle: 'Boarded Resident',
      freeCredits: 320,
      cosmeticTokens: 25,
      unlockedItems: starterUnlocked,
      pods: JSON.parse(JSON.stringify(INITIAL_RESIDENT_PODS)),
      ownedPodTokens: {},
      syncStatus: 'connecting',
      isSavingPod: false,
      shipConfig: { ...DEFAULT_SHIP_CONFIG },
      activeDrawer: null,
      activeModal: null,
      selectedInspectPod: null,
      selectedCharacterHandle: null,
      showNametags: true,
      audioMuted: false,
      isDayMode: true,
      deckLightsOn: true,
      reducedMotion: false,
      lowDetailMode: false,
      cameraSensitivity: 1.0,
      completedTasks: [],
      votedChoiceId: null,
      storyChoices: [
        {
          id: 'vote-beacon',
          title: 'Hold Position & Run High-Power Search Beacon',
          description: 'Extend pre-sail staging by 6 hours to guide final small rescue craft across the sea.',
          votes: 68,
        },
        {
          id: 'vote-rations',
          title: 'Double Warm Galley Rations on Basic & Premium Decks',
          description: 'Route extra power to Chef @makieruo’s Galley Café for a full-ship departure feast.',
          votes: 46,
        },
      ],
      lastSavedAt: null,
    };
  }

  private mergePodsByNumber(
    basePods: ResidentPodRecord[],
    incomingPods: ResidentPodRecord[]
  ): ResidentPodRecord[] {
    const map = new Map<number, ResidentPodRecord>();
    basePods.forEach((p) => map.set(p.podNumber, p));
    incomingPods.forEach((p) => map.set(p.podNumber, p));
    return Array.from(map.values()).sort((a, b) => {
      const aNew = a.podNumber >= 1001 ? 0 : 1;
      const bNew = b.podNumber >= 1001 ? 0 : 1;
      if (aNew !== bNew) return aNew - bNew;
      return b.podNumber - a.podNumber;
    });
  }

  private loadState(): GameState {
    const defaults = this.getDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const savedPods = Array.isArray(parsed.pods) ? (parsed.pods as ResidentPodRecord[]) : [];
      const mergedPods = this.mergePodsByNumber(defaults.pods, savedPods);
      return {
        ...defaults,
        ...parsed,
        pods: mergedPods,
        ownedPodTokens:
          parsed.ownedPodTokens && typeof parsed.ownedPodTokens === 'object'
            ? parsed.ownedPodTokens
            : {},
        syncStatus: 'connecting',
        isSavingPod: false,
        activeDrawer: null,
        activeModal: null,
      };
    } catch {
      return defaults;
    }
  }

  private persist(): void {
    try {
      this.state.lastSavedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const serializable = {
        claimedPodNumber: this.state.claimedPodNumber,
        playerHandle: this.state.playerHandle,
        playerDisplayName: this.state.playerDisplayName,
        playerRoleTitle: this.state.playerRoleTitle,
        freeCredits: this.state.freeCredits,
        cosmeticTokens: this.state.cosmeticTokens,
        unlockedItems: this.state.unlockedItems,
        pods: this.state.pods,
        ownedPodTokens: this.state.ownedPodTokens,
        shipConfig: this.state.shipConfig,
        showNametags: this.state.showNametags,
        audioMuted: this.state.audioMuted,
        isDayMode: this.state.isDayMode,
        deckLightsOn: this.state.deckLightsOn,
        reducedMotion: this.state.reducedMotion,
        lowDetailMode: this.state.lowDetailMode,
        cameraSensitivity: this.state.cameraSensitivity,
        completedTasks: this.state.completedTasks,
        votedChoiceId: this.state.votedChoiceId,
        storyChoices: this.state.storyChoices,
        lastSavedAt: this.state.lastSavedAt,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota warnings
    }
  }

  public getState(): GameState {
    return this.state;
  }

  public isPodOwner(podNumber: number): boolean {
    return Boolean(this.state.ownedPodTokens[podNumber]);
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  public async syncFromServer(): Promise<void> {
    try {
      const res = await fetch('/api/ship', { cache: 'no-store' });
      if (!res.ok) {
        this.state.syncStatus = 'local';
        this.emit();
        return;
      }
      const data = (await res.json()) as {
        synced?: boolean;
        pods?: ResidentPodRecord[];
        storyVotes?: Record<string, number>;
        aboardCount?: number;
      };
      if (!data.synced || !Array.isArray(data.pods)) {
        this.state.syncStatus = 'local';
        this.emit();
        return;
      }

      this.state.syncStatus = 'live';
      this.state.pods = this.mergePodsByNumber(INITIAL_RESIDENT_PODS, data.pods);

      if (typeof data.aboardCount === 'number') {
        this.state.shipConfig.aboardCount = data.aboardCount;
      }
      if (data.storyVotes) {
        this.state.storyChoices.forEach((ch) => {
          if (typeof data.storyVotes![ch.id] === 'number') {
            ch.votes = data.storyVotes![ch.id];
          }
        });
      }

      this.persist();
      this.emit();
    } catch {
      this.state.syncStatus = 'local';
      this.emit();
    }
  }

  public setScene(scene: SceneId, podNumber?: number): void {
    this.state.currentScene = scene;
    if (podNumber !== undefined) {
      this.state.activePodNumber = podNumber;
    }
    if (scene !== 'pod') {
      this.state.podViewMode = 'walk';
    }
    this.emit();
  }

  public setPodViewMode(mode: 'walk' | 'look'): void {
    this.state.podViewMode = mode;
    this.emit();
  }

  public setDrawer(drawer: DrawerType, inspectPod?: number): void {
    this.state.activeDrawer = drawer;
    if (inspectPod !== undefined) {
      this.state.selectedInspectPod = inspectPod;
    }
    this.emit();
  }

  public setModal(modal: 'games' | null): void {
    this.state.activeModal = modal;
    this.emit();
  }

  public toggleDayNight(): void {
    this.state.isDayMode = !this.state.isDayMode;
    this.persist();
    this.emit();
  }

  public toggleDeckLights(): void {
    this.state.deckLightsOn = !this.state.deckLightsOn;
    this.persist();
    this.emit();
  }

  public async claimPod(
    handleInput: string,
    displayNameInput: string,
    deckPreference: 'basic' | 'premium' | 'vip',
    privacy: 'public' | 'friends' | 'private',
    pinInput = ''
  ): Promise<{ ok: boolean; podNumber: number; synced: boolean; error?: string }> {
    const cleanHandle = handleInput.trim().startsWith('@')
      ? handleInput.trim()
      : `@${handleInput.trim() || 'resident.voyager'}`;
    const cleanName = displayNameInput.trim() || cleanHandle.replace('@', '');
    const cleanPin = pinInput.trim();

    try {
      const res = await fetch('/api/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'claim_pod',
          handle: cleanHandle,
          displayName: cleanName,
          deckPreference,
          privacy,
          pin: cleanPin,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          pod?: ResidentPodRecord;
          ownerToken?: string;
        };
        if (data.ok && data.pod && data.ownerToken) {
          this.state.syncStatus = 'live';
          this.state.playerHandle = cleanHandle;
          this.state.playerDisplayName = cleanName;
          this.state.claimedPodNumber = data.pod.podNumber;
          this.state.activePodNumber = data.pod.podNumber;
          this.state.ownedPodTokens[data.pod.podNumber] = data.ownerToken;
          this.state.pods = this.mergePodsByNumber(this.state.pods, [data.pod]);
          this.state.shipConfig.aboardCount = Math.max(
            this.state.shipConfig.aboardCount,
            112 + this.state.pods.filter((p) => p.podNumber >= 1001).length
          );
          this.persist();
          this.emit();
          return { ok: true, podNumber: data.pod.podNumber, synced: true };
        }
      }
    } catch {
      // Fall back to local persistence if offline or running in local Vite dev
    }

    // Local fallback: allocate unique pod number >= 1001 so existing pods are never overwritten
    const maxPodNum = Math.max(1000, ...this.state.pods.map((p) => p.podNumber));
    const podNum = this.state.claimedPodNumber && this.isPodOwner(this.state.claimedPodNumber)
      ? this.state.claimedPodNumber
      : maxPodNum + 1;

    this.state.playerHandle = cleanHandle;
    this.state.playerDisplayName = cleanName;
    this.state.claimedPodNumber = podNum;
    this.state.activePodNumber = podNum;
    if (!this.state.ownedPodTokens[podNum]) {
      this.state.ownedPodTokens[podNum] = `local-${Date.now()}`;
    }

    let existing = this.state.pods.find((p) => p.podNumber === podNum);
    if (!existing) {
      existing = {
        podNumber: podNum,
        deckId: 'vip',
        ownerHandle: cleanHandle,
        displayName: cleanName,
        roleBadge: `${deckPreference.toUpperCase()} Resident · Pod #${podNum}`,
        privacy,
        online: true,
        bio: `Personal Pod #${podNum} aboard Saviour`,
        wallColor: '#341d3b',
        stars: 1,
        items: [
          { itemId: 'bed-burgundy', gridX: -1, gridZ: -1, rotY: 0 },
          { itemId: 'desk-brass', gridX: 1, gridZ: -1, rotY: 0 },
          { itemId: 'lamp-amber', gridX: 1, gridZ: 1, rotY: 0 },
          { itemId: 'plant-fern', gridX: -1, gridZ: 1, rotY: 0 },
        ],
        guestbook: [
          {
            from: '@jettfunn',
            text: 'Boarding confirmed! Welcome to your personal pod aboard Saviour.',
            time: 'Just now',
          },
        ],
      };
      this.state.pods = this.mergePodsByNumber(this.state.pods, [existing]);
      this.state.shipConfig.aboardCount += 1;
    } else {
      existing.ownerHandle = cleanHandle;
      existing.displayName = cleanName;
      existing.privacy = privacy;
    }

    this.persist();
    this.emit();
    return { ok: true, podNumber: podNum, synced: false };
  }

  public updatePodDecor(
    podNumber: number,
    updater: (pod: ResidentPodRecord) => void
  ): boolean {
    if (!this.isPodOwner(podNumber)) {
      return false;
    }
    const pod = this.state.pods.find((p) => p.podNumber === podNumber);
    if (!pod) return false;
    updater(pod);
    this.persist();
    this.emit();

    const ownerToken = this.state.ownedPodTokens[podNumber];
    if (this.state.syncStatus === 'live' && ownerToken) {
      const existingTimer = this.podSyncTimers.get(podNumber);
      if (existingTimer) window.clearTimeout(existingTimer);
      this.state.isSavingPod = true;
      this.emit();

      const timer = window.setTimeout(() => {
        void this.pushPodUpdateToServer(podNumber, ownerToken);
      }, 280);
      this.podSyncTimers.set(podNumber, timer);
    }

    return true;
  }

  private async pushPodUpdateToServer(podNumber: number, ownerToken: string): Promise<void> {
    const pod = this.state.pods.find((p) => p.podNumber === podNumber);
    if (!pod) return;
    try {
      const res = await fetch('/api/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_pod',
          podNumber,
          ownerToken,
          wallColor: pod.wallColor,
          items: pod.items,
          bio: pod.bio,
          privacy: pod.privacy,
          displayName: pod.displayName,
          roleBadge: pod.roleBadge,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; pod?: ResidentPodRecord };
        if (data.ok && data.pod) {
          this.state.pods = this.mergePodsByNumber(this.state.pods, [data.pod]);
          this.persist();
        }
      }
    } catch {
      // Keep local edits safely persisted even on transient network blip
    } finally {
      this.state.isSavingPod = false;
      this.emit();
    }
  }

  public async unlockPodWithPin(
    podNumber: number,
    pin: string
  ): Promise<{ ok: boolean; error?: string }> {
    const cleanPin = pin.trim();
    if (!cleanPin) return { ok: false, error: 'Please enter the Owner PIN.' };

    try {
      const res = await fetch('/api/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'unlock_pod',
          podNumber,
          pin: cleanPin,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        ownerToken?: string;
        pod?: ResidentPodRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ownerToken) {
        return { ok: false, error: data.error || 'Incorrect Owner PIN.' };
      }
      this.state.ownedPodTokens[podNumber] = data.ownerToken;
      this.state.claimedPodNumber = podNumber;
      if (data.pod) {
        this.state.pods = this.mergePodsByNumber(this.state.pods, [data.pod]);
      }
      this.persist();
      this.emit();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach live server to verify PIN.' };
    }
  }

  public starPod(podNumber: number): void {
    const pod = this.state.pods.find((p) => p.podNumber === podNumber);
    if (!pod) return;
    pod.stars += 1;
    this.persist();
    this.emit();

    if (this.state.syncStatus === 'live') {
      void fetch('/api/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'star_pod', podNumber }),
      })
        .then((r) => r.json())
        .then((data: { ok?: boolean; stars?: number }) => {
          if (data.ok && typeof data.stars === 'number') {
            pod.stars = data.stars;
            this.persist();
            this.emit();
          }
        })
        .catch(() => {});
    }
  }

  public leavePresetMessage(podNumber: number, text: string): void {
    const pod = this.state.pods.find((p) => p.podNumber === podNumber);
    if (!pod) return;
    pod.guestbook.unshift({
      from: this.state.playerHandle,
      text,
      time: 'Just now',
    });
    pod.stars += 1;
    this.persist();
    this.emit();

    if (this.state.syncStatus === 'live') {
      void fetch('/api/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'guestbook',
          podNumber,
          from: this.state.playerHandle,
          text,
        }),
      })
        .then((r) => r.json())
        .then((data: { ok?: boolean; guestbook?: ResidentPodRecord['guestbook']; stars?: number }) => {
          if (data.ok && Array.isArray(data.guestbook)) {
            pod.guestbook = data.guestbook;
            if (typeof data.stars === 'number') pod.stars = data.stars;
            this.persist();
            this.emit();
          }
        })
        .catch(() => {});
    }
  }

  public addCredits(amount: number): void {
    this.state.freeCredits += amount;
    this.persist();
    this.emit();
  }

  public unlockCatalogItem(itemId: string, useCosmeticTokens = false): boolean {
    if (this.state.unlockedItems.includes(itemId)) return true;
    const item = DECOR_CATALOG.find((i) => i.id === itemId);
    if (!item) return false;
    if (useCosmeticTokens) {
      if (this.state.cosmeticTokens < item.costCosmeticTokens) return false;
      this.state.cosmeticTokens -= item.costCosmeticTokens;
    } else {
      if (this.state.freeCredits < item.costFreeCredits) return false;
      this.state.freeCredits -= item.costFreeCredits;
    }
    this.state.unlockedItems.push(itemId);
    this.persist();
    this.emit();
    return true;
  }

  public completeCrewTask(taskId: string, rewardCredits: number): boolean {
    if (this.state.completedTasks.includes(taskId)) return false;
    this.state.completedTasks.push(taskId);
    this.state.freeCredits += rewardCredits;
    this.persist();
    this.emit();
    return true;
  }

  public applyCrewRole(roleTitle: string): void {
    this.state.playerRoleTitle = roleTitle;
    if (this.state.claimedPodNumber && this.isPodOwner(this.state.claimedPodNumber)) {
      this.updatePodDecor(this.state.claimedPodNumber, (pod) => {
        pod.roleBadge = roleTitle;
      });
    } else {
      this.persist();
      this.emit();
    }
  }

  public castStoryVote(choiceId: string): void {
    if (this.state.votedChoiceId === choiceId) return;
    const prevChoiceId = this.state.votedChoiceId;
    const prev = this.state.storyChoices.find((c) => c.id === prevChoiceId);
    if (prev) prev.votes = Math.max(0, prev.votes - 1);
    const next = this.state.storyChoices.find((c) => c.id === choiceId);
    if (next) next.votes += 1;
    this.state.votedChoiceId = choiceId;
    this.persist();
    this.emit();

    if (this.state.syncStatus === 'live') {
      void fetch('/api/ship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'vote_story',
          choiceId,
          previousChoiceId: prevChoiceId,
        }),
      })
        .then((r) => r.json())
        .then((data: { ok?: boolean; storyVotes?: Record<string, number> }) => {
          if (data.ok && data.storyVotes) {
            this.state.storyChoices.forEach((ch) => {
              if (typeof data.storyVotes![ch.id] === 'number') {
                ch.votes = data.storyVotes![ch.id];
              }
            });
            this.persist();
            this.emit();
          }
        })
        .catch(() => {});
    }
  }

  public updateSettings(
    partial: Partial<
      Pick<
        GameState,
        | 'showNametags'
        | 'audioMuted'
        | 'isDayMode'
        | 'deckLightsOn'
        | 'reducedMotion'
        | 'lowDetailMode'
        | 'cameraSensitivity'
      >
    >
  ): void {
    Object.assign(this.state, partial);
    this.persist();
    this.emit();
  }

  public updateShipStatusConfig(partial: Partial<ShipStatusConfig>): void {
    Object.assign(this.state.shipConfig, partial);
    this.persist();
    this.emit();
  }
}

export const gameStore = new GameStore();
