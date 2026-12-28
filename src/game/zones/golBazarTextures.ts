import * as THREE from 'three';

/**
 * Procedural fresco-style mural artwork inspired by the historic Santiniketan /
 * Bengal School murals painted by Beohar Rammanohar Sinha inside Shaheed Smarak,
 * Gol Bazar, Jabalpur (earthy ochres, terracotta reds, muted golds, charcoal linework).
 * Stylised tribute artwork — zero external copyrighted assets.
 */
export function createShaheedMuralTexture(anisotropy = 8): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm lime-plaster fresco base
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#d8b787');
  bg.addColorStop(0.5, '#e2c598');
  bg.addColorStop(1, '#c99f6b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Decorative traditional border bands (top & bottom)
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(0, 0, w, 20);
  ctx.fillRect(0, h - 20, w, 20);
  ctx.fillStyle = '#c89b3c';
  for (let x = 0; x < w; x += 28) {
    ctx.beginPath();
    ctx.arc(x + 14, 10, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 14, h - 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Divide into 4 narrative fresco panels separated by painted pillars
  const panels = [
    { x: 0, title: 'RANI DURGAVATI', color: '#9a3412', accent: '#eab308' },
    { x: 256, title: '1857 UPRISING', color: '#7c2d12', accent: '#d97706' },
    { x: 512, title: 'SALT MARCH', color: '#4d6b3f', accent: '#f5e1a4' },
    { x: 768, title: 'QUIT INDIA', color: '#8b2f27', accent: '#facc15' },
  ];

  panels.forEach((p, idx) => {
    // Subtle aged panel tint
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(p.x + 14, 28, 228, h - 56);
    ctx.globalAlpha = 1;

    // Stylized rising sun / halo motif behind silhouette
    ctx.fillStyle = p.accent;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(p.x + 128, 128, 52, Math.PI, 0);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Expressive Bengal-school-inspired silhouette figures (abstracted tribute)
    ctx.fillStyle = '#4a2511';
    if (idx === 0) {
      // Warrior queen silhouette on horseback motif + banner
      ctx.beginPath();
      ctx.ellipse(p.x + 128, 152, 42, 22, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(p.x + 122, 92, 16, 48);
      ctx.beginPath();
      ctx.arc(p.x + 130, 82, 12, 0, Math.PI * 2);
      ctx.fill();
      // Raised spear/standard
      ctx.strokeStyle = '#3b1c0c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x + 148, 148);
      ctx.lineTo(p.x + 168, 52);
      ctx.stroke();
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.moveTo(p.x + 168, 52);
      ctx.lineTo(p.x + 206, 64);
      ctx.lineTo(p.x + 166, 78);
      ctx.closePath();
      ctx.fill();
    } else if (idx === 1) {
      // Marching silhouettes holding banners
      for (let f = 0; f < 4; f++) {
        const fx = p.x + 68 + f * 40;
        ctx.fillRect(fx - 7, 114, 14, 64);
        ctx.beginPath();
        ctx.arc(fx, 102, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#3b1c0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x + 114, 112);
      ctx.lineTo(p.x + 114, 58);
      ctx.stroke();
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(p.x + 114, 58, 42, 24);
    } else if (idx === 2) {
      // Procession with walking staff (Dandi March tribute)
      for (let f = 0; f < 5; f++) {
        const fx = p.x + 56 + f * 36;
        const tall = f === 0 ? 72 : 58;
        ctx.fillRect(fx - 6, 178 - tall, 12, tall);
        ctx.beginPath();
        ctx.arc(fx, 178 - tall - 10, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#3b1c0c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x + 66, 116);
      ctx.lineTo(p.x + 42, 180);
      ctx.stroke();
    } else {
      // Unity / lotus / raised arms motif
      for (let f = 0; f < 3; f++) {
        const fx = p.x + 86 + f * 42;
        ctx.fillRect(fx - 8, 110, 16, 68);
        ctx.beginPath();
        ctx.arc(fx, 98, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(p.x + 100, 56, 56, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(p.x + 100, 70, 56, 14);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(p.x + 100, 84, 56, 14);
    }

    // Ground horizon line & ochre hills
    ctx.fillStyle = '#6f4e2e';
    ctx.fillRect(p.x + 14, 178, 228, 38);

    // Subtle panel title strip
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 16px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.title, p.x + 128, 202);

    // Vertical divider pillar between panels
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(p.x, 20, 10, h - 40);
    ctx.fillRect(p.x + 246, 20, 10, h - 40);
  });

  // Gentle plaster ageing grain
  let seed = 1954;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92,64,36,0.08)' : 'rgba(255,248,230,0.08)';
    ctx.fillRect(rand() * w, rand() * h, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Pediment sign above Shaheed Smarak's main entrance. */
export function createSmarakSignTexture(anisotropy = 8): THREE.CanvasTexture {
  const w = 512;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efe5d0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = '#4a1d10';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Barlow Condensed", sans-serif';
  ctx.fillText('SHAHEED SMARAK', w / 2, 46);
  ctx.fillStyle = '#7c2d12';
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('GOL BAZAR · JABALPUR · EST. 1954', w / 2, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Smooth circular asphalt ring-road texture mapped radially around Gol Bazar. */
export function createRingRoadTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  const cx = s / 2;
  const cy = s / 2;
  // Base warm charcoal asphalt
  ctx.fillStyle = '#3a3b3e';
  ctx.fillRect(0, 0, s, s);

  // Subtle concentric wear bands (RingGeometry maps UV across entire square bounding box!)
  // Inner radius = 51m, outer radius = 63m -> ratio 51/63 = 0.8095
  const rOuter = s * 0.5;
  const rInner = rOuter * (51 / 63);
  const rMid = (rOuter + rInner) / 2;
  const roadW = rOuter - rInner;

  // Slightly dusty shoulders
  ctx.strokeStyle = 'rgba(166,142,108,0.28)';
  ctx.lineWidth = roadW * 0.14;
  ctx.beginPath();
  ctx.arc(cx, cy, rInner + roadW * 0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter - roadW * 0.08, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp inner & outer white edge markings
  ctx.strokeStyle = '#ece7da';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, rInner + roadW * 0.09, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter - roadW * 0.09, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed yellow circular center divider!
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 5;
  ctx.setLineDash([28, 24]);
  ctx.beginPath();
  ctx.arc(cx, cy, rMid, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Green Indian directional signboard pointing to real adjacent Jabalpur areas. */
export function createGolBazarDirectionTexture(
  leftText: string,
  centerText: string,
  rightText: string,
  subText: string,
): THREE.CanvasTexture {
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

  ctx.fillStyle = 'rgba(248,250,252,0.5)';
  ctx.fillRect(320, 32, 3, h - 64);
  ctx.fillRect(704, 32, 3, h - 64);

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 38px "Barlow Condensed", sans-serif';
  ctx.fillText(leftText, 168, 126, 270);

  ctx.font = 'bold 46px "Barlow Condensed", sans-serif';
  ctx.fillText(centerText, 512, 92, 360);
  ctx.fillStyle = '#fde047';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subText, 512, 160, 350);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px "Barlow Condensed", sans-serif';
  ctx.fillText(rightText, 856, 126, 270);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Lush Indian park grass texture with subtle radial mowing/wear detail. */
export function createParkLawnTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c8a47';
  ctx.fillRect(0, 0, s, s);

  let seed = 3141;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(116,162,78,0.28)' : 'rgba(62,102,48,0.26)';
    ctx.fillRect(rand() * s, rand() * s, 3, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Cream/sandstone paved stone walkway around Shaheed Smarak. */
export function createMemorialStoneTexture(anisotropy = 8): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d8cbb5';
  ctx.fillRect(0, 0, s, s);

  const step = 32;
  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < s; y += step) {
    for (let x = 0; x < s; x += step) {
      const d = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${216 + d},${202 + d},${179 + d})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}
