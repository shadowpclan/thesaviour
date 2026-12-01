import { CastCharacter, CORE_CAST_AND_RESIDENTS } from '../config/castRoster';
import { DECOR_CATALOG, FRIENDLY_PRESET_MESSAGES, POD_WALL_SWATCHES } from '../config/catalogData';
import { SceneId, SHIP_DECKS } from '../config/shipConfig';
import { audioManager } from '../engine/AudioManager';
import { InteractiveTarget, SceneManager } from '../engine/SceneManager';
import { SkillGamesController } from '../games/SkillGames';
import { CREW_ROLES, gameStore } from '../state/gameStore';

export class HudController {
  private rootEl: HTMLElement;
  private sceneManager: SceneManager;
  private skillGames: SkillGamesController;
  private focusedTarget: InteractiveTarget | null = null;
  private toastMessage: string | null = null;
  private toastTimer: number | null = null;
  private liftToastText: string | null = null;
  private crewTab: 'cast' | 'manifest' | 'story' | 'jobs' = 'cast';
  private manifestSearch = '';
  private podDirectorySearch = '';
  private tierFilter: 'ALL' | 'VIP' | 'Premium' | 'Basic' | 'Crew' = 'ALL';
  private selectedCharacterProfile: CastCharacter | null = null;

  constructor(rootEl: HTMLElement, sceneManager: SceneManager) {
    this.rootEl = rootEl;
    this.sceneManager = sceneManager;
    this.skillGames = new SkillGamesController((msg) => this.showToast(msg));

    gameStore.subscribe(() => {
      this.render();
    });
    this.render();
  }

  public setFocusedTarget(target: InteractiveTarget | null): void {
    this.focusedTarget = target;
    this.renderInteractPillOnly();
  }

  public openCharacterProfile(char: CastCharacter): void {
    audioManager.playUiTap();
    this.selectedCharacterProfile = char;
    this.crewTab = 'cast';
    gameStore.setDrawer('crew');
  }

  public showToast(msg: string): void {
    this.toastMessage = msg;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.render();
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = null;
      this.render();
    }, 3200);
  }

  public travelViaLift(targetDeckId: SceneId): void {
    const deck = SHIP_DECKS.find((d) => d.id === targetDeckId);
    audioManager.playLiftChime();
    this.liftToastText = deck
      ? `${deck.code} · ${deck.name} — ${deck.subtitle}`
      : 'Arriving at Deck';
    gameStore.setDrawer(null);
    gameStore.setScene(targetDeckId);

    window.setTimeout(() => {
      this.liftToastText = null;
      this.render();
    }, 1800);
  }

  private renderInteractPillOnly(): void {
    const existing = this.rootEl.querySelector('#interact-pill-mount');
    if (!existing) return;
    if (!this.focusedTarget) {
      existing.innerHTML = '';
      return;
    }
    existing.innerHTML = `
      <div class="interact-prompt-pill hud-interactive" id="active-interact-pill">
        <div>
          <span class="interact-prompt-label">${this.focusedTarget.label}</span>
          <span class="interact-prompt-sub">· ${this.focusedTarget.sublabel}</span>
        </div>
        <button class="interact-prompt-btn" id="trigger-interact-btn">
          Interact <span class="keycap-badge">E</span>
        </button>
      </div>
    `;
    existing.querySelector('#trigger-interact-btn')?.addEventListener('click', () => {
      this.sceneManager.triggerFocusedInteraction();
    });
  }

  public render(): void {
    const state = gameStore.getState();
    const currentDeck =
      SHIP_DECKS.find((d) => d.id === state.currentScene) || SHIP_DECKS[0];
    const activePod =
      state.pods.find((p) => p.podNumber === state.activePodNumber) || state.pods[0];

    const isExterior = state.currentScene === 'exterior';
    const isPod = state.currentScene === 'pod';
    const isPodLook = isPod && state.podViewMode === 'look';
    const showWalkControls = !isExterior && !isPodLook;

    const locTitle = isExterior
      ? state.shipConfig.shipName
      : isPod
      ? `${activePod.ownerHandle}`
      : currentDeck.name;
    const locSubtitle = isExterior
      ? 'Exterior · Drag to orbit · Scroll to approach'
      : isPod
      ? `Pod ${activePod.podNumber} · ${activePod.deckId.toUpperCase()} Deck`
      : currentDeck.subtitle;

    this.rootEl.innerHTML = `
      <!-- Top Bar Wrapper (Never overlaps on desktop or mobile!) -->
      <header class="hud-top-bar">
        <div class="location-cluster hud-interactive">
          <div class="location-card" id="top-location-card" title="Open Deck Lift & Orientation">
            <div class="location-compass-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
              </svg>
            </div>
            <div class="location-meta">
              <div class="location-title">${locTitle}</div>
              <div class="location-subtitle">${locSubtitle}</div>
            </div>
          </div>
          <div class="status-banner-pill">
            <span class="status-pulse"></span>
            <span>Day ${state.shipConfig.dayNumber} · ${state.shipConfig.daysUntilSail} days until sail · ${state.shipConfig.aboardCount}+ aboard${state.syncStatus === 'live' ? ' · Live Sync' : ''}</span>
          </div>
        </div>

        <!-- Top-Right HUD Cluster (Credits, LED Light Switch, Nametags Toggle, Mute, Help) -->
        <div class="hud-right hud-interactive">
          <div class="hud-right-row">
            <div class="wallet-pill" title="Free Resident Credits & Optional Cosmetic Balance">
              <div class="wallet-balance">
                <span class="wallet-coin">C</span>
                <span>${state.freeCredits}</span>
              </div>
              <button class="wallet-add-btn" id="hud-open-shop" title="Open Ship Outfitter">+</button>
            </div>

            <button class="utility-pill ${state.deckLightsOn ? 'active' : ''}" id="hud-toggle-lights" title="Switch Ship LED Lights On/Off (Shortcut: L)">
              💡 LED: ${state.deckLightsOn ? 'ON' : 'OFF'}
            </button>

            <button class="utility-pill ${state.showNametags ? 'active' : ''}" id="hud-toggle-tags" title="Toggle 3D @username Tags">
              Tags: ${state.showNametags ? 'ON' : 'OFF'}
            </button>

            <button class="icon-circle-btn ${!state.audioMuted ? 'active' : ''}" id="hud-toggle-mute" title="Mute / Unmute Ambience">
              ${state.audioMuted ? '🔇' : '🔊'}
            </button>

            <button class="icon-circle-btn ${state.activeDrawer === 'help' ? 'active' : ''}" id="hud-open-help" title="Controls, Settings & Story Config">
              ?
            </button>
          </div>

          ${
            isPod
              ? `
            <div class="segmented-toggle">
              <button class="segmented-btn ${state.podViewMode === 'look' ? 'active' : ''}" id="pod-mode-look">
                Look (Cutaway)
              </button>
              <button class="segmented-btn ${state.podViewMode === 'walk' ? 'active' : ''}" id="pod-mode-walk">
                Walk in
              </button>
            </div>
          `
              : ''
          }
        </div>
      </header>

      <!-- Exterior Hero Brief Overlay -->
      ${
        isExterior
          ? `
        <section class="exterior-brief hud-interactive">
          <div class="brief-eyebrow">
            <span class="status-pulse"></span>
            <span>SAVIOUR · OCEAN ARK VESSEL</span>
          </div>
          <h1 class="brief-headline">A home aboard <em>Saviour</em> before we sail.</h1>
          <p class="brief-copy">
            All 112+ named followers are aboard with assigned VIP Pods, Premium Luxury Lounge Seats, and Basic Deck Berths. Explore the ship in 3D as it prepares to sail across the night ocean.
          </p>
          <div class="brief-stats-grid">
            <div class="brief-stat-box">
              <div class="brief-stat-val">Day ${state.shipConfig.dayNumber}</div>
              <div class="brief-stat-lbl">${state.shipConfig.daysUntilSail} days to sail</div>
            </div>
            <div class="brief-stat-box">
              <div class="brief-stat-val">${state.shipConfig.aboardCount}+</div>
              <div class="brief-stat-lbl">Followers aboard</div>
            </div>
            <div class="brief-stat-box">
              <div class="brief-stat-val">250,000</div>
              <div class="brief-stat-lbl">Ark berth capacity</div>
            </div>
          </div>
          <div class="brief-actions">
            <button class="btn-gold" id="hero-board-btn">
              ${state.claimedPodNumber ? `Enter My Pod (#${state.claimedPodNumber})` : 'Board Saviour & Claim Pod'}
            </button>
            <button class="btn-glass" id="hero-explore-btn">
              Explore Concourse
            </button>
          </div>
          <div class="brief-cast-preview">
            <div class="avatar-stack">
              <div class="avatar-badge" title="@jettfunn">J</div>
              <div class="avatar-badge" title="@collin.etheridge">C</div>
              <div class="avatar-badge" title="@f3lix">F</div>
              <div class="avatar-badge" title="@jesus_dagoatt">G</div>
              <div class="avatar-badge" title="@makieruo">M</div>
            </div>
            <div class="brief-cast-text">Captain @jettfunn, @collin.etheridge & @f3lix at Top Control Room</div>
          </div>
        </section>
      `
          : ''
      }

      <!-- Pod Interior Decorator Dock -->
      ${isPod ? this.renderPodDecoratorDock() : ''}

      <!-- Center Reticle & Contextual Interaction Pill -->
      ${showWalkControls ? '<div class="center-reticle"></div>' : ''}
      <div id="interact-pill-mount"></div>

      <!-- On-Screen Movement D-Pad for Walkable Scenes -->
      ${
        showWalkControls
          ? `
        <div class="dpad-cluster hud-interactive">
          <button class="dpad-btn dpad-up" data-dpad="up" title="Move Forward (W)">▲</button>
          <button class="dpad-btn dpad-left" data-dpad="left" title="Strafe Left (A)">◀</button>
          <div class="dpad-center"></div>
          <button class="dpad-btn dpad-right" data-dpad="right" title="Strafe Right (D)">▶</button>
          <button class="dpad-btn dpad-down" data-dpad="down" title="Move Backward (S)">▼</button>
        </div>
      `
          : ''
      }

      <div class="camera-hint-label">
        ${
          isExterior
            ? 'DRAG TO ORBIT · SCROLL TO APPROACH · CLICK SHIP TO BOARD'
            : isPodLook
            ? 'DRAG TO ROTATE CUTAWAY · SCROLL TO ZOOM · CLICK FURNITURE TO ROTATE'
            : 'WASD / ARROWS TO WALK · DRAG TO LOOK · [E] INTERACT · [L] LIGHT SWITCH'
        }
      </div>

      <!-- Persistent 5-Destination Bottom Navigation Bar -->
      <nav class="game-nav hud-interactive">
        <button class="nav-item ${isPod || state.activeDrawer === 'boarding' ? 'active' : ''}" id="nav-my-pod">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>${isPod ? 'Step Out' : 'My Pod'}</span>
        </button>

        <button class="nav-item ${state.activeDrawer === 'lift' ? 'active' : ''}" id="nav-deck-lift">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="12" y1="2" x2="12" y2="22"/><polyline points="8 9 10 7 8 5"/><polyline points="16 15 14 17 16 19"/></svg>
          <span>Deck Lift</span>
        </button>

        <button class="nav-item ${state.activeModal === 'games' ? 'active' : ''}" id="nav-games">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="2"/></svg>
          <span>Games</span>
        </button>

        <button class="nav-item ${state.activeDrawer === 'shop' ? 'active' : ''}" id="nav-shop">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <span>Shop</span>
        </button>

        <button class="nav-item ${state.activeDrawer === 'crew' ? 'active' : ''}" id="nav-crew">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          <span>Crew</span>
        </button>
      </nav>

      <!-- Right-Aligned Slide-Over Glass Drawer -->
      ${state.activeDrawer ? this.renderActiveDrawer() : ''}

      <!-- Fullscreen Skill Games Modal -->
      <div id="games-modal-mount"></div>

      <!-- Lift Travel Overlay -->
      ${
        this.liftToastText
          ? `
        <div class="lift-travel-toast">
          <div class="drawer-eyebrow">CENTRAL DECK LIFT · IN TRANSIT</div>
          <div style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright);margin-top:4px;">
            ${this.liftToastText}
          </div>
        </div>
      `
          : ''
      }

      <!-- Feedback Toast -->
      ${this.toastMessage ? `<div class="ship-toast">${this.toastMessage}</div>` : ''}
    `;

    this.renderInteractPillOnly();

    if (state.activeModal === 'games') {
      const mount = this.rootEl.querySelector('#games-modal-mount') as HTMLElement;
      if (mount) this.skillGames.renderModal(mount);
    } else {
      this.skillGames.stopLoop();
    }

    this.bindHudEvents();
  }

  private renderPodDecoratorDock(): string {
    const state = gameStore.getState();
    const pod = state.pods.find((p) => p.podNumber === state.activePodNumber) || state.pods[0];
    const isOwner = gameStore.isPodOwner(pod.podNumber);
    const saveText = state.isSavingPod
      ? 'Saving...'
      : state.syncStatus === 'live'
      ? 'Synced ✓'
      : 'Saved Locally ✓';

    return `
      <aside class="decorator-dock hud-interactive">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <div class="section-label">VIP POD #${pod.podNumber} · ${pod.deckId.toUpperCase()} DECK</div>
            <div style="font-family:var(--font-display);font-size:18px;">${pod.ownerHandle}</div>
          </div>
          <button class="btn-glass" id="pod-step-out-corridor-btn" style="padding:6px 12px;font-size:11.5px;">
            Step Out to Corridor ⟶
          </button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:11.5px;color:var(--text-muted);">${pod.bio}</span>
          <span class="saved-badge">${isOwner ? saveText : 'Owner Protected 🔒'}</span>
        </div>

        ${
          isOwner
            ? `
          <div>
            <div class="section-label" style="margin-bottom:6px;">Wall Color Palette</div>
            <div class="swatch-row">
              ${POD_WALL_SWATCHES.map(
                (sw) => `
                <button class="color-swatch ${pod.wallColor === sw.hex ? 'active' : ''}"
                  data-wall-hex="${sw.hex}"
                  title="${sw.name}"
                  style="background:${sw.hex};"></button>
              `
              ).join('')}
            </div>
          </div>

          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span class="section-label">Place Catalog Furniture</span>
              <button class="drawer-tab" id="pod-undo-item" style="padding:3px 10px;font-size:11px;">Undo Last</button>
            </div>
            <div class="catalog-grid">
              ${DECOR_CATALOG.filter((item) => state.unlockedItems.includes(item.id))
                .map(
                  (item) => `
                <button class="catalog-item-btn" data-place-item="${item.id}">
                  <span class="catalog-item-title">+ ${item.name}</span>
                  <span class="catalog-item-meta">${item.category}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : `
          <div class="glass-section-card" style="padding:11px 12px;">
            <div class="section-label">Visiting ${pod.ownerHandle}'s Pod</div>
            <p style="font-size:11.5px;color:var(--text-muted);line-height:1.4;">
              Decor & walls are locked by the owner so visitors can never alter or undo this room.
            </p>
            <div style="display:flex;gap:8px;">
              <button class="btn-gold" id="visitor-star-pod-btn" style="padding:8px 10px;font-size:12px;">
                ★ Give Star (${pod.stars})
              </button>
              <button class="btn-glass" id="visitor-open-guestbook-btn" style="padding:8px 10px;font-size:12px;">
                Door Note
              </button>
            </div>
          </div>

          <div class="glass-section-card" style="padding:10px 12px;">
            <div class="section-label">Owner? Unlock Editing With PIN</div>
            <div style="display:flex;gap:6px;">
              <input class="field-input" id="visitor-unlock-pin-input" type="password" maxlength="12" placeholder="Enter Owner PIN" style="padding:7px 10px;font-size:12px;" />
              <button class="btn-glass" id="visitor-unlock-pod-btn" style="padding:7px 12px;font-size:12px;white-space:nowrap;">
                Unlock
              </button>
            </div>
          </div>
        `
        }
      </aside>
    `;
  }

  private renderActiveDrawer(): string {
    const state = gameStore.getState();

    if (state.activeDrawer === 'lift') {
      return `
        <aside class="side-drawer hud-interactive">
          <div class="drawer-header">
            <div>
              <div class="drawer-eyebrow">SAVIOUR · CENTRAL SHAFT</div>
              <div class="drawer-title">Deck Lift & Fast Navigation</div>
              <div class="drawer-subtitle">Select any deck, Top Command Room, The Galley Café, or VIP Pods.</div>
            </div>
            <button class="drawer-close-btn" id="drawer-close">✕</button>
          </div>
          <div class="drawer-body">
            ${
              state.claimedPodNumber
                ? `
              <button class="deck-destination-card" id="lift-go-mypod" style="border-color:var(--teal-accent);">
                <div class="deck-code-badge" style="color:var(--teal-accent);border-color:var(--teal-accent);">POD</div>
                <div class="deck-info">
                  <div class="deck-name">My Personal Pod (#${state.claimedPodNumber})</div>
                  <div class="deck-desc">${state.playerHandle} · Decorate & Relax</div>
                </div>
                <span class="deck-tag">HOME</span>
              </button>
            `
                : ''
            }
            ${SHIP_DECKS.map(
              (d) => `
              <button class="deck-destination-card ${state.currentScene === d.id ? 'current-deck' : ''}" data-lift-deck="${d.id}">
                <div class="deck-code-badge" style="border-color:${d.colorHex};color:${d.colorHex};">${d.code}</div>
                <div class="deck-info">
                  <div class="deck-name">${d.name}</div>
                  <div class="deck-desc">${d.description}</div>
                </div>
                <span class="deck-tag ${
                  d.accessTier === 'VIP' ? 'vip-tag' : d.accessTier === 'Restricted' ? 'restricted-tag' : ''
                }">${d.accessTier}</span>
              </button>
            `
            ).join('')}
          </div>
        </aside>
      `;
    }

    if (state.activeDrawer === 'boarding') {
      return `
        <aside class="side-drawer hud-interactive">
          <div class="drawer-header">
            <div>
              <div class="drawer-eyebrow">MAIN CONCOURSE · RECEPTION DESK</div>
              <div class="drawer-title">Claim Your Personal Pod</div>
              <div class="drawer-subtitle">Claim a personal berth or inspect the VIP pods on Deck 9.</div>
            </div>
            <button class="drawer-close-btn" id="drawer-close">✕</button>
          </div>
          <div class="drawer-body">
            <div class="glass-section-card">
              <label class="section-label">Chosen Game Handle</label>
              <input class="field-input" id="claim-handle-input" value="${state.playerHandle}" placeholder="@voyager.name" />

              <label class="section-label">Display Name</label>
              <input class="field-input" id="claim-name-input" value="${state.playerDisplayName}" placeholder="Voyager" />

              <label class="section-label">Deck Wing</label>
              <select class="field-select" id="claim-deck-select">
                <option value="vip">VIP Deck Corridor (Personal Art Deco Pod Suite)</option>
                <option value="premium">Premium Deck (Luxury Lounge Armchair + Side Table)</option>
                <option value="basic">Basic Deck (Assigned Passenger Berth Seat)</option>
              </select>

              <label class="section-label">Pod Door Privacy</label>
              <select class="field-select" id="claim-privacy-select">
                <option value="public">Public (Visitors can view & leave friendly notes)</option>
                <option value="friends">Friends-Only (Visitors knock to request entry)</option>
                <option value="private">Private Berth</option>
              </select>

              <label class="section-label">4-Digit Owner PIN (Protects Your Pod)</label>
              <input class="field-input" id="claim-pin-input" type="password" maxlength="12" placeholder="e.g. 1234 — prevents others from editing your room" />

              <button class="btn-gold" id="confirm-claim-pod-btn" style="margin-top:6px;">
                ${state.claimedPodNumber ? `Claim New Pod or Enter #${state.claimedPodNumber}` : 'Claim My Permanent Pod & Step Inside'}
              </button>
            </div>
          </div>
        </aside>
      `;
    }

    if (state.activeDrawer === 'pod_inspect') {
      const podNum = state.selectedInspectPod || 900;
      const pod = state.pods.find((p) => p.podNumber === podNum) || state.pods[0];
      return `
        <aside class="side-drawer hud-interactive">
          <div class="drawer-header">
            <div>
              <div class="drawer-eyebrow">VIP POD #${pod.podNumber} · ${pod.deckId.toUpperCase()} DECK</div>
              <div class="drawer-title">${pod.ownerHandle}</div>
              <div class="drawer-subtitle">${pod.displayName} · ${pod.roleBadge} · ★ ${pod.stars} Stars</div>
            </div>
            <button class="drawer-close-btn" id="drawer-close">✕</button>
          </div>
          <div class="drawer-body">
            <div class="glass-section-card">
              <div class="section-label">Resident Bio & Door Status</div>
              <p style="font-size:13.5px;line-height:1.5;color:var(--text-ivory);">"${pod.bio}"</p>
              <div style="font-size:12px;color:var(--teal-accent);font-weight:700;">
                Access: ${pod.privacy.toUpperCase()}
              </div>
              <div style="display:flex;gap:10px;margin-top:6px;">
                <button class="btn-gold" id="enter-inspected-pod-btn">
                  Step Inside Pod #${pod.podNumber}
                </button>
                <button class="btn-glass" id="inspect-star-pod-btn">
                  ★ ${pod.stars}
                </button>
              </div>
            </div>

            <div class="glass-section-card">
              <div class="section-label">Leave a Friendly Preset Message</div>
              <select class="field-select" id="preset-msg-select">
                ${FRIENDLY_PRESET_MESSAGES.map((m) => `<option value="${m}">${m}</option>`).join('')}
              </select>
              <button class="btn-glass" id="send-preset-msg-btn">Leave Note & ★ Star Pod</button>
            </div>

            <div class="glass-section-card">
              <div class="section-label">Door Guestbook (${pod.guestbook.length})</div>
              ${
                pod.guestbook.length === 0
                  ? '<div style="font-size:12px;color:var(--text-muted);">No messages yet. Be the first to say hello!</div>'
                  : pod.guestbook
                      .map(
                        (g) => `
                    <div style="padding:8px 10px;border-radius:10px;background:rgba(8,16,30,0.65);font-size:12px;">
                      <strong style="color:var(--gold-bright);">${g.from}</strong>
                      <span style="color:var(--text-muted);float:right;">${g.time}</span>
                      <div style="margin-top:3px;color:var(--text-ivory);">${g.text}</div>
                    </div>
                  `
                      )
                      .join('')
              }
            </div>
          </div>
        </aside>
      `;
    }

    if (state.activeDrawer === 'shop') {
      return `
        <aside class="side-drawer hud-interactive">
          <div class="drawer-header">
            <div>
              <div class="drawer-eyebrow">THE OUTFITTER · COSMETIC CATALOG</div>
              <div class="drawer-title">Pod Furniture & Decor</div>
              <div class="drawer-subtitle">Free-to-start model: clear pricing, zero paid random rewards, zero pay-to-win.</div>
            </div>
            <button class="drawer-close-btn" id="drawer-close">✕</button>
          </div>
          <div class="drawer-body">
            <div class="glass-section-card" style="flex-direction:row;justify-content:space-between;align-items:center;">
              <div>
                <div class="section-label">Earned Free Balance</div>
                <div style="font-size:20px;font-weight:800;color:var(--gold-bright);">${state.freeCredits} Credits</div>
              </div>
              <div style="text-align:right;">
                <div class="section-label">Optional Cosmetic Tokens</div>
                <div style="font-size:18px;font-weight:800;color:var(--teal-accent);">${state.cosmeticTokens} Tokens</div>
              </div>
            </div>

            ${DECOR_CATALOG.map((item) => {
              const owned = state.unlockedItems.includes(item.id);
              const isTokenItem = item.costCosmeticTokens > 0;
              return `
                <div class="resident-row">
                  <div style="flex:1;">
                    <div style="font-weight:700;font-size:14px;color:var(--text-ivory);">${item.name}</div>
                    <div style="font-size:11.5px;color:var(--gold-primary);margin-top:2px;">${item.category}</div>
                    <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">${item.description}</div>
                  </div>
                  <div>
                    ${
                      owned
                        ? `<span class="saved-badge">Unlocked ✓</span>`
                        : `<button class="btn-gold" data-buy-item="${item.id}" data-use-token="${isTokenItem}" style="padding:8px 13px;font-size:12px;">
                            ${isTokenItem ? `${item.costCosmeticTokens} Tokens` : `${item.costFreeCredits} Credits`}
                          </button>`
                    }
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </aside>
      `;
    }

    if (state.activeDrawer === 'help') {
      return `
        <aside class="side-drawer hud-interactive">
          <div class="drawer-header">
            <div>
              <div class="drawer-eyebrow">SHIP INTERFACE & ACCESSIBILITY</div>
              <div class="drawer-title">Controls, Lighting & Lore Config</div>
              <div class="drawer-subtitle">Toggle shipwide LED lights, camera sensitivity, or story numbers.</div>
            </div>
            <button class="drawer-close-btn" id="drawer-close">✕</button>
          </div>
          <div class="drawer-body">
            <div class="glass-section-card">
              <div class="section-label">Desktop & Mobile Controls</div>
              <div style="font-size:12.5px;color:var(--text-muted);line-height:1.6;">
                • <strong>Move</strong>: WASD, Arrow Keys, or On-Screen D-Pad<br/>
                • <strong>Look / Orbit</strong>: Drag with Mouse or Touch<br/>
                • <strong>Interact</strong>: Click any 3D Door, Seat, Switch, or Character, or press <strong>[E]</strong><br/>
                • <strong>LED Light Switch</strong>: Click the top-right <strong>💡 LED</strong> button, press <strong>[L]</strong>, or click the 3D Wall Switches on any deck!
              </div>
            </div>

            <div class="glass-section-card">
              <div class="section-label">Comfort & Performance</div>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                <span>Reduced Motion (Disables Ship Swell & NPC Walk)</span>
                <input type="checkbox" id="setting-reduced-motion" ${state.reducedMotion ? 'checked' : ''} />
              </label>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                <span>Low-Detail Mode (For Older Laptops & Phones)</span>
                <input type="checkbox" id="setting-low-detail" ${state.lowDetailMode ? 'checked' : ''} />
              </label>
              <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">
                <span>Camera Look Sensitivity (${state.cameraSensitivity.toFixed(1)}x)</span>
                <input type="range" id="setting-sensitivity" min="0.4" max="2.0" step="0.1" value="${state.cameraSensitivity}" />
              </label>
            </div>

            <div class="glass-section-card">
              <div class="section-label">Configurable Story Status Panel</div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                <div>
                  <div style="font-size:11px;color:var(--text-muted);">Day #</div>
                  <input class="field-input" type="number" id="cfg-day" value="${state.shipConfig.dayNumber}" />
                </div>
                <div>
                  <div style="font-size:11px;color:var(--text-muted);">Days to Sail</div>
                  <input class="field-input" type="number" id="cfg-sail" value="${state.shipConfig.daysUntilSail}" />
                </div>
                <div>
                  <div style="font-size:11px;color:var(--text-muted);">Aboard Count</div>
                  <input class="field-input" type="number" id="cfg-aboard" value="${state.shipConfig.aboardCount}" />
                </div>
              </div>
              <button class="btn-glass" id="save-ship-cfg-btn">Update Exterior Story Status</button>
            </div>
          </div>
        </aside>
      `;
    }

    return this.renderCrewDrawer();
  }

  private renderCrewDrawer(): string {
    const state = gameStore.getState();
    const q = this.manifestSearch.trim().toLowerCase();

    const uniqueRoster: CastCharacter[] = [];
    const seen = new Set<string>();
    CORE_CAST_AND_RESIDENTS.forEach((c) => {
      if (!seen.has(c.handle.toLowerCase())) {
        seen.add(c.handle.toLowerCase());
        uniqueRoster.push(c);
      }
    });

    const filteredChars = uniqueRoster.filter((c) => {
      const matchesTier = this.tierFilter === 'ALL' || c.tier === this.tierFilter;
      const matchesQuery =
        !q ||
        c.handle.toLowerCase().includes(q) ||
        c.roleTitle.toLowerCase().includes(q) ||
        (c.seatLabel || '').toLowerCase().includes(q);
      return matchesTier && matchesQuery;
    });

    return `
      <aside class="side-drawer hud-interactive">
        <div class="drawer-header">
          <div>
            <div class="drawer-eyebrow">SAVIOUR · 112+ BOARDED FOLLOWERS & CREW</div>
            <div class="drawer-title">Passenger Seats, VIP Pods & Cast</div>
            <div class="drawer-subtitle">Every follower has an assigned avatar, seat, or VIP pod aboard Saviour.</div>
          </div>
          <button class="drawer-close-btn" id="drawer-close">✕</button>
        </div>

        <div class="drawer-tabs">
          <button class="drawer-tab ${this.crewTab === 'cast' ? 'active' : ''}" data-crew-tab="cast">All Passengers (${uniqueRoster.length})</button>
          <button class="drawer-tab ${this.crewTab === 'manifest' ? 'active' : ''}" data-crew-tab="manifest">VIP Pods (${state.pods.length})</button>
          <button class="drawer-tab ${this.crewTab === 'story' ? 'active' : ''}" data-crew-tab="story">Story Vote</button>
          <button class="drawer-tab ${this.crewTab === 'jobs' ? 'active' : ''}" data-crew-tab="jobs">Crew Roles</button>
        </div>

        <div class="drawer-body">
          ${
            this.crewTab === 'cast'
              ? `
            <input class="field-input" id="manifest-search-input" value="${this.manifestSearch}" placeholder="Search any follower @handle or seat (e.g. @jettfunn, @f3lix, P-01, B-12)..." />
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${(['ALL', 'Crew', 'VIP', 'Premium', 'Basic'] as const)
                .map(
                  (t) => `
                <button class="drawer-tab ${this.tierFilter === t ? 'active' : ''}" data-tier-filter="${t}" style="padding:4px 10px;font-size:11px;">
                  ${t}
                </button>
              `
                )
                .join('')}
            </div>

            ${
              this.selectedCharacterProfile
                ? `
              <div class="glass-section-card" style="border-color:var(--gold-bright);">
                <div class="section-label">${this.selectedCharacterProfile.tier.toUpperCase()} · ${this.selectedCharacterProfile.roleTitle}</div>
                <div style="font-family:var(--font-display);font-size:21px;">${this.selectedCharacterProfile.handle}</div>
                <p style="font-size:13px;color:var(--text-ivory);line-height:1.5;">${this.selectedCharacterProfile.bio}</p>
                <div style="font-size:12px;color:var(--teal-accent);">${this.selectedCharacterProfile.statusLine}</div>
                <button class="btn-gold" data-jump-deck="${this.selectedCharacterProfile.deckId}" style="margin-top:6px;">
                  Visit on ${this.selectedCharacterProfile.deckId.toUpperCase()} Deck
                </button>
              </div>
            `
                : ''
            }

            ${filteredChars
              .map(
                (c) => `
              <div class="resident-row">
                <div class="resident-avatar">${c.handle.replace('@', '').charAt(0).toUpperCase()}</div>
                <div style="flex:1;">
                  <div style="font-weight:700;font-size:13.5px;color:var(--text-ivory);">${c.handle}</div>
                  <div style="font-size:11.5px;color:var(--gold-primary);">${c.roleTitle} · ${c.deckId.toUpperCase()}</div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${c.statusLine}</div>
                </div>
                <button class="btn-glass" data-meet-cast="${c.id}" style="padding:7px 11px;font-size:11.5px;">
                  Visit Deck
                </button>
              </div>
            `
              )
              .join('')}
          `
              : ''
          }

          ${
            this.crewTab === 'manifest'
              ? `
            <div class="glass-section-card">
              <div class="section-label">VIP & Resident Pods (Deck 9 · Permanent Sync)</div>
              <p style="font-size:12px;color:var(--text-muted);">
                Every claimed pod stays permanently aboard Saviour. Search by @handle or Pod #.
              </p>
            </div>
            <input class="field-input" id="pod-directory-search-input" value="${this.podDirectorySearch}" placeholder="Search pod by @handle or Pod # (e.g. 1001, @slumpzz415)..." />
            ${state.pods
              .filter((pod) => {
                const pq = this.podDirectorySearch.trim().toLowerCase();
                return (
                  !pq ||
                  pod.ownerHandle.toLowerCase().includes(pq) ||
                  String(pod.podNumber).includes(pq) ||
                  pod.displayName.toLowerCase().includes(pq)
                );
              })
              .map(
                (pod) => `
              <div class="resident-row">
                <div class="resident-avatar">${pod.ownerHandle.replace('@', '').charAt(0).toUpperCase()}</div>
                <div style="flex:1;">
                  <div style="font-weight:700;font-size:13.5px;color:var(--text-ivory);">${pod.ownerHandle}</div>
                  <div style="font-size:11.5px;color:var(--gold-primary);">Pod #${pod.podNumber} · ${pod.roleBadge} · ★ ${pod.stars}</div>
                </div>
                <button class="btn-glass" data-visit-pod="${pod.podNumber}" style="padding:7px 12px;font-size:12px;">
                  Enter Pod
                </button>
              </div>
            `
              )
              .join('')}
          `
              : ''
          }

          ${
            this.crewTab === 'story'
              ? `
            <div class="glass-section-card">
              <div class="section-label">Chapter 1 · Pre-Sail Community Decision</div>
              <p style="font-size:12.5px;color:var(--text-muted);line-height:1.5;">
                Vote on how Saviour allocates auxiliary power before departure.
              </p>
            </div>
            ${state.storyChoices
              .map(
                (ch) => `
              <div class="glass-section-card" style="border-color:${
                state.votedChoiceId === ch.id ? 'var(--teal-accent)' : 'var(--border-brass)'
              };">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div style="font-family:var(--font-display);font-size:17px;">${ch.title}</div>
                  <span class="saved-badge">${ch.votes} Votes</span>
                </div>
                <p style="font-size:12.5px;color:var(--text-muted);line-height:1.45;">${ch.description}</p>
                <button class="${state.votedChoiceId === ch.id ? 'btn-glass' : 'btn-gold'}" data-vote-id="${ch.id}">
                  ${state.votedChoiceId === ch.id ? '✓ Your Active Vote' : 'Cast Vote'}
                </button>
              </div>
            `
              )
              .join('')}
          `
              : ''
          }

          ${
            this.crewTab === 'jobs'
              ? `
            <div class="glass-section-card">
              <div class="section-label">Your Current Ship Role Badge</div>
              <div style="font-family:var(--font-display);font-size:19px;color:var(--gold-bright);">
                ${state.playerRoleTitle}
              </div>
            </div>
            ${CREW_ROLES.map(
              (role) => `
              <div class="glass-section-card">
                <div class="section-label">${role.department}</div>
                <div style="font-weight:700;font-size:15px;">${role.title}</div>
                <p style="font-size:12.5px;color:var(--text-muted);">${role.description}</p>
                <button class="btn-glass" data-apply-role="${role.title}">
                  ${state.playerRoleTitle === role.title ? '✓ Active Role' : 'Adopt Crew Role'}
                </button>
              </div>
            `
            ).join('')}
          `
              : ''
          }
        </div>
      </aside>
    `;
  }

  private bindHudEvents(): void {
    const state = gameStore.getState();

    this.rootEl.querySelector('#top-location-card')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer('lift');
    });

    this.rootEl.querySelector('#hud-open-shop')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer('shop');
    });

    this.rootEl.querySelector('#hud-toggle-lights')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.toggleDeckLights();
      this.showToast(gameStore.getState().deckLightsOn ? 'Shipwide LED Lighting: ON' : 'Shipwide LED Lighting: STANDBY');
    });

    this.rootEl.querySelector('#hud-toggle-tags')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.updateSettings({ showNametags: !state.showNametags });
    });

    this.rootEl.querySelector('#hud-toggle-mute')?.addEventListener('click', () => {
      gameStore.updateSettings({ audioMuted: !state.audioMuted });
      audioManager.syncMuteState();
    });

    this.rootEl.querySelector('#hud-open-help')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer(state.activeDrawer === 'help' ? null : 'help');
    });

    this.rootEl.querySelector('#pod-mode-look')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setPodViewMode('look');
    });
    this.rootEl.querySelector('#pod-mode-walk')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setPodViewMode('walk');
    });

    this.rootEl.querySelector('#pod-step-out-corridor-btn')?.addEventListener('click', () => {
      const pod = state.pods.find((p) => p.podNumber === state.activePodNumber) || state.pods[0];
      this.travelViaLift(pod.deckId);
    });

    this.rootEl.querySelector('#hero-board-btn')?.addEventListener('click', () => {
      audioManager.playConfirmTone();
      if (state.claimedPodNumber) {
        gameStore.setScene('pod', state.claimedPodNumber);
      } else {
        gameStore.setScene('concourse');
        gameStore.setDrawer('boarding');
      }
    });

    this.rootEl.querySelector('#hero-explore-btn')?.addEventListener('click', () => {
      audioManager.playUiTap();
      this.travelViaLift('concourse');
    });

    this.rootEl.querySelector('#nav-my-pod')?.addEventListener('click', () => {
      audioManager.playUiTap();
      if (state.currentScene === 'pod') {
        const pod = state.pods.find((p) => p.podNumber === state.activePodNumber) || state.pods[0];
        this.travelViaLift(pod.deckId);
        return;
      }
      if (state.claimedPodNumber) {
        gameStore.setDrawer(null);
        gameStore.setScene('pod', state.claimedPodNumber);
      } else {
        if (state.currentScene === 'exterior') {
          gameStore.setScene('concourse');
        }
        gameStore.setDrawer('boarding');
      }
    });

    this.rootEl.querySelector('#nav-deck-lift')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer(state.activeDrawer === 'lift' ? null : 'lift');
    });

    this.rootEl.querySelector('#nav-games')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer(null);
      gameStore.setModal(state.activeModal === 'games' ? null : 'games');
    });

    this.rootEl.querySelector('#nav-shop')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer(state.activeDrawer === 'shop' ? null : 'shop');
    });

    this.rootEl.querySelector('#nav-crew')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer(state.activeDrawer === 'crew' ? null : 'crew');
    });

    this.rootEl.querySelectorAll('[data-dpad]').forEach((btn) => {
      const dir = (btn as HTMLElement).dataset.dpad as 'up' | 'down' | 'left' | 'right';
      const start = () => {
        btn.classList.add('pressed');
        this.sceneManager.setDpadDirection(dir, true);
      };
      const end = () => {
        btn.classList.remove('pressed');
        this.sceneManager.setDpadDirection(dir, false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointerleave', end);
    });

    this.rootEl.querySelector('#drawer-close')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer(null);
    });

    this.rootEl.querySelector('#lift-go-mypod')?.addEventListener('click', () => {
      if (!state.claimedPodNumber) return;
      audioManager.playLiftChime();
      gameStore.setDrawer(null);
      gameStore.setScene('pod', state.claimedPodNumber);
    });

    this.rootEl.querySelectorAll('[data-lift-deck]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const deckId = (btn as HTMLElement).dataset.liftDeck as SceneId;
        this.travelViaLift(deckId);
      });
    });

    this.rootEl.querySelector('#confirm-claim-pod-btn')?.addEventListener('click', async (ev) => {
      const btn = ev.currentTarget as HTMLButtonElement;
      const handle = (this.rootEl.querySelector('#claim-handle-input') as HTMLInputElement)?.value || '@voyager';
      const name = (this.rootEl.querySelector('#claim-name-input') as HTMLInputElement)?.value || 'Voyager';
      const deck = ((this.rootEl.querySelector('#claim-deck-select') as HTMLSelectElement)?.value || 'vip') as
        | 'basic'
        | 'premium'
        | 'vip';
      const privacy = ((this.rootEl.querySelector('#claim-privacy-select') as HTMLSelectElement)?.value || 'public') as
        | 'public'
        | 'friends'
        | 'private';
      const pin = (this.rootEl.querySelector('#claim-pin-input') as HTMLInputElement)?.value || '';

      btn.disabled = true;
      btn.textContent = 'Claiming Permanent Pod...';

      const result = await gameStore.claimPod(handle, name, deck, privacy, pin);
      audioManager.playConfirmTone();
      gameStore.setDrawer(null);
      gameStore.setPodViewMode('look');
      gameStore.setScene('pod', result.podNumber);
      this.showToast(
        result.synced
          ? `Permanent Pod #${result.podNumber} synced for ${handle}!`
          : `Pod #${result.podNumber} claimed for ${handle}`
      );
    });

    this.rootEl.querySelector('#visitor-star-pod-btn')?.addEventListener('click', () => {
      audioManager.playConfirmTone();
      gameStore.starPod(state.activePodNumber);
      this.showToast(`Gave a ★ Star to Pod #${state.activePodNumber}!`);
    });

    this.rootEl.querySelector('#visitor-open-guestbook-btn')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.setDrawer('pod_inspect', state.activePodNumber);
    });

    this.rootEl.querySelector('#visitor-unlock-pod-btn')?.addEventListener('click', async () => {
      const pin = (this.rootEl.querySelector('#visitor-unlock-pin-input') as HTMLInputElement)?.value || '';
      const res = await gameStore.unlockPodWithPin(state.activePodNumber, pin);
      if (res.ok) {
        audioManager.playConfirmTone();
        this.sceneManager.loadScene('pod', true);
        this.showToast(`Pod #${state.activePodNumber} unlocked for editing!`);
      } else {
        audioManager.playUiTap();
        this.showToast(res.error || 'Incorrect Owner PIN.');
      }
    });

    this.rootEl.querySelector('#inspect-star-pod-btn')?.addEventListener('click', () => {
      const podNum = state.selectedInspectPod || 900;
      audioManager.playConfirmTone();
      gameStore.starPod(podNum);
      this.showToast(`Gave a ★ Star to Pod #${podNum}!`);
    });

    this.rootEl.querySelectorAll('[data-wall-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hex = (btn as HTMLElement).dataset.wallHex!;
        audioManager.playUiTap();
        gameStore.updatePodDecor(state.activePodNumber, (pod) => {
          pod.wallColor = hex;
        });
        this.sceneManager.loadScene('pod', true);
      });
    });

    this.rootEl.querySelectorAll('[data-place-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = (btn as HTMLElement).dataset.placeItem!;
        audioManager.playUiTap();
        gameStore.updatePodDecor(state.activePodNumber, (pod) => {
          const slots: [number, number][] = [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
            [0, 0],
            [0, -1],
            [-1, 0],
            [1, 0],
            [0, 1],
          ];
          const used = new Set(pod.items.map((i) => `${i.gridX},${i.gridZ}`));
          const freeSlot = slots.find(([gx, gz]) => !used.has(`${gx},${gz}`)) || [0, 0];
          pod.items.push({
            itemId,
            gridX: freeSlot[0],
            gridZ: freeSlot[1],
            rotY: 0,
          });
        });
        this.sceneManager.loadScene('pod', true);
      });
    });

    this.rootEl.querySelector('#pod-undo-item')?.addEventListener('click', () => {
      audioManager.playUiTap();
      gameStore.updatePodDecor(state.activePodNumber, (pod) => {
        pod.items.pop();
      });
      this.sceneManager.loadScene('pod', true);
    });

    this.rootEl.querySelector('#enter-inspected-pod-btn')?.addEventListener('click', () => {
      const podNum = state.selectedInspectPod || 900;
      audioManager.playConfirmTone();
      gameStore.setDrawer(null);
      gameStore.setScene('pod', podNum);
    });

    this.rootEl.querySelector('#send-preset-msg-btn')?.addEventListener('click', () => {
      const podNum = state.selectedInspectPod || 900;
      const msg = (this.rootEl.querySelector('#preset-msg-select') as HTMLSelectElement)?.value;
      if (msg) {
        audioManager.playConfirmTone();
        gameStore.leavePresetMessage(podNum, msg);
        this.showToast('Friendly message posted to door guestbook!');
      }
    });

    this.rootEl.querySelectorAll('[data-buy-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = (btn as HTMLElement).dataset.buyItem!;
        const useToken = (btn as HTMLElement).dataset.useToken === 'true';
        const ok = gameStore.unlockCatalogItem(itemId, useToken);
        if (ok) {
          audioManager.playConfirmTone();
          this.showToast('Decor item unlocked in your Pod Catalog!');
        } else {
          audioManager.playUiTap();
          this.showToast('Play a quick Skill Game to earn more free credits!');
        }
      });
    });

    this.rootEl.querySelectorAll('[data-crew-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.crewTab = (btn as HTMLElement).dataset.crewTab as 'cast' | 'manifest' | 'story' | 'jobs';
        audioManager.playUiTap();
        this.render();
      });
    });

    this.rootEl.querySelectorAll('[data-tier-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.tierFilter = (btn as HTMLElement).dataset.tierFilter as 'ALL' | 'VIP' | 'Premium' | 'Basic' | 'Crew';
        audioManager.playUiTap();
        this.render();
      });
    });

    const searchInput = this.rootEl.querySelector('#manifest-search-input') as HTMLInputElement | null;
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.manifestSearch = (e.target as HTMLInputElement).value;
        this.render();
        const refocused = this.rootEl.querySelector('#manifest-search-input') as HTMLInputElement | null;
        if (refocused) {
          refocused.focus();
          refocused.setSelectionRange(this.manifestSearch.length, this.manifestSearch.length);
        }
      });
    }

    const podSearchInput = this.rootEl.querySelector('#pod-directory-search-input') as HTMLInputElement | null;
    if (podSearchInput) {
      podSearchInput.addEventListener('input', (e) => {
        this.podDirectorySearch = (e.target as HTMLInputElement).value;
        this.render();
        const refocused = this.rootEl.querySelector('#pod-directory-search-input') as HTMLInputElement | null;
        if (refocused) {
          refocused.focus();
          refocused.setSelectionRange(this.podDirectorySearch.length, this.podDirectorySearch.length);
        }
      });
    }

    this.rootEl.querySelectorAll('[data-visit-pod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const podNum = Number((btn as HTMLElement).dataset.visitPod);
        audioManager.playConfirmTone();
        gameStore.setDrawer(null);
        gameStore.setScene('pod', podNum);
      });
    });

    this.rootEl.querySelectorAll('[data-meet-cast]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const castId = (btn as HTMLElement).dataset.meetCast!;
        const char = CORE_CAST_AND_RESIDENTS.find((c) => c.id === castId);
        if (char) {
          this.selectedCharacterProfile = char;
          this.travelViaLift(char.deckId);
        }
      });
    });

    this.rootEl.querySelectorAll('[data-jump-deck]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const deckId = (btn as HTMLElement).dataset.jumpDeck as SceneId;
        this.travelViaLift(deckId);
      });
    });

    this.rootEl.querySelectorAll('[data-vote-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const voteId = (btn as HTMLElement).dataset.voteId!;
        audioManager.playConfirmTone();
        gameStore.castStoryVote(voteId);
        this.showToast('Your community story vote has been recorded!');
      });
    });

    this.rootEl.querySelectorAll('[data-apply-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const title = (btn as HTMLElement).dataset.applyRole!;
        audioManager.playConfirmTone();
        gameStore.applyCrewRole(title);
        this.showToast(`Crew role updated to: ${title}`);
      });
    });

    this.rootEl.querySelector('#setting-reduced-motion')?.addEventListener('change', (e) => {
      gameStore.updateSettings({ reducedMotion: (e.target as HTMLInputElement).checked });
    });
    this.rootEl.querySelector('#setting-low-detail')?.addEventListener('change', (e) => {
      gameStore.updateSettings({ lowDetailMode: (e.target as HTMLInputElement).checked });
      this.sceneManager.syncQualitySettings();
    });
    this.rootEl.querySelector('#setting-sensitivity')?.addEventListener('input', (e) => {
      gameStore.updateSettings({ cameraSensitivity: Number((e.target as HTMLInputElement).value) });
    });
    this.rootEl.querySelector('#save-ship-cfg-btn')?.addEventListener('click', () => {
      const dayNumber = Number((this.rootEl.querySelector('#cfg-day') as HTMLInputElement)?.value || 3);
      const daysUntilSail = Number((this.rootEl.querySelector('#cfg-sail') as HTMLInputElement)?.value || 2);
      const aboardCount = Number((this.rootEl.querySelector('#cfg-aboard') as HTMLInputElement)?.value || 112);
      gameStore.updateShipStatusConfig({ dayNumber, daysUntilSail, aboardCount });
      audioManager.playConfirmTone();
      this.showToast(`Status updated: Day ${dayNumber} · ${daysUntilSail} days until sail · ${aboardCount}+ aboard`);
    });
  }
}
