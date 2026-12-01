import './ui/styles.css';
import { SceneManager } from './engine/SceneManager';
import { HudController } from './ui/HudController';

function bootstrapSaviourGame(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const nametagsEl = document.getElementById('nametags-layer') as HTMLElement | null;
  const hudRootEl = document.getElementById('hud-root') as HTMLElement | null;

  if (!canvas || !nametagsEl || !hudRootEl) {
    return;
  }

  try {
    let hudController: HudController | null = null;

    const sceneManager = new SceneManager(
      canvas,
      nametagsEl,
      (focusedTarget) => {
        hudController?.setFocusedTarget(focusedTarget);
      },
      (character) => {
        hudController?.openCharacterProfile(character);
      }
    );

    hudController = new HudController(hudRootEl, sceneManager);
  } catch (err) {
    // Recoverable error fallback UI if WebGL/3D fails (Section 11 requirement)
    hudRootEl.innerHTML = `
      <div class="exterior-brief hud-interactive" style="left:50%;top:50%;transform:translate(-50%,-50%);">
        <div class="brief-eyebrow">SAVIOUR · SYSTEM RECOVERY</div>
        <h2 class="brief-headline">3D Viewport Recovery Mode</h2>
        <p class="brief-copy">
          Your browser encountered a WebGL graphics context issue (${err instanceof Error ? err.message : '3D init error'}).
        </p>
        <button class="btn-gold" onclick="window.location.reload()">Reload Ship Interface</button>
      </div>
    `;
  }
}

bootstrapSaviourGame();
