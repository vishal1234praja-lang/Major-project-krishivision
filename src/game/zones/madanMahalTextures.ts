import * as THREE from 'three';

/**
 * Procedural CanvasTextures for Madan Mahal Fort & Balancing Rock, Jabalpur.
 * Weathered local granite, rough medieval Gond masonry, rocky soil, and heritage plaques.
 */

export function createFortStoneTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  // Earthy weathered sandstone/granite mortar base
  ctx.fillStyle = '#8b7b65';
  ctx.fillRect(0, 0, s, s);

  let seed = 1116;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Irregular hand-cut Gond stone blocks in courses
  const rows = 12;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(rand() * 30);
    const y = r * rh;
    while (x < s) {
      const bw = 38 + rand() * 44;
      const tone = Math.floor((rand() - 0.5) * 34);
      const warm = Math.floor((rand() - 0.4) * 14);
      ctx.fillStyle = `rgb(${156 + tone + warm},${134 + tone},${104 + tone - warm})`;
      ctx.fillRect(x + 2, y + 2, bw - 4, rh - 4);
      // Subtle weathering moss/lichen speck
      if (rand() > 0.72) {
        ctx.fillStyle = 'rgba(72, 66, 48, 0.25)';
        ctx.fillRect(x + 4, y + rh - 10, bw - 8, 6);
      }
      x += bw;
    }
  }

  // Fine rock grain noise
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,220,0.06)' : 'rgba(42,32,20,0.1)';
    ctx.fillRect(rand() * s, rand() * s, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Dark grey/warm ochre volcanic granite boulder texture characteristic of Madan Mahal hills. */
export function createGraniteBoulderTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7e766b';
  ctx.fillRect(0, 0, s, s);

  let seed = 1997;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Large mottled weathered granite patches
  for (let i = 0; i < 140; i++) {
    const cx = rand() * s;
    const cy = rand() * s;
    const rad = 18 + rand() * 56;
    const v = Math.floor(85 + rand() * 75);
    const warm = Math.floor(rand() * 18);
    ctx.fillStyle = `rgba(${v + warm}, ${v + warm / 2}, ${v - 4}, 0.24)`;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral grain
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rand() > 0.45 ? 'rgba(40,35,30,0.14)' : 'rgba(220,210,192,0.12)';
    ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 2, 2 + rand() * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Rough uneven stone hill pathway pavers leading from Balancing Rock up to the fort. */
export function createHillPathTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9c8669';
  ctx.fillRect(0, 0, s, s);

  let seed = 4321;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < s; y += 28) {
    for (let x = 0; x < s; x += 38) {
      const d = Math.floor((rand() - 0.5) * 28);
      ctx.fillStyle = `rgb(${168 + d},${148 + d},${120 + d})`;
      ctx.fillRect(x + 2, y + 2, 34, 24);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 12);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Brown/cream ASI & MP Tourism heritage monument signboard texture. */
export function createHeritagePlaqueTexture(
  title: string,
  line1: string,
  line2: string,
): THREE.CanvasTexture {
  const w = 640;
  const h = 224;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 52px "Barlow Condensed", sans-serif';
  ctx.fillText(title, w / 2, 68, w - 56);

  ctx.fillStyle = '#f5e9d3';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(line1, w / 2, 130, w - 64);

  ctx.fillStyle = '#d6c19e';
  ctx.font = '500 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(line2, w / 2, 174, w - 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
