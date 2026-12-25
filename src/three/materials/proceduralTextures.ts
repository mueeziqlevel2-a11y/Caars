import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createCarbonFiberTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cColor, ctxC] = makeCanvas(size, size);
  const [cNorm, ctxN] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const ix = (x / cell) | 0;
      const iy = (y / cell) | 0;
      const phase = (ix + iy) % 4;
      const diag = phase < 2;

      // Albedo 2x2 twill weave
      const grad = diag
        ? ctxC.createLinearGradient(x, y, x + cell, y)
        : ctxC.createLinearGradient(x, y, x, y + cell);
      grad.addColorStop(0, '#0f1114');
      grad.addColorStop(0.5, diag ? '#2d323a' : '#242930');
      grad.addColorStop(1, '#0e1013');
      ctxC.fillStyle = grad;
      ctxC.fillRect(x, y, cell, cell);

      // Subtle fibre striations
      ctxC.fillStyle = 'rgba(255,255,255,0.03)';
      if (diag) {
        ctxC.fillRect(x, y + 3, cell, 2);
        ctxC.fillRect(x, y + 10, cell, 2);
      } else {
        ctxC.fillRect(x + 3, y, 2, cell);
        ctxC.fillRect(x + 10, y, 2, cell);
      }

      // Normal map approximation
      ctxN.fillStyle = diag ? 'rgb(142,128,245)' : 'rgb(128,142,245)';
      ctxN.fillRect(x, y, cell, cell);
      ctxN.strokeStyle = 'rgb(110,110,235)';
      ctxN.strokeRect(x, y, cell, cell);

      // Roughness variation
      ctxR.fillStyle = diag ? '#3d3d3d' : '#595959';
      ctxR.fillRect(x, y, cell, cell);
    }
  }

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);

  const normalMap = new THREE.CanvasTexture(cNorm);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(8, 8);

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);

  return { map, normalMap, roughnessMap };
}

export function createMetallicFlakeNormalMap(): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const nx = Math.floor(128 + (Math.random() - 0.5) * 28);
    const ny = Math.floor(128 + (Math.random() - 0.5) * 28);
    const nz = 248;
    const o = i * 4;
    data[o] = nx;
    data[o + 1] = ny;
    data[o + 2] = nz;
    data[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.needsUpdate = true;
  return tex;
}

export function createLeatherTextures(): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cN, ctxN] = makeCanvas(size, size);
  const [cR, ctxR] = makeCanvas(size, size);
  ctxN.fillStyle = 'rgb(128,128,255)';
  ctxN.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#999999';
  ctxR.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2.6;
    const v = 112 + Math.floor(Math.random() * 34);
    ctxN.fillStyle = `rgb(${v},${118 + Math.floor(Math.random() * 26)},246)`;
    ctxN.beginPath();
    ctxN.arc(x, y, r, 0, Math.PI * 2);
    ctxN.fill();

    const rv = 135 + Math.floor(Math.random() * 45);
    ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.fillRect(x, y, r, r);
  }

  // Subtle quilted stitch lines
  ctxN.strokeStyle = 'rgb(96,96,210)';
  ctxN.setLineDash([4, 3]);
  ctxN.lineWidth = 1.2;
  for (let y = 32; y < size; y += 64) {
    ctxN.beginPath();
    ctxN.moveTo(0, y);
    ctxN.lineTo(size, y);
    ctxN.stroke();
  }

  const normalMap = new THREE.CanvasTexture(cN);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(cR);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);

  return { normalMap, roughnessMap };
}

export function createTyreSidewallTexture(label = 'MICHELIN PILOT SPORT 4 S'): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#141518';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Fine radial sidewall ribbing
  ctx.strokeStyle = '#1f2226';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 215, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.stroke();

  // Raised rubber sidewall text
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#3a3e46';
  ctx.font = '700 18px Manrope, sans-serif';
  ctx.textAlign = 'center';
  const chars = label.split('');
  const step = 0.09;
  const start = -(chars.length * step) / 2;
  chars.forEach((ch, i) => {
    ctx.save();
    ctx.rotate(start + i * step);
    ctx.fillText(ch, 0, -196);
    ctx.restore();
  });

  // Opposite arc size marking
  const sizeText = '285/30 ZR20';
  sizeText.split('').forEach((ch, i) => {
    ctx.save();
    ctx.rotate(Math.PI + -(sizeText.length * 0.095) / 2 + i * 0.095);
    ctx.fillText(ch, 0, -196);
    ctx.restore();
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createValveCoverTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, 512, 192);

  // Machined ribbing lines
  ctx.fillStyle = '#252930';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(18, 22 + i * 26, 476, 8);
  }

  // M Tricolor diagonal stripes
  const drawStripe = (x: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, 146);
    ctx.lineTo(x + 28, 44);
    ctx.lineTo(x + 50, 44);
    ctx.lineTo(x + 22, 146);
    ctx.closePath();
    ctx.fill();
  };
  drawStripe(84, '#1C69D4');
  drawStripe(112, '#0653B6');
  drawStripe(140, '#E22718');

  ctx.fillStyle = '#F3F4F6';
  ctx.font = '800 52px Manrope, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('M POWER', 202, 98);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 16px JetBrains Mono, monospace';
  ctx.fillText('S58B30T0 · 3.0L TWINPOWER TURBO', 180, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTitaniumHeatTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#9DA3AB');
  grad.addColorStop(0.55, '#B5A894');
  grad.addColorStop(0.78, '#6B5BA8');
  grad.addColorStop(0.92, '#2B6FD4');
  grad.addColorStop(1, '#1B2D5C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBrushedAluminiumNormal(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = 'rgb(128,128,255)';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 114 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},128,250)`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export interface CurvedDisplayUpdater {
  texture: THREE.CanvasTexture;
  update: (rpm: number, speedKmh: number, gear: number, timeSec: number) => void;
}

export function createCurvedDisplayTexture(): CurvedDisplayUpdater {
  const w = 1024;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const update = (rpm: number, speedKmh: number, gear: number, timeSec: number) => {
    // Deep obsidian background
    ctx.fillStyle = '#07090D';
    ctx.fillRect(0, 0, w, h);

    // Subtle divider between instrument cluster & infotainment
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(520, 14);
    ctx.lineTo(520, h - 14);
    ctx.stroke();

    // Shift-light bar at top of cluster
    const normRpm = Math.max(0, Math.min(1, (rpm - 1000) / 6200));
    const ledCount = 16;
    for (let i = 0; i < ledCount; i++) {
      const active = i / ledCount <= normRpm;
      const col = i < 8 ? '#1C69D4' : i < 12 ? '#E8D21D' : '#E22718';
      ctx.fillStyle = active ? col : 'rgba(255,255,255,0.08)';
      ctx.fillRect(40 + i * 27, 22, 20, 10);
    }

    // Left angular tach bar
    ctx.strokeStyle = 'rgba(28,105,212,0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(50, 210);
    ctx.lineTo(130, 86);
    ctx.lineTo(220, 86);
    ctx.stroke();

    ctx.strokeStyle = normRpm > 0.85 ? '#E22718' : '#1C69D4';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(50, 210);
    const p1 = Math.min(1, normRpm * 1.6);
    ctx.lineTo(50 + 80 * p1, 210 - 124 * p1);
    if (normRpm > 0.625) {
      const p2 = (normRpm - 0.625) / 0.375;
      ctx.lineTo(130 + 90 * p2, 86);
    }
    ctx.stroke();

    // Right mirrored tach bar
    ctx.strokeStyle = 'rgba(226,39,24,0.28)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(470, 210);
    ctx.lineTo(390, 86);
    ctx.lineTo(300, 86);
    ctx.stroke();

    // Digital speed & gear center
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '800 84px Manrope, sans-serif';
    ctx.fillText(String(Math.round(speedKmh)), 260, 148);

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '600 18px JetBrains Mono, monospace';
    ctx.fillText('KM/H', 260, 178);

    ctx.fillStyle = '#E22718';
    ctx.font = '800 28px Manrope, sans-serif';
    ctx.fillText(`M${gear}`, 260, 218);

    ctx.fillStyle = '#1C69D4';
    ctx.font = '600 18px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(rpm)} RPM`, 44, 62);

    ctx.fillStyle = '#9CA3AF';
    ctx.textAlign = 'right';
    ctx.fillText('M TRACK', 476, 62);

    // Infotainment side: M telemetry curves + live G-dot
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px Manrope, sans-serif';
    ctx.fillText('M LAPTIMER & TELEMETRY', 554, 48);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(554, 72, 220, 146);

    // G-force crosshair
    const gx = 664 + Math.sin(timeSec * 1.4) * 32;
    const gy = 145 + Math.cos(timeSec * 1.1) * 18;
    ctx.beginPath();
    ctx.arc(664, 145, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1C69D4';
    ctx.beginPath();
    ctx.arc(gx, gy, 7, 0, Math.PI * 2);
    ctx.fill();

    // Oil / Boost bars
    const labels = [
      { label: 'OIL TEMP', val: '104°C', ratio: 0.72, col: '#1C69D4' },
      { label: 'BOOST BAR', val: `${(0.4 + normRpm * 1.5).toFixed(1)}`, ratio: 0.25 + normRpm * 0.72, col: '#E22718' },
      { label: 'POWER KW', val: `${Math.round(65 + normRpm * 340)}`, ratio: 0.16 + normRpm * 0.84, col: '#FFFFFF' },
    ];
    labels.forEach((item, idx) => {
      const y = 90 + idx * 48;
      ctx.fillStyle = '#9CA3AF';
      ctx.font = '600 13px JetBrains Mono, monospace';
      ctx.fillText(item.label, 800, y);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'right';
      ctx.fillText(item.val, 988, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(800, y + 8, 188, 7);
      ctx.fillStyle = item.col;
      ctx.fillRect(800, y + 8, 188 * item.ratio, 7);
    });

    texture.needsUpdate = true;
  };

  update(1150, 0, 1, 0);
  return { texture, update };
}
