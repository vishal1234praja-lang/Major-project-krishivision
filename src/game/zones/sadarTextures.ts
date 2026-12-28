import * as THREE from 'three';

/**
 * Procedural canvas textures tailored for Sadar Bazar (Jabalpur Cantonment):
 * - Heritage colonnaded sandstone/cream clock face
 * - Tagore Garden arched entry board
 * - Sadar Main Street terracotta brick paving
 * - Classic colonial cantonment signboard banners
 */

function finalize(canvas: HTMLCanvasElement, anisotropy = 8): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createClockDialTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#fbf4df';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.strokeStyle = '#8f6b32';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Roman numerals around the dial
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#241a13';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const tx = size / 2 + Math.cos(a) * 84;
    const ty = size / 2 + Math.sin(a) * 84;
    ctx.fillText(romans[i], tx, ty);

    // Tick marks
    const x1 = size / 2 + Math.cos(a) * 102;
    const y1 = size / 2 + Math.sin(a) * 102;
    const x2 = size / 2 + Math.cos(a) * 112;
    const y2 = size / 2 + Math.sin(a) * 112;
    ctx.strokeStyle = '#241a13';
    ctx.lineWidth = i % 3 === 0 ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Classic 10:10 clock hands
  ctx.strokeStyle = '#181410';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(size / 2, size / 2);
  ctx.lineTo(size / 2 - 42, size / 2 - 26);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(size / 2, size / 2);
  ctx.lineTo(size / 2 + 56, size / 2 - 42);
  ctx.stroke();

  ctx.fillStyle = '#8f6b32';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 9, 0, Math.PI * 2);
  ctx.fill();

  return finalize(c, 4);
}

export function createTagoreGardenSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#144429';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#f2cb67';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAGORE GARDEN', c.width / 2, 54);

  ctx.fillStyle = '#fde68a';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('CANTONMENT BOARD · SADAR · JABALPUR', c.width / 2, 94);

  return finalize(c, 4);
}

export function createSadarPlazaTileTexture(anisotropy = 8): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#c8b499';
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = alt ? '#ccb79d' : '#bfa788';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      // Warm sandstone edge variation
      ctx.fillStyle = 'rgba(255,248,232,0.12)';
      ctx.fillRect(x + 2, y + 2, step - 4, 4);
    }
  }

  const tex = finalize(c, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function createTerracottaRoofTexture(anisotropy = 8): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#a44a32';
  ctx.fillRect(0, 0, size, size);

  // Mangalore ridge tiles
  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? '#97412b' : '#b2553a';
    ctx.fillRect(x, 0, 14, size);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + 13, 0, 2, size);
  }
  for (let y = 0; y < size; y += 24) {
    ctx.fillStyle = 'rgba(40,14,8,0.2)';
    ctx.fillRect(0, y, size, 2);
  }

  const tex = finalize(c, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}
