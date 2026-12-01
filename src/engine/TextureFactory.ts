import * as THREE from 'three';

export class TextureFactory {
  /**
   * Creates a high-contrast brass/navy nameplate or ship sign texture using HTML5 Canvas.
   */
  public static createSignTexture(
    title: string,
    subtitle?: string,
    options?: {
      width?: number;
      height?: number;
      bgHex?: string;
      borderHex?: string;
      titleHex?: string;
      subHex?: string;
      fontSize?: number;
    }
  ): THREE.CanvasTexture {
    const width = options?.width ?? 512;
    const height = options?.height ?? 160;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = options?.bgHex ?? '#161124';
    ctx.fillRect(0, 0, width, height);

    // Double brass border
    ctx.strokeStyle = options?.borderHex ?? '#e5c787';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, width - 16, height - 16);
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, width - 32, height - 32);

    ctx.fillStyle = options?.titleHex ?? '#f6f2ea';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = options?.fontSize ?? (subtitle ? 36 : 48);
    ctx.font = `700 ${fontSize}px "Marcellus", Georgia, serif`;
    ctx.fillText(title, width / 2, subtitle ? height * 0.42 : height * 0.52);

    if (subtitle) {
      ctx.fillStyle = options?.subHex ?? '#e5c787';
      ctx.font = `600 ${Math.round(fontSize * 0.56)}px "Manrope", sans-serif`;
      ctx.fillText(subtitle, width / 2, height * 0.74);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Creates the exact livetheship.vip Art Deco purple/plum wallpaper with golden fan arches and brass molding.
   */
  public static createArtDecoWallTexture(
    bgHex = '#483454',
    wainscotHex = '#191426',
    goldHex = '#d8b266'
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Upper plum wall
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 370);

    // Lower dark wainscot
    ctx.fillStyle = wainscotHex;
    ctx.fillRect(0, 370, 512, 142);

    // Gold horizontal chair rail & top cornice
    ctx.fillStyle = goldHex;
    ctx.fillRect(0, 12, 512, 8);
    ctx.fillRect(0, 364, 512, 10);
    ctx.fillRect(0, 496, 512, 8);

    // Gold Art Deco framed panel
    ctx.strokeStyle = goldHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 38, 464, 306);

    // Gold Art Deco Fan Motifs along bottom of upper panel & middle
    const drawFan = (cx: number, cy: number, radius: number) => {
      ctx.strokeStyle = 'rgba(229, 199, 135, 0.55)';
      ctx.lineWidth = 2;
      for (const r of [radius, radius * 0.72, radius * 0.44]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, 0);
        ctx.stroke();
      }
      for (let a = Math.PI; a <= Math.PI * 2; a += Math.PI / 8) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
        ctx.stroke();
      }
    };

    for (const fx of [110, 256, 402]) {
      drawFan(fx, 190, 58);
      drawFan(fx, 344, 58);
    }

    // Dotted horizontal line
    ctx.strokeStyle = 'rgba(229, 199, 135, 0.45)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(28, 192);
    ctx.lineTo(484, 192);
    ctx.stroke();
    ctx.setLineDash([]);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(4, 1);
    return tex;
  }

  /**
   * Creates the exact livetheship.vip Checkered White & Slate Marble Floor Texture.
   */
  public static createCheckeredMarbleTexture(repeatX = 10, repeatY = 10): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // White marble tile
    ctx.fillStyle = '#e8e6e1';
    ctx.fillRect(0, 0, 256, 256);

    // Slate grey marble quadrants
    ctx.fillStyle = '#6f737d';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);

    // Subtle tile grout border
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 128, 128);
    ctx.strokeRect(128, 128, 128, 128);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  /**
   * Creates the exact livetheship.vip Deck 9 glowing ruby/purple runner carpet with curved golden-pink arcs.
   */
  public static createRunnerCarpetTexture(repeatY = 6): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Base burgundy-plum carpet
    ctx.fillStyle = '#5a233b';
    ctx.fillRect(0, 0, 256, 512);

    // Brass edge borders
    ctx.fillStyle = '#d8b266';
    ctx.fillRect(0, 0, 10, 512);
    ctx.fillRect(246, 0, 10, 512);

    // Glowing pink-gold sweeping parabolic arcs
    ctx.strokeStyle = '#ff6b8b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 0, 96, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(243, 216, 147, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(128, 256, 108, 0, Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, repeatY);
    return tex;
  }

  /**
   * Creates a Galley Menu Board texture matching livetheship.vip ("THE GALLEY · MENU / ARK BURGER 10 CR...").
   */
  public static createGalleyMenuTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 340;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#1e192b';
    ctx.fillRect(0, 0, 768, 340);

    ctx.strokeStyle = '#e5c787';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 748, 320);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 728, 300);

    ctx.fillStyle = '#f6f2ea';
    ctx.textAlign = 'center';
    ctx.font = '700 36px "Marcellus", Georgia, serif';
    ctx.fillText('T H E   G A L L E Y   ·   M E N U', 384, 68);

    ctx.strokeStyle = 'rgba(229, 199, 135, 0.45)';
    ctx.beginPath();
    ctx.moveTo(60, 95);
    ctx.lineTo(708, 95);
    ctx.stroke();

    ctx.font = '700 28px "Marcellus", serif';
    ctx.textAlign = 'left';
    ctx.fillText('ARK BURGER · 10 CR', 72, 152);
    ctx.fillText('STARLIGHT SODA · 5 CR', 72, 204);

    ctx.textAlign = 'right';
    ctx.fillText('NEBULA CAKE · 8 CR', 696, 152);
    ctx.fillText('COMET COFFEE · 4 CR', 696, 204);

    ctx.strokeStyle = 'rgba(229, 199, 135, 0.45)';
    ctx.beginPath();
    ctx.moveTo(60, 236);
    ctx.lineTo(708, 236);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3d893';
    ctx.font = '600 22px "Manrope", sans-serif';
    ctx.fillText('Tap the counter to order · Served to your table by Chef @makieruo', 384, 278);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Creates a dynamic Pod Door Plaque texture with Pod #, Deck, @username, and Status LED.
   */
  public static createPodDoorPlaque(
    podNumber: number,
    deckLabel: string,
    ownerHandle: string,
    privacy: 'public' | 'friends' | 'private'
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 140;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#261a2e';
    ctx.fillRect(0, 0, 384, 140);

    ctx.strokeStyle = '#d8b266';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 376, 132);

    ctx.fillStyle = '#f6f2ea';
    ctx.font = '700 36px "Marcellus", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ownerHandle, 180, 70);

    // Status indicator dot on right like livetheship.vip
    const ledColor =
      privacy === 'public' ? '#f6f2ea' : privacy === 'friends' ? '#f3d893' : '#e05a5a';
    ctx.beginPath();
    ctx.arc(348, 70, 12, 0, Math.PI * 2);
    ctx.fillStyle = ledColor;
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Creates the top serif Pod Number Plaque ("900", "899", etc.).
   */
  public static createPodNumberPlaque(podNumber: number | string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#2d1c33';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = '#d8b266';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 246, 118);

    ctx.fillStyle = '#f6f2ea';
    ctx.font = '700 58px "Marcellus", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(podNumber), 128, 66);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Creates the Main Concourse circular brass floor compass texture.
   */
  public static createCompassFloorTexture(): THREE.CanvasTexture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;

    ctx.fillStyle = '#1b162a';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#e5c787';
    for (const r of [240, 224, 180, 120, 48]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = r === 240 ? 6 : 2.5;
      ctx.stroke();
    }

    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const r1 = deg % 45 === 0 ? 120 : 185;
      const r2 = 222;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
      ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
      ctx.lineWidth = deg % 45 === 0 ? 4 : 1.5;
      ctx.strokeStyle = deg % 45 === 0 ? '#f3d893' : 'rgba(229,199,135,0.45)';
      ctx.stroke();
    }

    ctx.fillStyle = '#f3d893';
    ctx.font = '700 28px "Marcellus", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx, 46);
    ctx.fillText('S', cx, size - 46);
    ctx.fillText('E', size - 46, cy);
    ctx.fillText('W', 46, cy);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Creates an interactive Deck Directory / Broadcast Screen texture.
   */
  public static createBroadcastScreenTexture(
    headline: string,
    lines: string[],
    accentHex = '#4be3c2'
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 640, 360);
    grad.addColorStop(0, '#121b30');
    grad.addColorStop(1, '#1d2d4e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 360);

    ctx.strokeStyle = '#e5c787';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 624, 344);

    ctx.fillStyle = accentHex;
    ctx.font = '700 18px "Manrope", sans-serif';
    ctx.fillText('SAVIOUR · SHIPWIDE TELEMETRY & DISPATCH', 34, 48);

    ctx.fillStyle = '#f6f2ea';
    ctx.font = '700 32px "Marcellus", serif';
    ctx.fillText(headline, 34, 96);

    ctx.strokeStyle = 'rgba(229, 199, 135, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(34, 118);
    ctx.lineTo(606, 118);
    ctx.stroke();

    ctx.font = '600 21px "Manrope", sans-serif';
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#e5c787' : '#d5e0f2';
      ctx.fillText(line, 34, 162 + idx * 44);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}
