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

  constructor() {
    this.state = this.loadState();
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

  private loadState(): GameState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this.getDefaultState();
      const parsed = JSON.parse(raw);
      return {
        ...this.getDefaultState(),
        ...parsed,
        pods: INITIAL_RESIDENT_PODS,
        activeDrawer: null,
        activeModal: null,
      };
    } catch {
      return this.getDefaultState();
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

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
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

  public claimPod(
    handleInput: string,
    displayNameInput: string,
    deckPreference: 'basic' | 'premium' | 'vip',
    privacy: 'public' | 'friends' | 'private'
  ): number {
    const cleanHandle = handleInput.trim().startsWith('@')
      ? handleInput.trim()
      : `@${handleInput.trim() || 'resident.voyager'}`;
    const cleanName = displayNameInput.trim() || cleanHandle.replace('@', '');

    let podNum = this.state.claimedPodNumber || 895;
    if (!this.state.claimedPodNumber) {
      this.state.shipConfig.aboardCount += 1;
    }

    this.state.playerHandle = cleanHandle;
    this.state.playerDisplayName = cleanName;
    this.state.claimedPodNumber = podNum;
    this.state.activePodNumber = podNum;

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
        stars: 5,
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
      this.state.pods.unshift(existing);
    } else {
      existing.ownerHandle = cleanHandle;
      existing.displayName = cleanName;
      existing.privacy = privacy;
    }

    this.persist();
    this.emit();
    return podNum;
  }

  public updatePodDecor(
    podNumber: number,
    updater: (pod: ResidentPodRecord) => void
  ): void {
    const pod = this.state.pods.find((p) => p.podNumber === podNumber);
    if (!pod) return;
    updater(pod);
    this.persist();
    this.emit();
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
    if (this.state.claimedPodNumber) {
      const pod = this.state.pods.find((p) => p.podNumber === this.state.claimedPodNumber);
      if (pod) pod.roleBadge = roleTitle;
    }
    this.persist();
    this.emit();
  }

  public castStoryVote(choiceId: string): void {
    if (this.state.votedChoiceId === choiceId) return;
    const prev = this.state.storyChoices.find((c) => c.id === this.state.votedChoiceId);
    if (prev) prev.votes = Math.max(0, prev.votes - 1);
    const next = this.state.storyChoices.find((c) => c.id === choiceId);
    if (next) next.votes += 1;
    this.state.votedChoiceId = choiceId;
    this.persist();
    this.emit();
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
