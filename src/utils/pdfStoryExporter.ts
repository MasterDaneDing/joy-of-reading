import { jsPDF } from 'jspdf';
import {
  actorDisplayName,
  getActorSprite,
  getGenreLabel,
} from '../data/storyData';
import {
  Character,
  Emotion,
  GeneratedStoryPage,
  PlacedCharacter,
  StoryActor,
  StoryGenre,
} from '../types';

export const DRIVE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxM_idtE4xJDlh66r1dRUKEto5BitsRWOo1HSezacg5hNWgRY7DorxI7NGW7rItVmYIuw/exec';

const PDF_W = 1200;
const PDF_H = 900;
const RENDER_SCALE = 1.5;

function createCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = PDF_W * RENDER_SCALE;
  canvas.height = PDF_H * RENDER_SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCharacterInBox(
  ctx: CanvasRenderingContext2D,
  char: Character,
  imageMap: Map<string, HTMLImageElement | null>,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  placed: PlacedCharacter
) {
  const bodyImg = imageMap.get(char.recoloredBodyDataUrl || char.bodySrc) || null;
  const headImg = imageMap.get(char.headDataUrl) || null;

  const centerX = boxX + placed.x * boxW;
  const centerY = boxY + placed.y * boxH;
  const bodyScale = char.bodyScale ?? 1.0;
  const baseBodyW = boxW * 0.16;
  const baseBodyH = baseBodyW * (190 / 156);

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(placed.scale * (placed.flipX ? -1 : 1), placed.scale);

  const bw = bodyImg ? bodyImg.naturalWidth || bodyImg.width || baseBodyW : baseBodyW;
  const bh = bodyImg ? bodyImg.naturalHeight || bodyImg.height || baseBodyH : baseBodyH;
  const fitScale = Math.min(baseBodyW / bw, baseBodyH / bh) * bodyScale;
  const drawW = bw * fitScale;
  const drawH = bh * fitScale;

  if (bodyImg) {
    ctx.drawImage(bodyImg, -drawW / 2, -drawH / 2, drawW, drawH);
  }

  if (headImg) {
    const neckLocalX =
      (char.neckX - 0.5) * baseBodyW * bodyScale +
      char.headOffsetX * (baseBodyW / 200);
    const neckLocalY =
      (char.neckY - 0.5) * baseBodyH * bodyScale +
      char.headOffsetY * (baseBodyW / 200);
    const targetHeadW = baseBodyW * 0.56 * char.baseHeadScale * char.headScale;
    const hw = headImg.naturalWidth || headImg.width || 100;
    const hh = headImg.naturalHeight || headImg.height || 100;
    const targetHeadH = (hh / hw) * targetHeadW;

    ctx.save();
    ctx.translate(neckLocalX, neckLocalY);
    ctx.rotate((char.headTilt * Math.PI) / 180);
    ctx.drawImage(
      headImg,
      -targetHeadW / 2,
      -targetHeadH * 0.84,
      targetHeadW,
      targetHeadH
    );
    ctx.restore();
  }

  ctx.restore();
}

function drawSpriteActor(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  label: string,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  normX: number,
  normY: number,
  normHeight = 0.5,
  scale = 1
) {
  if (!img) return;
  const targetH = boxH * normHeight * scale;
  const iw = img.naturalWidth || img.width || 200;
  const ih = img.naturalHeight || img.height || 200;
  const targetW = (iw / ih) * targetH;
  const cx = boxX + normX * boxW;
  const cy = boxY + normY * boxH;

  ctx.drawImage(img, cx - targetW / 2, cy - targetH / 2, targetW, targetH);

  // Small name pill
  ctx.save();
  ctx.font = 'bold 18px "KG Perfect Penmanship", "Patrick Hand", sans-serif';
  const textW = ctx.measureText(label).width;
  const pillW = textW + 24;
  const pillH = 28;
  const pillX = cx - pillW / 2;
  const pillY = cy + targetH / 2 + 6;
  ctx.fillStyle = 'rgba(255, 249, 238, 0.95)';
  roundRectPath(ctx, pillX, pillY, pillW, pillH, 14);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();
  ctx.fillStyle = '#2e231d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, pillY + pillH / 2);
  ctx.restore();
}

function renderStoryPageToDataUrl(options: {
  pageNumber: number;
  bgImg: HTMLImageElement | null;
  text: string;
  playerChar?: Character;
  playerPlacement?: PlacedCharacter;
  companion?: { actor: StoryActor; emotion: Emotion; x: number; y: number } | null;
  sceneActors?: {
    actor: StoryActor;
    emotion: Emotion;
    x: number;
    y: number;
    scale: number;
  }[];
  imageMap: Map<string, HTMLImageElement | null>;
  badge?: string;
}): string {
  const { canvas, ctx } = createCanvas();

  // Cream outer page
  ctx.fillStyle = '#fff9ee';
  ctx.fillRect(0, 0, PDF_W, PDF_H);

  // Header
  ctx.fillStyle = '#fbbf24';
  roundRectPath(ctx, 44, 24, PDF_W - 88, 52, 18);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();

  ctx.fillStyle = '#2e231d';
  ctx.font = 'bold 28px "KG Perfect Penmanship", "Patrick Hand", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('The Joy of Reading', 68, 50);

  ctx.textAlign = 'right';
  ctx.fillText(`Page ${options.pageNumber} of 9`, PDF_W - 68, 50);

  // Stage box (16:9)
  const stageX = 60;
  const stageY = 92;
  const stageW = PDF_W - 120;
  const stageH = Math.round(stageW * (9 / 16)); // 1080 * 9/16 = 607.5

  ctx.save();
  roundRectPath(ctx, stageX, stageY, stageW, stageH, 24);
  ctx.clip();

  if (options.bgImg) {
    // Cover-fit background
    const iw = options.bgImg.naturalWidth || stageW;
    const ih = options.bgImg.naturalHeight || stageH;
    const scale = Math.max(stageW / iw, stageH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(
      options.bgImg,
      stageX + (stageW - dw) / 2,
      stageY + (stageH - dh) / 2,
      dw,
      dh
    );
  } else {
    const grad = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
    grad.addColorStop(0, '#fffdf7');
    grad.addColorStop(1, '#fef3c7');
    ctx.fillStyle = grad;
    ctx.fillRect(stageX, stageY, stageW, stageH);
  }

  // Draw player character
  if (options.playerChar && options.playerPlacement) {
    drawCharacterInBox(
      ctx,
      options.playerChar,
      options.imageMap,
      stageX,
      stageY,
      stageW,
      stageH,
      options.playerPlacement
    );
  }

  // Draw companion
  if (options.companion) {
    const compSprite = getActorSprite(
      options.companion.actor,
      options.companion.emotion
    );
    drawSpriteActor(
      ctx,
      options.imageMap.get(compSprite) || null,
      actorDisplayName(options.companion.actor),
      stageX,
      stageY,
      stageW,
      stageH,
      options.companion.x,
      options.companion.y,
      0.52,
      1
    );
  }

  // Draw extra scene actors
  if (options.sceneActors) {
    for (const item of options.sceneActors) {
      const sprite = getActorSprite(item.actor, item.emotion);
      drawSpriteActor(
        ctx,
        options.imageMap.get(sprite) || null,
        actorDisplayName(item.actor),
        stageX,
        stageY,
        stageW,
        stageH,
        item.x,
        Math.max(0.25, item.y - 0.1),
        0.48,
        item.scale
      );
    }
  }

  ctx.restore();

  // Stage border
  roundRectPath(ctx, stageX, stageY, stageW, stageH, 24);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();

  if (options.badge) {
    ctx.save();
    ctx.font = 'bold 20px "KG Perfect Penmanship", "Patrick Hand", sans-serif';
    const bw = ctx.measureText(options.badge).width + 32;
    ctx.fillStyle = '#fbbf24';
    roundRectPath(ctx, stageX + 18, stageY + 18, bw, 36, 18);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#2e231d';
    ctx.stroke();
    ctx.fillStyle = '#2e231d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.badge, stageX + 18 + bw / 2, stageY + 36);
    ctx.restore();
  }

  // Bottom text card
  const boxX = 60;
  const boxY = stageY + stageH + 16;
  const boxW = PDF_W - 120;
  const boxH = PDF_H - boxY - 22;

  ctx.fillStyle = '#fff2d6';
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 22);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#2e231d';
  ctx.stroke();

  ctx.fillStyle = '#2e231d';
  ctx.font = 'bold 26px "KG Perfect Penmanship", "Patrick Hand", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapText(ctx, options.text, boxW - 60);
  const lineH = 34;
  const textStartY = boxY + boxH / 2 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, boxX + boxW / 2, textStartY + i * lineH);
  });

  return canvas.toDataURL('image/jpeg', 0.88);
}

export interface SaveStoryToDriveOptions {
  playerName: string;
  studentClass: string;
  pages: Record<number, GeneratedStoryPage>;
  companion: StoryActor | null;
  companionEmotions: Record<number, Emotion>;
  page8Player: Character;
  page8Placement: PlacedCharacter;
  page8FavGenre: StoryGenre | null;
  newCharImageUrl: string | null;
  newCharPos: { x: number; y: number; scale: number; flipX: boolean };
  newCharName: string;
  newCharPronoun: 'He' | 'She';
  newCharGenre: StoryGenre | null;
}

export async function saveStoryPdfToGoogleDrive(
  opts: SaveStoryToDriveOptions
): Promise<string> {
  try {
    await document.fonts.load('28px "KG Perfect Penmanship"');
    await document.fonts.ready;
  } catch {
    // ignore
  }

  const safeName = opts.playerName.trim() || 'Student';
  const urls = new Set<string>();

  for (let p = 1; p <= 7; p++) {
    const page = opts.pages[p];
    if (!page) continue;
    if (page.location?.src) urls.add(page.location.src);
    urls.add(page.playerCharacter.recoloredBodyDataUrl || page.playerCharacter.bodySrc);
    urls.add(page.playerCharacter.headDataUrl);
    if (opts.companion && p >= 2) {
      urls.add(getActorSprite(opts.companion, opts.companionEmotions[p] || 'neutral'));
    }
    page.sceneActors.forEach((sa) => {
      urls.add(getActorSprite(sa.actor, sa.emotion));
    });
  }

  urls.add(opts.page8Player.recoloredBodyDataUrl || opts.page8Player.bodySrc);
  urls.add(opts.page8Player.headDataUrl);
  if (opts.companion) {
    urls.add(getActorSprite(opts.companion, 'neutral'));
  }
  if (opts.newCharImageUrl) {
    urls.add(opts.newCharImageUrl);
  }

  const imageMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    Array.from(urls).map(async (u) => {
      imageMap.set(u, await loadImage(u));
    })
  );

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'px',
    format: [PDF_W, PDF_H],
    hotfixes: ['px_scaling'],
    compress: true,
  });

  // Page 1
  const p1 = opts.pages[1];
  const p1Data = renderStoryPageToDataUrl({
    pageNumber: 1,
    bgImg: null,
    text: `Hi! My name is ${safeName} and I want to tell you about the joy of reading!`,
    playerChar: p1.playerCharacter,
    playerPlacement: p1.playerPlacement,
    imageMap,
  });
  doc.addImage(p1Data, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'MEDIUM');

  // Pages 2..7
  for (let p = 2; p <= 7; p++) {
    const page = opts.pages[p];
    if (!page) continue;
    doc.addPage([PDF_W, PDF_H], 'landscape');
    const data = renderStoryPageToDataUrl({
      pageNumber: p,
      bgImg: page.location ? imageMap.get(page.location.src) || null : null,
      text: page.text,
      playerChar: page.playerCharacter,
      playerPlacement: page.playerPlacement,
      companion: opts.companion
        ? {
            actor: opts.companion,
            emotion: opts.companionEmotions[p] || 'neutral',
            x: page.companionPlacement?.x ?? 0.72,
            y: page.companionPlacement?.y ?? 0.56,
          }
        : null,
      sceneActors: page.sceneActors,
      imageMap,
      badge: page.genre
        ? `${getGenreLabel(page.genre)}${page.location ? ` • ${page.location.name}` : ''}`
        : undefined,
    });
    doc.addImage(data, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'MEDIUM');
  }

  // Page 8
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const p8Data = renderStoryPageToDataUrl({
    pageNumber: 8,
    bgImg: null,
    text: `After thinking about it, I decided that I love ${
      opts.page8FavGenre ? getGenreLabel(opts.page8FavGenre) : 'all'
    } stories the most! What about you? Can I introduce a new character to you?`,
    playerChar: opts.page8Player,
    playerPlacement: opts.page8Placement,
    companion: opts.companion
      ? { actor: opts.companion, emotion: 'neutral', x: 0.66, y: 0.56 }
      : null,
    imageMap,
  });
  doc.addImage(p8Data, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'MEDIUM');

  // Page 9
  doc.addPage([PDF_W, PDF_H], 'landscape');
  const p9Name = opts.newCharName.trim() || 'my friend';
  const p9Genre = opts.newCharGenre ? getGenreLabel(opts.newCharGenre) : 'great';
  const p9CustomActor: StoryActor | null = opts.newCharImageUrl
    ? {
        id: 'new-char',
        name: p9Name,
        isNamed: true,
        category: 'fairytale',
        sprites: { neutral: opts.newCharImageUrl },
      }
    : null;
  const p9Data = renderStoryPageToDataUrl({
    pageNumber: 9,
    bgImg: null,
    text: `It's ${p9Name}. ${opts.newCharPronoun} is my character. ${opts.newCharPronoun} is from a ${p9Genre} story. What do you think? ★ THE END ★`,
    companion: p9CustomActor
      ? {
          actor: p9CustomActor,
          emotion: 'neutral',
          x: opts.newCharPos.x,
          y: opts.newCharPos.y,
        }
      : undefined,
    imageMap,
    badge: 'THE END',
  });
  doc.addImage(p9Data, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'MEDIUM');

  // Convert PDF to base64 (do NOT save locally)
  const dataUri = doc.output('datauristring');
  const commaIdx = dataUri.indexOf(',');
  const pdfBase64 = commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : dataUri;

  const safeClass = (opts.studentClass || '4A').replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanFileStudentName = safeName.replace(/[/\\:*?"<>|]/g, '').trim() || 'Student';
  const fileName = `${cleanFileStudentName}_${safeClass}_Reading.PDF`;

  const response = await fetch(DRIVE_APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      fileName,
      studentName: safeName,
      storyTitle: 'The Joy of Reading',
      mimeType: 'application/pdf',
      base64Data: pdfBase64,
    }),
  });

  if (!response.ok) {
    throw new Error(`Upload failed (HTTP ${response.status})`);
  }

  const text = await response.text();
  try {
    const parsed = JSON.parse(text) as {
      ok?: boolean;
      message?: string;
      viewUrl?: string;
      error?: string;
    };
    if (parsed.error) {
      throw new Error(parsed.error);
    }
    return parsed.message || 'Saved to Google Drive!';
  } catch {
    return text || 'Saved to Google Drive!';
  }
}
