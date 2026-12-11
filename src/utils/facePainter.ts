import {
  clampAdjust,
  DressPart,
  FaceBuildState,
  FacePartKind,
  GlassesStyle,
} from '../types';

export const FACE_STUDIO_W = 760;
export const FACE_STUDIO_H = 760;

export interface FacePieceBox {
  kind: FacePartKind;
  x: number;
  y: number;
  w: number;
  h: number;
  hx: number;
  hy: number;
}

const imageCache = new Map<string, HTMLCanvasElement | HTMLImageElement>();

function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  const n =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  const v = Number.parseInt(n, 16);
  return {
    r: (v >> 16) & 255,
    g: (v >> 8) & 255,
    b: v & 255,
  };
}

export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function recolorPart(
  img: HTMLImageElement,
  hex: string,
  mode: 'fill' | 'ink'
): HTMLCanvasElement | HTMLImageElement {
  const key = `${mode}:${hex}:${img.src}`;
  const hit = imageCache.get(key);
  if (hit) return hit;

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return img;

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img;

  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  const { r, g, b } = hexToRgb(hex);

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const lum = (d[i] + d[i + 1] + d[i + 2]) / 765;
    const ink = mode === 'fill' ? lum : 1 - lum;
    d[i] = Math.round(r * ink);
    d[i + 1] = Math.round(g * ink);
    d[i + 2] = Math.round(b * ink);
  }

  ctx.putImageData(image, 0, 0);
  imageCache.set(key, c);
  return c;
}

function hueSat(r: number, g: number, b: number) {
  const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
  const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
  const d = mx - mn;
  const sat = mx ? d / mx : 0;
  let hue = 0;
  if (d) {
    if (mx === r) hue = (60 * ((g - b) / d) + 360) % 360;
    else if (mx === g) hue = 60 * ((b - r) / d) + 120;
    else hue = 60 * ((r - g) / d) + 240;
  }
  return { hue, sat };
}

function skinGate(
  r: number,
  g: number,
  b: number,
  a: number,
  href: number,
  sref: number,
  dh: number,
  dsLo: number,
  dsHi: number
) {
  if (a < 150 || Math.max(r, g, b) < 55) return false;
  const { hue, sat } = hueSat(r, g, b);
  let dist = Math.abs(hue - href);
  if (dist > 180) dist = 360 - dist;
  if (dist > dh) return false;
  if (sat < Math.max(0.09, sref - dsLo) || sat > sref + dsHi) return false;
  if (r + 4 < g || g + 6 < b || r - b < 20) return false;
  return true;
}

export function recolorBodyCanvas(
  img: HTMLImageElement,
  hex: string
): HTMLCanvasElement | HTMLImageElement {
  const key = `body2:${hex}:${img.src}`;
  const hit = imageCache.get(key);
  if (hit) return hit;

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return img;

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img;

  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;

  let minx = w,
    miny = h,
    maxx = 0,
    maxy = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (d[(y * w + x) * 4 + 3] < 160) continue;
      if (x < minx) minx = x;
      if (y < miny) miny = y;
      if (x > maxx) maxx = x;
      if (y > maxy) maxy = y;
    }
  }
  if (maxx <= minx || maxy <= miny) return img;

  const bw = maxx - minx + 1;
  const bh = maxy - miny + 1;
  const hues: number[] = [];
  const sats: number[] = [];
  const yA = miny + ((bh * 0.38) | 0);
  const yB = miny + ((bh * 0.58) | 0);

  for (let y = yA; y < yB; y += 2) {
    for (let side = 0; side < 2; side += 1) {
      const from = side ? maxx : minx;
      const to = side ? minx - 1 : maxx + 1;
      const step = side ? -1 : 1;
      for (let x = from; x !== to; x += step) {
        const i = (y * w + x) * 4;
        const r = d[i],
          g = d[i + 1],
          b = d[i + 2],
          a = d[i + 3];
        if (a < 150 || Math.max(r, g, b) < 90) continue;
        const { hue, sat } = hueSat(r, g, b);
        if (
          hue >= 14 &&
          hue <= 36 &&
          sat >= 0.12 &&
          sat <= 0.75 &&
          r > g &&
          g > b &&
          r - b > 22
        ) {
          hues.push(hue);
          sats.push(sat);
        }
        break;
      }
    }
  }

  if (hues.length < 6) return img;
  hues.sort((a, b) => a - b);
  sats.sort((a, b) => a - b);
  const href = hues[hues.length >> 1];
  const sref = sats[sats.length >> 1];

  const keep = new Uint8Array(w * h);
  const stack: number[] = [];
  const consider = (x: number, y: number) => {
    const p = y * w + x;
    if (keep[p]) return;
    const i = p * 4;
    if (!skinGate(d[i], d[i + 1], d[i + 2], d[i + 3], href, sref, 9.5, 0.16, 0.13)) {
      return;
    }
    keep[p] = 1;
    stack.push(p);
  };

  const arm0 = miny + ((bh * 0.3) | 0);
  const arm1 = miny + ((bh * 0.62) | 0);
  const armL = minx + ((bw * 0.28) | 0);
  const armR = maxx - ((bw * 0.28) | 0);
  for (let y = arm0; y < arm1; y += 1) {
    for (let x = minx; x < armL; x += 1) consider(x, y);
    for (let x = armR; x <= maxx; x += 1) consider(x, y);
  }

  const leg0 = miny + ((bh * 0.64) | 0);
  const leg1 = miny + ((bh * 0.86) | 0);
  for (let y = leg0; y < leg1; y += 1) {
    for (let x = minx + ((bw * 0.24) | 0); x < minx + ((bw * 0.46) | 0); x += 1) {
      consider(x, y);
    }
    for (let x = minx + ((bw * 0.54) | 0); x < minx + ((bw * 0.76) | 0); x += 1) {
      consider(x, y);
    }
  }

  const neck1 = miny + Math.max(4, (bh * 0.12) | 0);
  for (let y = miny; y < neck1; y += 1) {
    for (let x = minx + ((bw * 0.32) | 0); x < minx + ((bw * 0.68) | 0); x += 1) {
      consider(x, y);
    }
  }

  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    const y = (p / w) | 0;
    for (let dy = -1; dy <= 1; dy += 1) {
      const yy = y + dy;
      if (yy < 0 || yy >= h) continue;
      for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        if (xx < 0 || xx >= w) continue;
        const q = yy * w + xx;
        if (keep[q]) continue;
        const i = q * 4;
        if (
          !skinGate(d[i], d[i + 1], d[i + 2], d[i + 3], href, sref, 9.5, 0.16, 0.13)
        ) {
          continue;
        }
        keep[q] = 1;
        stack.push(q);
      }
    }
  }

  for (let pass = 0; pass < 2; pass += 1) {
    const grown: number[] = [];
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const p = y * w + x;
        if (keep[p]) continue;
        const i = p * 4;
        if (d[i + 3] < 140 || Math.max(d[i], d[i + 1], d[i + 2]) < 45) continue;
        let near = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if ((dx || dy) && keep[p + dy * w + dx]) near += 1;
          }
        }
        if (
          near >= 5 &&
          skinGate(d[i], d[i + 1], d[i + 2], d[i + 3], href, sref, 14, 0.22, 0.18)
        ) {
          grown.push(p);
        }
      }
    }
    for (let n = 0; n < grown.length; n += 1) keep[grown[n]] = 1;
  }

  const hist = new Uint32Array(256);
  let count = 0;
  for (let p = 0; p < keep.length; p += 1) {
    if (!keep[p]) continue;
    const i = p * 4;
    const lum = ((d[i] + d[i + 1] + d[i + 2]) / 3) | 0;
    hist[lum] += 1;
    count += 1;
  }
  if (!count) return img;

  let seen = 0;
  let ref = 180;
  const mid = count >> 1;
  for (let lum = 0; lum < 256; lum += 1) {
    seen += hist[lum];
    if (seen > mid) {
      ref = lum || 1;
      break;
    }
  }

  const { r, g, b } = hexToRgb(hex);
  for (let p = 0; p < keep.length; p += 1) {
    if (!keep[p]) continue;
    const i = p * 4;
    const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
    let shade = lum / ref;
    if (shade < 0.55) shade = 0.55;
    if (shade > 1.18) shade = 1.18;
    d[i] = Math.min(255, Math.round(r * shade));
    d[i + 1] = Math.min(255, Math.round(g * shade));
    d[i + 2] = Math.min(255, Math.round(b * shade));
  }

  ctx.putImageData(image, 0, 0);
  imageCache.set(key, c);
  return c;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawGlasses(
  ctx: CanvasRenderingContext2D,
  kind: GlassesStyle,
  hx: number,
  hy: number,
  hw: number,
  hh: number
) {
  const blue = kind.endsWith('blue');
  const round = kind.startsWith('round');
  ctx.save();
  ctx.strokeStyle = blue ? '#2f62d6' : '#1a120e';
  ctx.fillStyle = blue ? 'rgba(120, 170, 255, 0.28)' : 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = Math.max(5, hw * 0.045);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const y = hy + hh * 0.4;
  const lensW = hw * (round ? 0.24 : 0.26);
  const lensH = round ? lensW * 0.92 : lensW * 0.72;
  const gap = hw * 0.05;
  const cx = hx + hw / 2;

  const lens = (x: number) => {
    ctx.beginPath();
    if (round) {
      ctx.ellipse(x + lensW / 2, y, lensW / 2, lensH / 2, 0, 0, Math.PI * 2);
    } else {
      roundRect(ctx, x, y - lensH / 2, lensW, lensH, Math.min(8, lensH / 4));
    }
    ctx.fill();
    ctx.stroke();
  };

  lens(cx - gap / 2 - lensW);
  lens(cx + gap / 2);

  ctx.beginPath();
  ctx.moveTo(cx - gap / 2, y);
  ctx.lineTo(cx + gap / 2, y);
  ctx.stroke();
  ctx.restore();
}

export interface FacePaintImages {
  head: HTMLImageElement | null;
  hair: HTMLImageElement | null;
  eyes: HTMLImageElement | null;
  nose: HTMLImageElement | null;
  mouth: HTMLImageElement | null;
  hairPart: DressPart | null;
}

export function paintFaceStudio(
  ctx: CanvasRenderingContext2D,
  imgs: FacePaintImages,
  state: FaceBuildState,
  guide: FacePartKind | null = null,
  showBg = true
): FacePieceBox[] {
  const W = FACE_STUDIO_W;
  const H = FACE_STUDIO_H;
  ctx.clearRect(0, 0, W, H);

  if (showBg) {
    ctx.save();
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e7dcc8';
    for (let gy = 20; gy < H; gy += 24) {
      for (let gx = 20; gx < W; gx += 24) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  const boxes: FacePieceBox[] = [];
  if (!imgs.head) return boxes;

  const headA = clampAdjust(state.adjust.head);
  const nw = imgs.head.naturalWidth || imgs.head.width || 400;
  const nh = imgs.head.naturalHeight || imgs.head.height || 400;
  const baseHeadW = Math.round(W * 0.52);
  const baseHeadH = baseHeadW * (nh / nw);
  const drawHW = baseHeadW * headA.s;
  const drawHH = baseHeadH * headA.s;
  const drawHX = W / 2 - drawHW / 2 + headA.x;
  const drawHY = H * 0.54 - drawHH / 2 + headA.y;

  ctx.drawImage(recolorPart(imgs.head, state.skin, 'fill'), drawHX, drawHY, drawHW, drawHH);
  boxes.push({
    kind: 'head',
    x: drawHX,
    y: drawHY,
    w: drawHW,
    h: drawHH,
    hx: drawHX + drawHW - 4,
    hy: drawHY + drawHH - 4,
  });

  const drawFeature = (
    img: HTMLImageElement | null,
    kind: FacePartKind,
    yFrac: number,
    wFrac: number,
    asInk: boolean,
    hFrac?: number
  ) => {
    if (!img) return;
    const source = asInk
      ? recolorPart(img, luminance(state.skin) < 0.42 ? '#f7f1e6' : '#1a120e', 'ink')
      : img;
    const a = clampAdjust(state.adjust[kind]);
    const aspect = (img.naturalHeight || img.height) / (img.naturalWidth || img.width || 1);
    let w = drawHW * wFrac * a.s;
    let h = w * aspect;
    if (hFrac && h > drawHH * hFrac * a.s) {
      h = drawHH * hFrac * a.s;
      w = h / aspect;
    }
    const x = drawHX + drawHW / 2 - w / 2 + a.x;
    const y = drawHY + drawHH * yFrac - h / 2 + a.y;
    ctx.drawImage(source, x, y, w, h);
    boxes.push({
      kind,
      x,
      y,
      w,
      h,
      hx: x + w - 4,
      hy: y + h - 4,
    });
  };

  drawFeature(imgs.eyes, 'eyes', 0.4, 0.46, true);
  drawFeature(imgs.nose, 'nose', 0.56, 0.2, false);
  drawFeature(imgs.mouth, 'mouth', 0.72, 0.34, false, 0.24);

  if (state.glasses) {
    drawGlasses(ctx, state.glasses, drawHX, drawHY, drawHW, drawHH);
  }

  if (imgs.hair) {
    const a = clampAdjust(state.adjust.hair);
    if (imgs.hairPart?.scarf && imgs.hairPart.frame) {
      const frame = imgs.hairPart.frame;
      const scale = ((drawHW * 0.72) / frame.w) * a.s;
      const dw = (imgs.hair.naturalWidth || imgs.hair.width) * scale;
      const dh = (imgs.hair.naturalHeight || imgs.hair.height) * scale;
      const fcx = (frame.x + frame.w / 2) * scale;
      const fcy = (frame.y + frame.h / 2) * scale;
      const holeX = drawHX + drawHW / 2;
      const holeY = drawHY + drawHH * 0.47;
      const x = holeX - fcx + a.x;
      const y = holeY - fcy + a.y;
      ctx.drawImage(imgs.hair, x, y, dw, dh);
      boxes.push({
        kind: 'hair',
        x,
        y,
        w: dw,
        h: dh,
        hx: x + dw - 4,
        hy: y + dh - 4,
      });
    } else {
      const iw = imgs.hair.naturalWidth || imgs.hair.width || 1;
      const ih = imgs.hair.naturalHeight || imgs.hair.height || 1;
      const dw = drawHW * 1.06 * a.s;
      const dh = dw * (ih / iw);
      const x = drawHX + drawHW / 2 - dw / 2 + a.x;
      const y = drawHY - drawHH * 0.06 + a.y;
      ctx.drawImage(imgs.hair, x, y, dw, dh);
      boxes.push({
        kind: 'hair',
        x,
        y,
        w: dw,
        h: dh,
        hx: x + dw - 4,
        hy: y + dh - 4,
      });
    }
  }

  if (guide) {
    const box = boxes.find((b) => b.kind === guide);
    if (box) {
      ctx.save();
      ctx.strokeStyle = '#e84a3a';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, box.x - 8, box.y - 8, box.w + 16, box.h + 16, 16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#2e231d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(box.hx, box.hy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  return boxes;
}

export function renderBuiltFaceToDataUrl(
  imgs: FacePaintImages,
  state: FaceBuildState
): string | null {
  if (!imgs.head) return null;
  const off = document.createElement('canvas');
  off.width = FACE_STUDIO_W;
  off.height = FACE_STUDIO_H;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  paintFaceStudio(ctx, imgs, state, null, false);

  const imgData = ctx.getImageData(0, 0, FACE_STUDIO_W, FACE_STUDIO_H);
  const d = imgData.data;
  let minX = FACE_STUDIO_W;
  let minY = FACE_STUDIO_H;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < FACE_STUDIO_H; y++) {
    for (let x = 0; x < FACE_STUDIO_W; x++) {
      if (d[(y * FACE_STUDIO_W + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  const pad = 12;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(FACE_STUDIO_W - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(FACE_STUDIO_H - cy, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const outCtx = out.getContext('2d')!;
  outCtx.drawImage(off, cx, cy, cw, ch, 0, 0, cw, ch);
  return out.toDataURL('image/png');
}

export async function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function recolorBodyToDataUrl(
  bodySrc: string,
  skinHex: string
): Promise<string | undefined> {
  const img = await loadHtmlImage(bodySrc);
  if (!img) return undefined;
  const res = recolorBodyCanvas(img, skinHex);
  if (res instanceof HTMLCanvasElement) {
    return res.toDataURL('image/png');
  }
  return undefined;
}
