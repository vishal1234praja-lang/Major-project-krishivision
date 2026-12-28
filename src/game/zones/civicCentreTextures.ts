import * as THREE from 'three';

/**
 * Procedural CanvasTextures for Civic Centre & Samdariya Mall, Jabalpur.
 * Zero external copyrighted imagery or logos — stylized tributes matching local architecture.
 */

export function createSamdariyaSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  accentColor: string,
  anisotropy = 8,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 224;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Subtle decorative side stripes
  ctx.fillStyle = accentColor;
  ctx.fillRect(28, 36, 16, h - 72);
  ctx.fillRect(w - 44, 36, 16, h - 72);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px "Barlow Condensed", sans-serif';
  ctx.fillText(title, w / 2, 96, w - 120);

  ctx.fillStyle = accentColor;
  ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, w / 2, 168, w - 140);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBrandBillboardTexture(
  label: string,
  tagline: string,
  bg: string,
  fg: string,
): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 58px "Barlow Condensed", sans-serif';
  ctx.fillText(label, w / 2, 78, w - 56);

  ctx.fillStyle = '#f8fafc';
  ctx.globalAlpha = 0.92;
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(tagline, w / 2, 138, w - 64);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp concrete plaza interlocking paver pattern for Civic Centre & Chaupati promenade. */
export function createPlazaPaverTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8bfb0';
  ctx.fillRect(0, 0, s, s);

  const bw = 32;
  const bh = 16;
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < s / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < s / bw + 1; col++) {
      const shade = Math.floor((rand() - 0.5) * 18);
      const isTerracotta = (row + col) % 7 === 0 && rand() > 0.55;
      ctx.fillStyle = isTerracotta
        ? `rgb(${168 + shade},${112 + shade},${92 + shade})`
        : `rgb(${202 + shade},${194 + shade},${178 + shade})`;
      ctx.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Organized Smart Parking asphalt surface with crisp painted parking bay dividers. */
export function createParkingLotTexture(anisotropy = 8): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f4246';
  ctx.fillRect(0, 0, w, h);

  // Subtle asphalt grain
  let seed = 7711;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Painted Smart Parking bays on both sides of a central driving aisle
  ctx.strokeStyle = '#ece9df';
  ctx.lineWidth = 6;
  const bays = 6;
  const bayW = w / bays;
  for (let i = 0; i <= bays; i++) {
    const x = i * bayW;
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 165);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, h - 12);
    ctx.lineTo(x, h - 165);
    ctx.stroke();
  }
  // End lines
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 165);
  ctx.lineTo(w, 165);
  ctx.moveTo(0, h - 165);
  ctx.lineTo(w, h - 165);
  ctx.stroke();

  // Subtle white "P" markings inside center bays
  ctx.fillStyle = 'rgba(236,233,223,0.42)';
  ctx.font = 'bold 46px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < bays; i++) {
    ctx.fillText('P', i * bayW + bayW / 2, 88);
    ctx.fillText('P', i * bayW + bayW / 2, h - 88);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Blue Indian Smart Parking pole sign. */
export function createParkingSignTexture(): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, s - 24, s - 24);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 132px "Barlow Condensed", sans-serif';
  ctx.fillText('P', s / 2, s / 2 - 14);
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SMART PARKING', s / 2, s - 42);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Civic Centre Chaupati food kiosk banner texture. */
export function createChaupatiSignTexture(
  name: string,
  items: string,
  bg: string,
  accent: string,
): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Barlow Condensed", sans-serif';
  ctx.fillText(name, w / 2, 48, w - 40);

  ctx.fillStyle = '#fefce8';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(items, w / 2, 92, w - 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
