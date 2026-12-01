import { audioManager } from '../engine/AudioManager';
import { gameStore } from '../state/gameStore';

export type SkillGameId = 'tray_balance' | 'star_match' | 'crate_sort' | 'signal_repair';

export interface SkillGameSpec {
  id: SkillGameId;
  title: string;
  locationTag: string;
  rewardCredits: number;
  description: string;
}

export const SKILL_GAMES: SkillGameSpec[] = [
  {
    id: 'tray_balance',
    title: 'Galley Tray Balance',
    locationTag: 'The Galley · Chef @makieruo',
    rewardCredits: 45,
    description:
      'Keep the soup tray centered while walking a rolling corridor swell. Counter-steer left or right until you reach the Mess Hall table.',
  },
  {
    id: 'star_match',
    title: 'Navigation Star Match',
    locationTag: 'Bridge & Observatory · @collin.etheridge',
    rewardCredits: 50,
    description:
      'Memorize and trace the 4-star North Atlantic navigation constellation sequence in order.',
  },
  {
    id: 'crate_sort',
    title: 'Supply Crate Routing',
    locationTag: 'Cargo Hatch · @person__3578',
    rewardCredits: 40,
    description:
      'Route incoming stamped crates to Basic Galley, Medical Bay, or Bridge Storage before the hoist conveyor fills.',
  },
  {
    id: 'signal_repair',
    title: 'Corridor Lamp & Signal Tune',
    locationTag: 'Basic & Service Deck · Bulkhead 04',
    rewardCredits: 45,
    description:
      'Lock 3 oscillating power relays into the green brass band to stop the corridor fixture flicker.',
  },
];

export class SkillGamesController {
  private activeGame: SkillGameId = 'tray_balance';
  private rafId: number | null = null;
  private onRewardToast: (msg: string) => void;

  constructor(onRewardToast: (msg: string) => void) {
    this.onRewardToast = onRewardToast;
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public renderModal(container: HTMLElement): void {
    this.stopLoop();
    const currentSpec = SKILL_GAMES.find((g) => g.id === this.activeGame)!;

    container.innerHTML = `
      <div class="games-modal-backdrop hud-interactive" id="games-backdrop">
        <div class="games-modal">
          <div class="drawer-header">
            <div>
              <div class="drawer-eyebrow">SAVIOUR · DETERMINISTIC SKILL ACTIVITIES</div>
              <div class="drawer-title">Ship Skill Games & Crew Tasks</div>
              <div class="drawer-subtitle">Quick, replayable ship duties that award free decor credits. Zero random gacha.</div>
            </div>
            <button class="drawer-close-btn" id="close-games-modal" title="Close Games">✕</button>
          </div>

          <div class="drawer-tabs" id="game-tabs">
            ${SKILL_GAMES.map(
              (g) => `
              <button class="drawer-tab ${g.id === this.activeGame ? 'active' : ''}" data-game="${g.id}">
                ${g.title} (+${g.rewardCredits})
              </button>
            `
            ).join('')}
          </div>

          <div class="drawer-body">
            <div class="glass-section-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div>
                  <div class="section-label">${currentSpec.locationTag}</div>
                  <div style="font-family:var(--font-display);font-size:20px;margin-top:2px;">${currentSpec.title}</div>
                </div>
                <div class="saved-badge">+${currentSpec.rewardCredits} Free Credits</div>
              </div>
              <p style="font-size:13px;color:var(--text-muted);line-height:1.5;">${currentSpec.description}</p>
            </div>

            <div class="game-stage-box" id="skill-game-stage"></div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#close-games-modal')?.addEventListener('click', () => {
      this.stopLoop();
      audioManager.playUiTap();
      gameStore.setModal(null);
    });

    container.querySelectorAll('[data-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = (btn as HTMLElement).dataset.game as SkillGameId;
        this.activeGame = nextId;
        audioManager.playUiTap();
        this.renderModal(container);
      });
    });

    const stage = container.querySelector('#skill-game-stage') as HTMLElement;
    if (this.activeGame === 'tray_balance') {
      this.mountTrayBalanceGame(stage, currentSpec.rewardCredits);
    } else if (this.activeGame === 'star_match') {
      this.mountStarMatchGame(stage, currentSpec.rewardCredits);
    } else if (this.activeGame === 'crate_sort') {
      this.mountCrateSortGame(stage, currentSpec.rewardCredits);
    } else {
      this.mountSignalRepairGame(stage, currentSpec.rewardCredits);
    }
  }

  /**
   * 1. Deterministic Corridor Tray Balance Game
   */
  private mountTrayBalanceGame(stage: HTMLElement, reward: number): void {
    let tilt = 0;
    let progress = 0;
    let t = 0;
    let completed = false;

    stage.innerHTML = `
      <div style="font-size:12px;color:var(--gold-primary);font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">
        Corridor Distance: <span id="tray-pct">0%</span>
      </div>
      <div style="width:100%;max-width:440px;height:36px;border-radius:999px;background:#091426;border:1px solid var(--border-brass);position:relative;overflow:hidden;">
        <div style="position:absolute;left:35%;width:30%;top:0;bottom:0;background:rgba(75,227,194,0.16);border-left:1px dashed #4be3c2;border-right:1px dashed #4be3c2;"></div>
        <div id="tray-marker" style="position:absolute;top:5px;width:26px;height:24px;border-radius:999px;background:linear-gradient(135deg,#f3d893,#c99d4e);left:50%;transform:translateX(-50%);"></div>
      </div>
      <div style="display:flex;gap:12px;margin-top:6px;">
        <button class="btn-glass" id="steer-left">⟵ Tilt Port (Left)</button>
        <button class="btn-glass" id="steer-right">Tilt Starboard (Right) ⟶</button>
      </div>
      <div id="tray-status" style="font-size:12.5px;color:var(--text-muted);">Keep the golden tray marker inside the teal safe zone!</div>
    `;

    const marker = stage.querySelector('#tray-marker') as HTMLElement;
    const pctEl = stage.querySelector('#tray-pct') as HTMLElement;
    const statusEl = stage.querySelector('#tray-status') as HTMLElement;

    stage.querySelector('#steer-left')?.addEventListener('click', () => {
      tilt -= 0.24;
      audioManager.playUiTap();
    });
    stage.querySelector('#steer-right')?.addEventListener('click', () => {
      tilt += 0.24;
      audioManager.playUiTap();
    });

    const step = () => {
      if (completed) return;
      t += 0.025;
      // Deterministic ship roll wave
      const shipRoll = Math.sin(t * 1.9) * 0.014 + Math.cos(t * 3.1) * 0.009;
      tilt = Math.max(-1, Math.min(1, tilt + shipRoll));

      const leftPct = 50 + tilt * 42;
      marker.style.left = `${leftPct}%`;

      if (Math.abs(tilt) < 0.45) {
        progress = Math.min(100, progress + 0.48);
        statusEl.textContent = 'Steady stride! Tray balanced across the corridor.';
        statusEl.style.color = '#4be3c2';
      } else {
        progress = Math.max(0, progress - 0.35);
        statusEl.textContent = 'Careful! The ocean swell is tipping the tray!';
        statusEl.style.color = '#f3d893';
      }

      pctEl.textContent = `${Math.floor(progress)}%`;

      if (progress >= 100) {
        completed = true;
        audioManager.playConfirmTone();
        gameStore.addCredits(reward);
        gameStore.completeCrewTask('task-tray', 0);
        this.onRewardToast(`Galley Tray Delivered! Earned +${reward} Free Credits`);
        statusEl.innerHTML = `<strong style="color:#4be3c2;">Tray Delivered to Mess Hall! +${reward} Credits Awarded.</strong>`;
        return;
      }
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  /**
   * 2. Deterministic Navigation Star Match Game
   */
  private mountStarMatchGame(stage: HTMLElement, reward: number): void {
    const sequence = [1, 4, 2, 5]; // Fixed deterministic North Atlantic constellation order
    let stepIndex = 0;

    const starNames = [
      '1 · Polaris North',
      '2 · Vega Beacon',
      '3 · Altair Drift',
      '4 · Deneb Crest',
      '5 · Sirius Anchor',
      '6 · Orion Bow',
    ];

    const renderStars = (message: string) => {
      stage.innerHTML = `
        <div style="font-size:12px;color:var(--gold-primary);font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
          Target Sequence: <span style="color:var(--teal-accent);">Star 1 → Star 4 → Star 2 → Star 5</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%;max-width:480px;">
          ${starNames
            .map((name, idx) => {
              const starNum = idx + 1;
              const isMatched = sequence.slice(0, stepIndex).includes(starNum);
              return `
                <button class="btn-glass" data-star="${starNum}" style="padding:14px 10px;border-color:${
                isMatched ? '#4be3c2' : 'var(--border-brass)'
              };color:${isMatched ? '#4be3c2' : 'var(--text-ivory)'};">
                  ✦ ${name}
                </button>
              `;
            })
            .join('')}
        </div>
        <div style="font-size:13px;color:var(--text-muted);">${message}</div>
      `;

      stage.querySelectorAll('[data-star]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number((btn as HTMLElement).dataset.star);
          if (picked === sequence[stepIndex]) {
            stepIndex++;
            audioManager.playUiTap();
            if (stepIndex === sequence.length) {
              audioManager.playConfirmTone();
              gameStore.addCredits(reward);
              this.onRewardToast(`Constellation Aligned! Earned +${reward} Free Credits`);
              renderStars(`Constellation Locked! +${reward} Free Credits Added.`);
            } else {
              renderStars(`Star ${picked} locked (${stepIndex}/${sequence.length}). Select next star in sequence.`);
            }
          } else {
            stepIndex = 0;
            audioManager.playUiTap();
            renderStars('Sequence reset — follow Star 1 → Star 4 → Star 2 → Star 5.');
          }
        });
      });
    };

    renderStars('Click the 4 navigation stars in the exact celestial order above.');
  }

  /**
   * 3. Deterministic Supply Crate Sorting Game
   */
  private mountCrateSortGame(stage: HTMLElement, reward: number): void {
    const crates = [
      { code: 'CRATE #A-12 · WARM BROTH & FLOUR', bin: 'Galley' },
      { code: 'CRATE #B-07 · SEXTANT & RADAR TUBES', bin: 'Bridge' },
      { code: 'CRATE #C-19 · FRESH LINENS & LAMPS', bin: 'Pods' },
      { code: 'CRATE #A-24 · TEA & ROAST COFFEE', bin: 'Galley' },
    ];
    let index = 0;

    const renderCrate = (feedback: string) => {
      if (index >= crates.length) {
        stage.innerHTML = `
          <div style="font-family:var(--font-display);font-size:22px;color:var(--teal-accent);">
            All 4 Supply Crates Routed!
          </div>
          <p style="font-size:13px;color:var(--text-muted);">@person__3578 confirmed receipt. +${reward} Free Credits added to your balance.</p>
          <button class="btn-gold" id="replay-crates" style="max-width:220px;">Sort Another Batch</button>
        `;
        stage.querySelector('#replay-crates')?.addEventListener('click', () => {
          index = 0;
          renderCrate('Route each crate to its matching ship department.');
        });
        return;
      }

      const current = crates[index];
      stage.innerHTML = `
        <div style="font-size:11.5px;color:var(--gold-primary);font-weight:700;letter-spacing:0.12em;">
          CRATE ${index + 1} OF ${crates.length}
        </div>
        <div style="padding:16px 22px;border-radius:14px;background:rgba(229,199,135,0.12);border:1px solid var(--gold-primary);font-family:var(--font-display);font-size:18px;">
          ${current.code}
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
          <button class="btn-glass" data-bin="Galley">Route to The Galley</button>
          <button class="btn-glass" data-bin="Bridge">Route to Command Bridge</button>
          <button class="btn-glass" data-bin="Pods">Route to Resident Pods</button>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);">${feedback}</div>
      `;

      stage.querySelectorAll('[data-bin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const chosen = (btn as HTMLElement).dataset.bin;
          if (chosen === current.bin) {
            index++;
            audioManager.playUiTap();
            if (index >= crates.length) {
              audioManager.playConfirmTone();
              gameStore.addCredits(reward);
              this.onRewardToast(`All Crates Routed! Earned +${reward} Free Credits`);
            }
            renderCrate('Correct chute! Next crate hoisted.');
          } else {
            audioManager.playUiTap();
            renderCrate(`Check the manifest stencil — that crate belongs in ${current.bin}.`);
          }
        });
      });
    };

    renderCrate('Route each crate to its matching ship department.');
  }

  /**
   * 4. Deterministic Corridor Lamp & Signal Repair Timing Game
   */
  private mountSignalRepairGame(stage: HTMLElement, reward: number): void {
    let locks = 0;
    let phase = 0;

    stage.innerHTML = `
      <div style="font-size:12px;color:var(--gold-primary);font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">
        Relays Synchronized: <span id="relay-count">0 / 3</span>
      </div>
      <div style="width:100%;max-width:420px;height:34px;border-radius:999px;background:#081325;border:1px solid var(--border-brass);position:relative;overflow:hidden;">
        <div style="position:absolute;left:40%;width:20%;top:0;bottom:0;background:rgba(75,227,194,0.22);border-left:2px solid #4be3c2;border-right:2px solid #4be3c2;"></div>
        <div id="relay-needle" style="position:absolute;top:3px;width:14px;height:26px;border-radius:999px;background:#f3d893;left:50%;"></div>
      </div>
      <button class="btn-gold" id="lock-relay-btn" style="max-width:240px;">Lock Signal Relay</button>
      <div id="relay-msg" style="font-size:12.5px;color:var(--text-muted);">Click "Lock Signal Relay" when the gold needle crosses the teal center band.</div>
    `;

    const needle = stage.querySelector('#relay-needle') as HTMLElement;
    const countEl = stage.querySelector('#relay-count') as HTMLElement;
    const msgEl = stage.querySelector('#relay-msg') as HTMLElement;

    const tick = () => {
      if (locks >= 3) return;
      phase += 0.045;
      const pct = 50 + Math.sin(phase) * 44;
      needle.style.left = `calc(${pct}% - 7px)`;
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);

    stage.querySelector('#lock-relay-btn')?.addEventListener('click', () => {
      if (locks >= 3) return;
      const pct = 50 + Math.sin(phase) * 44;
      if (pct >= 38 && pct <= 62) {
        locks++;
        countEl.textContent = `${locks} / 3`;
        audioManager.playUiTap();
        if (locks >= 3) {
          this.stopLoop();
          audioManager.playConfirmTone();
          gameStore.addCredits(reward);
          gameStore.completeCrewTask('task-lamp', 0);
          this.onRewardToast(`Corridor Fixtures Stabilized! Earned +${reward} Free Credits`);
          msgEl.innerHTML = `<strong style="color:#4be3c2;">All 3 Relays Synchronized! +${reward} Free Credits Awarded.</strong>`;
        } else {
          msgEl.textContent = `Relay ${locks} locked! Lock the next relay.`;
        }
      } else {
        audioManager.playUiTap();
        msgEl.textContent = 'Missed the synchronization window — wait for the center band.';
      }
    });
  }
}
