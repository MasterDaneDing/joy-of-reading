import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  PaintBucket,
  Pencil,
  Trash2,
  Undo2,
} from 'lucide-react';

interface DrawingCanvasProps {
  initialDataUrl?: string;
  exportLabel?: string;
  mode?: 'face' | 'character';
  onExport: (dataUrl: string) => void;
  onCancel?: () => void;
}

type DrawTool = 'pencil' | 'fill' | 'eraser';

const PALETTE = [
  { label: 'Ink Black', color: '#2e231d' },
  { label: 'Chestnut Brown', color: '#8b4513' },
  { label: 'Coral Red', color: '#ef4444' },
  { label: 'Orange', color: '#f97316' },
  { label: 'Sunny Yellow', color: '#facc15' },
  { label: 'Leaf Green', color: '#22c55e' },
  { label: 'Sky Blue', color: '#38bdf8' },
  { label: 'Royal Blue', color: '#3b82f6' },
  { label: 'Purple', color: '#a855f7' },
  { label: 'Pink', color: '#ec4899' },
  { label: 'Peach', color: '#ffcfb3' },
  { label: 'White', color: '#ffffff' },
];

const SKIN_BASES = [
  { label: 'Fair', color: '#ffe0bd' },
  { label: 'Warm', color: '#f1c27d' },
  { label: 'Golden', color: '#e0ac69' },
  { label: 'Tan', color: '#c68642' },
  { label: 'Deep', color: '#8d5524' },
];

const BRUSH_SIZES = [6, 11, 18, 28];

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  initialDataUrl,
  exportLabel = 'Use This Drawing',
  mode = 'face',
  onExport,
  onCancel,
}) => {
  const canvasWidth = 420;
  const canvasHeight = 440;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [historyCount, setHistoryCount] = useState(0);
  const [color, setColor] = useState<string>('#2e231d');
  const [brushSize, setBrushSize] = useState(11);
  const [tool, setTool] = useState<DrawTool>('pencil');
  const [emptyWarning, setEmptyWarning] = useState(false);
  const [drawCursor, setDrawCursor] = useState<{
    x: number;
    y: number;
    size: number;
    visible: boolean;
  }>({ x: 0, y: 0, size: 12, visible: false });

  const drawingStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    lastY: number;
    midX: number;
    midY: number;
    points: { x: number; y: number }[];
  }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    midX: 0,
    midY: 0,
    points: [],
  });

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current.push(snap);
    if (historyRef.current.length > 25) {
      historyRef.current.shift();
    }
    setHistoryCount(historyRef.current.length);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [];
    setHistoryCount(0);

    if (initialDataUrl && initialDataUrl.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(
          (canvas.width * 0.84) / img.width,
          (canvas.height * 0.84) / img.height
        );
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(
          img,
          (canvas.width - dw) / 2,
          (canvas.height - dh) / 2,
          dw,
          dh
        );
      };
      img.src = initialDataUrl;
    }
  }, [initialDataUrl]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const updateDrawCursor = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
      setDrawCursor((c) => (c.visible ? { ...c, visible: false } : c));
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = rect.width > 0 ? rect.width / canvas.width : 1;
    const displaySize =
      tool === 'fill'
        ? 18
        : Math.max(8, (tool === 'eraser' ? brushSize * 1.55 : brushSize) * scale);
    setDrawCursor({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      size: displaySize,
      visible: true,
    });
  };

  const floodFillAt = (startX: number, startY: number, fillHex: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sx = Math.floor(Math.max(0, Math.min(w - 1, startX)));
    const sy = Math.floor(Math.max(0, Math.min(h - 1, startY)));

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const startIdx = (sy * w + sx) * 4;
    const sr = data[startIdx];
    const sg = data[startIdx + 1];
    const sb = data[startIdx + 2];
    const sa = data[startIdx + 3];

    const [fr, fg, fb, fa] = hexToRgba(fillHex);
    if (
      Math.abs(sr - fr) < 6 &&
      Math.abs(sg - fg) < 6 &&
      Math.abs(sb - fb) < 6 &&
      Math.abs(sa - fa) < 6
    ) {
      return;
    }

    pushHistory();
    const tol = 38;
    const visited = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    let top = 0;
    stack[top++] = sy * w + sx;

    while (top > 0) {
      const p = stack[--top];
      if (visited[p]) continue;
      visited[p] = 1;
      const i = p * 4;
      const dr = Math.abs(data[i] - sr);
      const dg = Math.abs(data[i + 1] - sg);
      const db = Math.abs(data[i + 2] - sb);
      const da = Math.abs(data[i + 3] - sa);
      if (dr <= tol && dg <= tol && db <= tol && da <= tol) {
        data[i] = fr;
        data[i + 1] = fg;
        data[i + 2] = fb;
        data[i + 3] = fa;

        const px = p % w;
        const py = (p - px) / w;
        if (px > 0) stack[top++] = p - 1;
        if (px < w - 1) stack[top++] = p + 1;
        if (py > 0) stack[top++] = p - w;
        if (py < h - 1) stack[top++] = p + w;
      }
    }

    ctx.putImageData(imgData, 0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setEmptyWarning(false);
    const pt = getCanvasPoint(e);

    if (tool === 'fill') {
      floodFillAt(pt.x, pt.y, color);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    pushHistory();

    drawingStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: pt.x,
      lastY: pt.y,
      midX: pt.x,
      midY: pt.y,
      points: [pt],
    };

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000000';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = color;
    }
    ctx.beginPath();
    ctx.arc(
      pt.x,
      pt.y,
      (tool === 'eraser' ? brushSize * 1.55 : brushSize) / 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = drawingStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCanvasPoint(e);
    const nextMidX = (st.lastX + pt.x) / 2;
    const nextMidY = (st.lastY + pt.y) / 2;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = tool === 'eraser' ? brushSize * 1.55 : brushSize;
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#000000';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
    }
    ctx.beginPath();
    ctx.moveTo(st.midX, st.midY);
    ctx.quadraticCurveTo(st.lastX, st.lastY, nextMidX, nextMidY);
    ctx.stroke();
    ctx.restore();

    st.lastX = pt.x;
    st.lastY = pt.y;
    st.midX = nextMidX;
    st.midY = nextMidY;
    st.points.push(pt);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = drawingStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    st.active = false;
    st.pointerId = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length === 0) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const prev = historyRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    setHistoryCount(historyRef.current.length);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    pushHistory();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const stampFaceBase = (skinColor: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    pushHistory();
    ctx.save();
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = '#2e231d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(
      canvas.width / 2,
      canvas.height * 0.52,
      canvas.width * 0.31,
      canvas.height * 0.34,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    setEmptyWarning(false);
  };

  const handleExportClick = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.getImageData(0, 0, w, h);
    const px = imgData.data;

    let minX = w,
      minY = h,
      maxX = 0,
      maxY = 0;
    let found = false;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (px[(y * w + x) * 4 + 3] > 12) {
          found = true;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (!found) {
      setEmptyWarning(true);
      return;
    }

    const pad = 16;
    const cx = Math.max(0, minX - pad);
    const cy = Math.max(0, minY - pad);
    const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
    const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const outCtx = out.getContext('2d')!;
    outCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);

    onExport(out.toDataURL('image/png'));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[#2e231d] bg-[#fff2d6] px-3 py-2">
        <span className="font-ui text-xs sm:text-sm font-bold text-[#2e231d] mr-1">
          Quick Face Base:
        </span>
        {SKIN_BASES.map((s) => (
          <button
            key={s.color}
            type="button"
            onClick={() => stampFaceBase(s.color)}
            title={`Add ${s.label} head circle`}
            className="w-9 h-9 rounded-full border-[2.5px] border-[#2e231d] shadow-[0_2px_0_#2e231d] active:translate-y-0.5 cursor-pointer"
            style={{ backgroundColor: s.color }}
          />
        ))}
      </div>

      <div
        className="relative w-full rounded-3xl border-[3px] border-[#2e231d] overflow-hidden shadow-inner mx-auto"
        style={{
          aspectRatio: `${canvasWidth} / ${canvasHeight}`,
          maxHeight: mode === 'character' ? '390px' : '340px',
          backgroundColor: '#ffffff',
          backgroundImage: 'radial-gradient(#e5dfd3 1.2px, transparent 1.2px)',
          backgroundSize: '18px 18px',
        }}
      >
        {mode === 'face' && (
          <svg
            viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
            className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
          >
            <ellipse
              cx={canvasWidth / 2}
              cy={canvasHeight * 0.52}
              rx={canvasWidth * 0.31}
              ry={canvasHeight * 0.34}
              fill="none"
              stroke="#9ca3af"
              strokeWidth="4"
              strokeDasharray="10 8"
            />
            <circle cx={canvasWidth * 0.41} cy={canvasHeight * 0.48} r="5" fill="#cbd5e1" />
            <circle cx={canvasWidth * 0.59} cy={canvasHeight * 0.48} r="5" fill="#cbd5e1" />
            <path
              d={`M ${canvasWidth * 0.42} ${canvasHeight * 0.62} Q ${canvasWidth * 0.5} ${canvasHeight * 0.69} ${canvasWidth * 0.58} ${canvasHeight * 0.62}`}
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        )}

        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          onPointerDown={handlePointerDown}
          onPointerMove={(e) => {
            updateDrawCursor(e);
            handlePointerMove(e);
          }}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerEnter={updateDrawCursor}
          onPointerLeave={() =>
            setDrawCursor((c) => ({ ...c, visible: false }))
          }
          className={`relative z-10 w-full h-full block touch-none ${
            drawCursor.visible ? 'cursor-none' : 'cursor-crosshair'
          }`}
        />

        {drawCursor.visible && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-20 rounded-full"
            style={{
              left: drawCursor.x,
              top: drawCursor.y,
              width: drawCursor.size,
              height: drawCursor.size,
              transform: 'translate(-50%, -50%)',
              background:
                tool === 'eraser' ? 'transparent' : 'rgba(26, 18, 14, 0.85)',
              border: '2px solid #2e231d',
              boxShadow:
                '0 0 0 3px rgba(255,255,255,0.95), 0 0 6px 2px rgba(255,255,255,0.7)',
            }}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {PALETTE.map((swatch) => {
          const active = tool !== 'eraser' && color === swatch.color;
          return (
            <button
              key={swatch.color}
              type="button"
              onClick={() => {
                setTool((current) => (current === 'eraser' ? 'pencil' : current));
                setColor(swatch.color);
              }}
              aria-label={swatch.label}
              title={swatch.label}
              className={`w-9 h-9 rounded-full border-[2.5px] transition-transform active:scale-90 cursor-pointer ${
                active
                  ? 'border-[#2e231d] ring-4 ring-[#fbbf24] scale-110'
                  : 'border-[#2e231d]/80'
              }`}
              style={{ backgroundColor: swatch.color }}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#2e231d] bg-[#fff2d6] p-2.5">
        <div className="flex items-center gap-1.5">
          {BRUSH_SIZES.map((sz) => {
            const active = brushSize === sz;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => setBrushSize(sz)}
                aria-label={`Brush size ${sz}`}
                className={`w-10 h-10 rounded-xl border-2 border-[#2e231d] flex items-center justify-center cursor-pointer ${
                  active ? 'bg-[#fbbf24]' : 'bg-white'
                }`}
              >
                <span
                  className="rounded-full bg-[#2e231d]"
                  style={{
                    width: `${Math.max(6, Math.min(22, sz * 0.82))}px`,
                    height: `${Math.max(6, Math.min(22, sz * 0.82))}px`,
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-ui">
          <button
            type="button"
            onClick={() => setTool('pencil')}
            className={`h-10 px-3 rounded-xl border-2 border-[#2e231d] font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tool === 'pencil' ? 'bg-[#bae6fd] text-[#2e231d]' : 'bg-white text-[#2e231d]'
            }`}
          >
            <Pencil className="w-4 h-4" />
            <span>Pencil</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('fill')}
            className={`h-10 px-3 rounded-xl border-2 border-[#2e231d] font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tool === 'fill' ? 'bg-[#fbbf24] text-[#2e231d]' : 'bg-white text-[#2e231d]'
            }`}
          >
            <PaintBucket className="w-4 h-4" />
            <span>Fill</span>
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`h-10 px-3 rounded-xl border-2 border-[#2e231d] font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tool === 'eraser' ? 'bg-[#e84a3a] text-white' : 'bg-white text-[#2e231d]'
            }`}
          >
            <Eraser className="w-4 h-4" />
            <span>Eraser</span>
          </button>
          <button
            type="button"
            disabled={historyCount === 0}
            onClick={handleUndo}
            aria-label="Undo"
            title="Undo"
            className="h-10 w-10 rounded-xl border-2 border-[#2e231d] bg-white disabled:opacity-40 flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear canvas"
            title="Clear"
            className="h-10 w-10 rounded-xl border-2 border-[#2e231d] bg-white flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {emptyWarning && (
        <p className="font-ui text-sm font-bold text-[#dc2626] bg-[#fee2e2] border-2 border-[#2e231d] rounded-xl px-3 py-2 text-center">
          Draw something on the pad first!
        </p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="storybook-btn px-4 rounded-2xl bg-white text-base font-bold text-[#2e231d]"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={handleExportClick}
          className="storybook-btn px-5 rounded-2xl bg-[#4ade80] text-lg font-bold text-[#2e231d] flex items-center gap-2 whitespace-nowrap"
        >
          <Check className="w-5 h-5 stroke-[3]" />
          <span>{exportLabel}</span>
        </button>
      </div>
    </div>
  );
};
