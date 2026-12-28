import * as THREE from 'three';

export interface PlayerTextureSet {
  faceMap: THREE.CanvasTexture;
  denimMap: THREE.CanvasTexture;
  shirtMap: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureColorTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp procedural face, clothing, hair, and contact shadow textures
 * for the young Indian male protagonist (zero external network fetches).
 */
export function createPlayerTextures(): PlayerTextureSet {
  // 1. Face texture (256x256) mapped onto the front sculpted face patch
  const [faceCanvas, f] = makeCanvas(256, 256);
  // Warm medium-brown Indian skin base with natural vertical shading
  const skinGrad = f.createLinearGradient(0, 0, 0, 256);
  skinGrad.addColorStop(0, '#9d6842');
  skinGrad.addColorStop(0.28, '#ae764c');
  skinGrad.addColorStop(0.62, '#a76e46');
  skinGrad.addColorStop(1, '#8c5a37');
  f.fillStyle = skinGrad;
  f.fillRect(0, 0, 256, 256);

  // Forehead soft highlight
  const forehead = f.createRadialGradient(128, 62, 10, 128, 62, 74);
  forehead.addColorStop(0, 'rgba(214, 158, 114, 0.30)');
  forehead.addColorStop(1, 'rgba(214, 158, 114, 0)');
  f.fillStyle = forehead;
  f.fillRect(40, 10, 176, 110);

  // Cheekbone subtle warmth
  const cheekL = f.createRadialGradient(78, 146, 6, 78, 146, 40);
  cheekL.addColorStop(0, 'rgba(196, 118, 86, 0.24)');
  cheekL.addColorStop(1, 'rgba(196, 118, 86, 0)');
  f.fillStyle = cheekL;
  f.fillRect(36, 104, 86, 86);

  const cheekR = f.createRadialGradient(178, 146, 6, 178, 146, 40);
  cheekR.addColorStop(0, 'rgba(196, 118, 86, 0.24)');
  cheekR.addColorStop(1, 'rgba(196, 118, 86, 0)');
  f.fillStyle = cheekR;
  f.fillRect(134, 104, 86, 86);

  // Subtle side hairline & sideburns
  f.fillStyle = '#1b1714';
  f.beginPath();
  f.moveTo(0, 0);
  f.lineTo(256, 0);
  f.lineTo(256, 42);
  f.quadraticCurveTo(212, 22, 128, 30);
  f.quadraticCurveTo(44, 22, 0, 42);
  f.closePath();
  f.fill();

  // Soft sideburn taper
  f.fillStyle = 'rgba(27, 23, 20, 0.72)';
  f.fillRect(0, 40, 18, 92);
  f.fillRect(238, 40, 18, 92);
  f.fillStyle = 'rgba(27, 23, 20, 0.35)';
  f.fillRect(0, 130, 14, 34);
  f.fillRect(242, 130, 14, 34);

  // Eye socket soft shadows
  for (const ex of [82, 174]) {
    const sock = f.createRadialGradient(ex, 108, 4, ex, 108, 28);
    sock.addColorStop(0, 'rgba(92, 54, 32, 0.34)');
    sock.addColorStop(1, 'rgba(92, 54, 32, 0)');
    f.fillStyle = sock;
    f.beginPath();
    f.arc(ex, 108, 28, 0, Math.PI * 2);
    f.fill();
  }

  // Thick natural dark eyebrows
  f.strokeStyle = '#191412';
  f.lineCap = 'round';
  f.lineWidth = 10;
  f.beginPath();
  f.moveTo(54, 88);
  f.quadraticCurveTo(82, 76, 108, 86);
  f.stroke();

  f.beginPath();
  f.moveTo(148, 86);
  f.quadraticCurveTo(174, 76, 202, 88);
  f.stroke();

  // Almond dark eyes (sclera, dark iris, pupil, bright specular catchlight, upper lash)
  for (const ex of [82, 174]) {
    // Sclera
    f.fillStyle = '#efeae1';
    f.beginPath();
    f.ellipse(ex, 109, 19, 10, 0, 0, Math.PI * 2);
    f.fill();

    // Iris
    f.fillStyle = '#2c1c13';
    f.beginPath();
    f.arc(ex, 109, 8.5, 0, Math.PI * 2);
    f.fill();

    // Pupil
    f.fillStyle = '#0e0a08';
    f.beginPath();
    f.arc(ex, 109, 4.5, 0, Math.PI * 2);
    f.fill();

    // Eye catchlight
    f.fillStyle = 'rgba(255,255,255,0.88)';
    f.beginPath();
    f.arc(ex + 3.2, 106, 2.3, 0, Math.PI * 2);
    f.fill();

    // Upper lash line
    f.strokeStyle = '#1a130f';
    f.lineWidth = 3.5;
    f.beginPath();
    f.ellipse(ex, 109, 19.5, 10.5, 0, Math.PI + 0.15, Math.PI * 2 - 0.15);
    f.stroke();
  }

  // Nose bridge & nostril shading
  const noseShade = f.createLinearGradient(110, 104, 146, 104);
  noseShade.addColorStop(0, 'rgba(92, 54, 32, 0.28)');
  noseShade.addColorStop(0.5, 'rgba(222, 166, 120, 0.26)');
  noseShade.addColorStop(1, 'rgba(92, 54, 32, 0.28)');
  f.fillStyle = noseShade;
  f.fillRect(110, 104, 36, 56);

  // Nostril hints
  f.fillStyle = 'rgba(70, 38, 22, 0.55)';
  f.beginPath();
  f.ellipse(118, 160, 5.5, 3, -0.2, 0, Math.PI * 2);
  f.ellipse(138, 160, 5.5, 3, 0.2, 0, Math.PI * 2);
  f.fill();

  // Light trimmed stubble across lower jaw & upper lip
  const stubbleGrad = f.createRadialGradient(128, 214, 16, 128, 208, 86);
  stubbleGrad.addColorStop(0, 'rgba(28, 21, 17, 0.36)');
  stubbleGrad.addColorStop(0.7, 'rgba(28, 21, 17, 0.22)');
  stubbleGrad.addColorStop(1, 'rgba(28, 21, 17, 0)');
  f.fillStyle = stubbleGrad;
  f.fillRect(36, 166, 184, 90);

  // Fine stubble speckle (deterministic PRNG so renders never flicker)
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  f.fillStyle = 'rgba(22, 16, 13, 0.42)';
  for (let i = 0; i < 420; i++) {
    const sx = 52 + rand() * 152;
    const sy = 176 + rand() * 72;
    const dx = (sx - 128) / 76;
    const dy = (sy - 208) / 42;
    if (dx * dx + dy * dy <= 1) {
      f.fillRect(sx, sy, 1.8, 1.8);
    }
  }

  // Neat light mustache above upper lip
  f.strokeStyle = 'rgba(25, 19, 15, 0.65)';
  f.lineWidth = 4.5;
  f.lineCap = 'round';
  f.beginPath();
  f.moveTo(96, 186);
  f.quadraticCurveTo(116, 178, 128, 182);
  f.quadraticCurveTo(140, 178, 160, 186);
  f.stroke();

  // Natural lips (warm muted terracotta-brown)
  f.fillStyle = '#7e4838';
  f.beginPath();
  f.moveTo(99, 194);
  f.quadraticCurveTo(128, 186, 157, 194);
  f.quadraticCurveTo(128, 200, 99, 194);
  f.fill();

  f.fillStyle = '#925644';
  f.beginPath();
  f.moveTo(101, 195);
  f.quadraticCurveTo(128, 208, 155, 195);
  f.quadraticCurveTo(128, 198, 101, 195);
  f.fill();

  // Lip parting line
  f.strokeStyle = 'rgba(58, 28, 20, 0.72)';
  f.lineWidth = 2;
  f.beginPath();
  f.moveTo(98, 194);
  f.quadraticCurveTo(128, 198, 158, 194);
  f.stroke();

  const faceMap = configureColorTex(faceCanvas);

  // 2. Denim jeans weave texture (128x128)
  const [denimCanvas, d] = makeCanvas(128, 128);
  d.fillStyle = '#253c5e';
  d.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    d.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
    d.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 6) {
    d.fillStyle = 'rgba(130,165,210,0.04)';
    d.fillRect(x, 0, 1, 128);
  }
  const denimMap = configureColorTex(denimCanvas, 1, 1);

  // 3. Cotton overshirt texture (128x128) — deep olive-slate utility tone
  const [shirtCanvas, s] = makeCanvas(128, 128);
  s.fillStyle = '#3c5246';
  s.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 6) {
    s.fillStyle = 'rgba(255,255,255,0.03)';
    s.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 6) {
    s.fillStyle = 'rgba(0,0,0,0.04)';
    s.fillRect(x, 0, 2, 128);
  }
  const shirtMap = configureColorTex(shirtCanvas, 1, 1);

  // 4. Styled dark hair strand texture (128x128)
  const [hairCanvas, h] = makeCanvas(128, 128);
  h.fillStyle = '#1b1714';
  h.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 64; i++) {
    const x = i * 2;
    h.fillStyle = i % 3 === 0 ? 'rgba(72,58,48,0.22)' : 'rgba(10,8,7,0.35)';
    h.fillRect(x, 0, 1.5, 128);
  }
  const hairMap = configureColorTex(hairCanvas, 1, 1);

  // 5. Soft radial grounded contact shadow
  const [shadowCanvas, sh] = makeCanvas(64, 64);
  const sGrad = sh.createRadialGradient(32, 32, 3, 32, 32, 30);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.5)');
  sGrad.addColorStop(0.62, 'rgba(0,0,0,0.2)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sh.fillStyle = sGrad;
  sh.fillRect(0, 0, 64, 64);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.needsUpdate = true;

  return {
    faceMap,
    denimMap,
    shirtMap,
    hairMap,
    contactShadowMap,
    dispose: () => {
      faceMap.dispose();
      denimMap.dispose();
      shirtMap.dispose();
      hairMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
