import * as THREE from 'three';

function applyTextureDefaults(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 8,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural worn Indian asphalt road with crisp white edges & dashed yellow/white center line. */
export function createRoadTexture(repeatY = 14, anisotropy = 8): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3b3c3e';
  ctx.fillRect(0, 0, w, h);

  const track = ctx.createLinearGradient(0, 0, w, 0);
  track.addColorStop(0.0, 'rgba(20,20,22,0.28)');
  track.addColorStop(0.18, 'rgba(22,22,24,0.06)');
  track.addColorStop(0.28, 'rgba(18,18,20,0.22)');
  track.addColorStop(0.45, 'rgba(65,64,62,0.08)');
  track.addColorStop(0.55, 'rgba(65,64,62,0.08)');
  track.addColorStop(0.72, 'rgba(18,18,20,0.22)');
  track.addColorStop(0.84, 'rgba(22,22,24,0.06)');
  track.addColorStop(1.0, 'rgba(20,20,22,0.28)');
  ctx.fillStyle = track;
  ctx.fillRect(0, 0, w, h);

  const dustL = ctx.createLinearGradient(0, 0, 56, 0);
  dustL.addColorStop(0, 'rgba(166,142,108,0.42)');
  dustL.addColorStop(1, 'rgba(166,142,108,0)');
  ctx.fillStyle = dustL;
  ctx.fillRect(0, 0, 56, h);

  const dustR = ctx.createLinearGradient(w - 56, 0, w, 0);
  dustR.addColorStop(0, 'rgba(166,142,108,0)');
  dustR.addColorStop(1, 'rgba(166,142,108,0.42)');
  ctx.fillStyle = dustR;
  ctx.fillRect(w - 56, 0, 56, h);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = 42 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgba(${v},${v},${v - 2},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#e8e4d9';
  ctx.fillRect(28, 0, 9, h);
  ctx.fillRect(w - 37, 0, 9, h);

  ctx.fillStyle = '#eab308';
  const dashCount = 2;
  const dashH = h / dashCount;
  for (let i = 0; i < dashCount; i++) {
    ctx.fillRect(w / 2 - 5, i * dashH + 34, 10, dashH * 0.56);
  }

  return applyTextureDefaults(canvas, 1, repeatY, anisotropy);
}

/** Procedural asphalt intersection box (clean worn asphalt without center stripes). */
export function createAsphaltPlainTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b3c3e';
  ctx.fillRect(0, 0, s, s);
  let seed = 7731;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const v = 45 + Math.floor(rand() * 38);
    ctx.fillStyle = `rgba(${v},${v},${v - 2},0.3)`;
    ctx.fillRect(rand() * s, rand() * s, 2, 2);
  }
  return applyTextureDefaults(canvas, 1, 1, anisotropy);
}

/** Procedural tiled concrete sidewalk paving typical of MP civic roads. */
export function createSidewalkTexture(repeatX = 4, repeatY = 4, anisotropy = 8): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#bfb4a0';
  ctx.fillRect(0, 0, s, s);

  const tiles = 4;
  const step = s / tiles;
  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const shade = 178 + Math.floor((rand() - 0.5) * 22);
      ctx.fillStyle = `rgb(${shade + 12},${shade + 4},${shade - 10})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }

  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(90,78,64,0.16)' : 'rgba(235,226,210,0.18)';
    ctx.fillRect(rand() * s, rand() * s, 2, 2);
  }

  return applyTextureDefaults(canvas, repeatX, repeatY, anisotropy);
}

/** Yellow and black painted Indian road curb stripes. */
export function createCurbTexture(repeatX = 12, anisotropy = 8): THREE.CanvasTexture {
  const w = 128;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5a91a';
  ctx.fillRect(0, 0, w / 2, h);
  ctx.fillStyle = '#242423';
  ctx.fillRect(w / 2, 0, w / 2, h);

  return applyTextureDefaults(canvas, repeatX, 1, anisotropy);
}

/** Warm sun-baked dusty ground / grass earth texture extending outward. */
export function createGroundTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#999272';
  ctx.fillRect(0, 0, s, s);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3200; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const w = 2 + rand() * 5;
    const h = 2 + rand() * 5;
    ctx.fillStyle =
      rand() > 0.45 ? 'rgba(126,134,88,0.28)' : 'rgba(166,144,104,0.32)';
    ctx.fillRect(x, y, w, h);
  }

  return applyTextureDefaults(canvas, 50, 50, anisotropy);
}

/** Subtle weathered plaster texture for boundary walls. */
export function createPlasterWallTexture(baseColor: string): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, s, s);

  const grad = ctx.createLinearGradient(0, s, 0, 0);
  grad.addColorStop(0, 'rgba(92,74,52,0.26)');
  grad.addColorStop(0.28, 'rgba(92,74,52,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < s; y += 22) {
    ctx.fillRect(0, y, s, 1);
  }
  return applyTextureDefaults(canvas, 3, 1, 4);
}

/** Striped cloth awning texture for corner market shops. */
export function createStripedAwningTexture(colorA: string, colorB = '#f8f4ea'): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < w; x += 32) {
    ctx.fillStyle = colorA;
    ctx.fillRect(x, 0, 16, h);
    ctx.fillStyle = colorB;
    ctx.fillRect(x + 16, 0, 16, h);
  }
  return applyTextureDefaults(canvas, 3, 1, 4);
}

/** Corrugated rolling steel shutter for Indian ground-floor shops. */
export function createShutterTexture(baseColor: string, anisotropy = 4): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(0, y + 5, w, 3);
  }

  ctx.fillStyle = 'rgba(15,15,15,0.45)';
  ctx.fillRect(w * 0.38, h - 18, w * 0.24, 6);

  return applyTextureDefaults(canvas, 1, 1, anisotropy);
}

/** Colorful Indian shop signboard or residential nameplate texture. */
export function createShopSignTexture(
  name: string,
  subtitle: string,
  bgColor: string,
  textColor: string,
  variant: 'classic' | 'bold' | 'framed',
  anisotropy = 8,
): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  if (variant === 'framed') {
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  } else if (variant === 'bold') {
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
  } else {
    ctx.fillStyle = textColor;
    ctx.fillRect(0, 0, w, 5);
    ctx.fillRect(0, h - 5, w, 5);
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Barlow Condensed", sans-serif';
  ctx.fillText(name, w / 2, 50, w - 36);

  ctx.fillStyle = textColor;
  ctx.globalAlpha = 0.88;
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, w / 2, 92, w - 42);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Green/white Indian overhead directional highway gantry signboard. */
export function createHighwayGantryTexture(anisotropy = 8): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f6a3f';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.fillStyle = 'rgba(248,250,252,0.55)';
  ctx.fillRect(340, 32, 3, h - 64);
  ctx.fillRect(684, 32, 3, h - 64);

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 44px "Barlow Condensed", sans-serif';
  ctx.fillText('BHEDAGHAT', 178, 92);
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('←  NAPIER TOWN', 178, 152);

  ctx.font = 'bold 46px "Barlow Condensed", sans-serif';
  ctx.fillText('CIVIL LINES', 512, 82);
  ctx.fillStyle = '#fde047';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('↑  RANI DURGAVATI CHOWK', 512, 134);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('JABALPUR · M.P.', 512, 180);

  ctx.font = 'bold 44px "Barlow Condensed", sans-serif';
  ctx.fillText('CIVIC CENTRE', 846, 92);
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MARKET  →', 846, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Indian painted yellow-and-white kilometre milestone texture. */
export function createMilestoneTexture(label: string): THREE.CanvasTexture {
  const w = 128;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, w, 66);
  ctx.fillStyle = '#f1f0ea';
  ctx.fillRect(0, 66, w, h - 66);

  ctx.fillStyle = '#1f2937';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Barlow Condensed", sans-serif';
  ctx.fillText('NH-30', w / 2, 42);

  ctx.font = 'bold 20px "Barlow Condensed", sans-serif';
  ctx.fillText(label, w / 2, 108);
  ctx.font = 'bold 34px "IBM Plex Mono", monospace';
  ctx.fillText(label === 'BHEDAGHAT' ? '22' : '0', w / 2, 148);
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KM', w / 2, 170);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Yellow & black striped road barricade panel. */
export function createBarricadeTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#1c1917';
  for (let x = -h; x < w + h; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + 24, h);
    ctx.lineTo(x + 24 + h * 0.65, 0);
    ctx.lineTo(x + h * 0.65, 0);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
