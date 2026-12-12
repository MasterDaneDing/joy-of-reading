import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import {
  Adjust,
  clampAdjust,
  DressPart,
  DressTabKind,
  FaceBuildState,
  FacePartKind,
  freshFaceAdjust,
  GlassesStyle,
} from '../types';
import {
  FACE_STUDIO_H,
  FACE_STUDIO_W,
  FacePieceBox,
  loadHtmlImage,
  paintFaceStudio,
  renderBuiltFaceToDataUrl,
} from '../utils/facePainter';

interface BuildFacePanelProps {
  value: FaceBuildState;
  onChange: (next: FaceBuildState) => void;
  onRenderedHead: (headDataUrl: string | null) => void;
}

const TABS: { id: DressTabKind; label: string }[] = [
  { id: 'head', label: 'Head' },
  { id: 'hair', label: 'Hair' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'nose', label: 'Nose' },
  { id: 'mouth', label: 'Mouth' },
];

const GLASSES: { id: GlassesStyle | null; label: string }[] = [
  { id: null, label: 'None' },
  { id: 'round-black', label: 'Round Black' },
  { id: 'round-blue', label: 'Round Blue' },
  { id: 'square-black', label: 'Square Black' },
  { id: 'square-blue', label: 'Square Blue' },
];

const SKINS = [
  { hex: '#F6D3C0', label: 'Very light' },
  { hex: '#F0C0A0', label: 'Light' },
  { hex: '#E0A67A', label: 'Medium light' },
  { hex: '#C68642', label: 'Medium' },
  { hex: '#8D5524', label: 'Tan' },
  { hex: '#5C3A28', label: 'Deep' },
  { hex: '#3B2418', label: 'Very deep' },
];

function useSprite(src: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    let alive = true;
    void loadHtmlImage(src).then((loaded) => {
      if (alive) setImg(loaded);
    });
    return () => {
      alive = false;
    };
  }, [src]);
  return img;
}

export function createDefaultFaceBuild(): FaceBuildState {
  return {
    head: 'head-001',
    hair: 'hair-001',
    eyes: 'eyes-001',
    nose: 'nose-001',
    mouth: 'mouth-001',
    glasses: null,
    skin: '#F0C0A0',
    adjust: freshFaceAdjust(),
  };
}

export const BuildFacePanel: React.FC<BuildFacePanelProps> = ({
  value,
  onChange,
  onRenderedHead,
}) => {
  const [parts, setParts] = useState<DressPart[]>([]);
  const [tab, setTab] = useState<DressTabKind>('head');
  const [selectedGuide, setSelectedGuide] = useState<FacePartKind | null>('head');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boxesRef = useRef<FacePieceBox[]>([]);
  const dragRef = useRef<{
    mode: 'move' | 'scale';
    kind: FacePartKind;
    startX: number;
    startY: number;
    startAdj: Adjust;
    cx: number;
    cy: number;
    startDist: number;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`${import.meta.env.BASE_URL}dressup/catalog.json`)
      .then((res) => res.json())
      .then((data: DressPart[]) => {
        if (alive) {
          setParts(data.filter((p) => p.kind !== 'body'));
        }
      })
      .catch((err) => console.error('Failed to load dressup catalog:', err));
    return () => {
      alive = false;
    };
  }, []);

  const byId = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);

  const headPart = value.head ? byId.get(value.head) ?? null : null;
  const hairPart = value.hair ? byId.get(value.hair) ?? null : null;
  const eyesPart = value.eyes ? byId.get(value.eyes) ?? null : null;
  const nosePart = value.nose ? byId.get(value.nose) ?? null : null;
  const mouthPart = value.mouth ? byId.get(value.mouth) ?? null : null;

  const headImg = useSprite(headPart?.src ?? null);
  const hairImg = useSprite(hairPart?.src ?? null);
  const eyesImg = useSprite(eyesPart?.src ?? null);
  const noseImg = useSprite(nosePart?.src ?? null);
  const mouthImg = useSprite(mouthPart?.src ?? null);

  // Paint studio canvas & export transparent head PNG whenever state or sprites update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgs = {
      head: headImg,
      hair: hairImg,
      eyes: eyesImg,
      nose: noseImg,
      mouth: mouthImg,
      hairPart,
    };

    boxesRef.current = paintFaceStudio(ctx, imgs, value, selectedGuide, true);

    const ready =
      (!value.head || headImg) &&
      (!value.hair || hairImg) &&
      (!value.eyes || eyesImg) &&
      (!value.nose || noseImg) &&
      (!value.mouth || mouthImg);

    if (ready && headImg) {
      const dataUrl = renderBuiltFaceToDataUrl(imgs, value);
      onRenderedHead(dataUrl);
    }
  }, [
    headImg,
    hairImg,
    eyesImg,
    noseImg,
    mouthImg,
    hairPart,
    value,
    selectedGuide,
    onRenderedHead,
  ]);

  const activeFacePart: FacePartKind | null =
    tab === 'glasses' ? null : (tab as FacePartKind);

  const slots = useMemo(() => {
    if (!activeFacePart) return [];
    const list = parts.filter((p) => p.kind === activeFacePart);
    const items: { id: string | null; part: DressPart | null }[] = list.map(
      (part) => ({ id: part.id, part })
    );
    if (activeFacePart !== 'head') {
      items.unshift({ id: null, part: null });
    }
    return items;
  }, [parts, activeFacePart]);

  const currentSelectedId =
    tab === 'glasses'
      ? value.glasses
      : value[tab as FacePartKind];

  const handleSelectPart = (id: string | null) => {
    if (tab === 'glasses') {
      onChange({ ...value, glasses: id as GlassesStyle | null });
      return;
    }
    const kind = tab as FacePartKind;
    setSelectedGuide(kind);
    onChange({ ...value, [kind]: id });
  };

  const handleSurprise = () => {
    if (parts.length === 0) return;
    const pick = (kind: FacePartKind, allowNone: boolean) => {
      const list = parts.filter((p) => p.kind === kind);
      if (list.length === 0) return null;
      if (allowNone && Math.random() < 0.12) return null;
      return list[Math.floor(Math.random() * list.length)].id;
    };
    const skin = SKINS[Math.floor(Math.random() * SKINS.length)].hex;
    const glass =
      Math.random() < 0.25
        ? GLASSES[1 + Math.floor(Math.random() * (GLASSES.length - 1))].id
        : null;
    onChange({
      head: pick('head', false),
      hair: pick('hair', true),
      eyes: pick('eyes', false),
      nose: pick('nose', false),
      mouth: pick('mouth', false),
      glasses: glass,
      skin,
      adjust: freshFaceAdjust(),
    });
  };

  const handleResetPlace = () => {
    if (!activeFacePart) return;
    onChange({
      ...value,
      adjust: {
        ...value.adjust,
        [activeFacePart]: { x: 0, y: 0, s: 1 },
      },
    });
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * FACE_STUDIO_W,
      y: ((e.clientY - rect.top) / rect.height) * FACE_STUDIO_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    const boxes = boxesRef.current;

    // Check resize handle on currently highlighted guide box first
    if (selectedGuide) {
      const guideBox = boxes.find((b) => b.kind === selectedGuide);
      if (guideBox) {
        const distHandle = Math.hypot(pt.x - guideBox.hx, pt.y - guideBox.hy);
        if (distHandle <= 26) {
          e.currentTarget.setPointerCapture(e.pointerId);
          const cx = guideBox.x + guideBox.w / 2;
          const cy = guideBox.y + guideBox.h / 2;
          dragRef.current = {
            mode: 'scale',
            kind: guideBox.kind,
            startX: pt.x,
            startY: pt.y,
            startAdj: clampAdjust(value.adjust[guideBox.kind]),
            cx,
            cy,
            startDist: Math.max(12, Math.hypot(pt.x - cx, pt.y - cy)),
          };
          return;
        }
      }
    }

    // Hit test boxes from top layer downward (reverse order: hair, mouth, nose, eyes, head)
    const hitOrder: FacePartKind[] = ['hair', 'mouth', 'nose', 'eyes', 'head'];
    let hit: FacePieceBox | undefined;
    for (const kind of hitOrder) {
      const b = boxes.find((box) => box.kind === kind);
      if (
        b &&
        pt.x >= b.x - 10 &&
        pt.x <= b.x + b.w + 10 &&
        pt.y >= b.y - 10 &&
        pt.y <= b.y + b.h + 10
      ) {
        hit = b;
        break;
      }
    }

    if (hit) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setSelectedGuide(hit.kind);
      setTab(hit.kind);
      dragRef.current = {
        mode: 'move',
        kind: hit.kind,
        startX: pt.x,
        startY: pt.y,
        startAdj: clampAdjust(value.adjust[hit.kind]),
        cx: hit.x + hit.w / 2,
        cy: hit.y + hit.h / 2,
        startDist: 1,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = getCanvasPoint(e);
    if (drag.mode === 'move') {
      const next = clampAdjust({
        x: drag.startAdj.x + (pt.x - drag.startX),
        y: drag.startAdj.y + (pt.y - drag.startY),
        s: drag.startAdj.s,
      });
      onChange({
        ...value,
        adjust: { ...value.adjust, [drag.kind]: next },
      });
    } else {
      const dist = Math.max(12, Math.hypot(pt.x - drag.cx, pt.y - drag.cy));
      const next = clampAdjust({
        ...drag.startAdj,
        s: drag.startAdj.s * (dist / drag.startDist),
      });
      onChange({
        ...value,
        adjust: { ...value.adjust, [drag.kind]: next },
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragRef.current = null;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left: Interactive Face Canvas */}
      <div className="lg:col-span-5 flex flex-col items-center gap-3">
        <div className="w-full max-w-[300px] aspect-square rounded-3xl border-[3px] border-[#2e231d] overflow-hidden bg-[#fffaf0] relative shadow-[0_4px_0_#2e231d]">
          <canvas
            ref={canvasRef}
            width={FACE_STUDIO_W}
            height={FACE_STUDIO_H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
          />
        </div>
        <p className="font-ui text-xs text-[#2e231d]/75 text-center">
          Drag parts on the face to move, or drag the yellow dot to resize.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleSurprise}
            disabled={parts.length === 0}
            className="storybook-btn px-4 rounded-2xl bg-[#fbbf24] text-sm font-bold text-[#2e231d] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Shuffle className="w-4 h-4" />
            <span>Surprise Me!</span>
          </button>
          <button
            type="button"
            onClick={handleResetPlace}
            disabled={!activeFacePart}
            className="storybook-btn px-3.5 rounded-2xl bg-white text-sm font-bold text-[#2e231d] flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Place</span>
          </button>
        </div>
      </div>

      {/* Right: Facial Feature Tabs & Picker */}
      <div className="lg:col-span-7 space-y-3">
        {/* Feature Category Tabs */}
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Facial feature">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.id);
                  if (t.id !== 'glasses') setSelectedGuide(t.id);
                }}
                className={`px-3.5 py-2 rounded-xl border-[2.5px] border-[#2e231d] font-bold text-sm whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e84a3a] text-white shadow-[0_2px_0_#2e231d]'
                    : 'bg-white text-[#2e231d] hover:bg-[#fff2d6]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Parts Grid */}
        <div className="rounded-2xl border-[3px] border-[#2e231d] bg-white p-3 max-h-[235px] overflow-y-auto custom-scrollbar">
          {parts.length === 0 ? (
            <p className="font-ui text-sm font-semibold text-[#2e231d]/70 py-8 text-center">
              Loading facial features...
            </p>
          ) : tab === 'glasses' ? (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {GLASSES.map((g) => {
                const on = g.id === value.glasses;
                const round = g.id?.startsWith('round');
                const blue = g.id?.endsWith('blue');
                return (
                  <button
                    key={g.id ?? 'none'}
                    type="button"
                    onClick={() => handleSelectPart(g.id)}
                    className={`h-16 rounded-xl border-[2.5px] flex flex-col items-center justify-center p-2 cursor-pointer transition-transform active:scale-95 ${
                      on
                        ? 'border-[#e84a3a] bg-[#fff2d6] ring-2 ring-[#fbbf24]'
                        : 'border-[#2e231d]/30 bg-[#fffaf0] hover:border-[#2e231d]'
                    }`}
                  >
                    {g.id ? (
                      <div className="flex items-center gap-1">
                        <span
                          className={`w-5 h-4 border-[2.5px] ${
                            round ? 'rounded-full' : 'rounded-sm'
                          }`}
                          style={{ borderColor: blue ? '#2f62d6' : '#1a120e' }}
                        />
                        <span
                          className={`w-5 h-4 border-[2.5px] ${
                            round ? 'rounded-full' : 'rounded-sm'
                          }`}
                          style={{ borderColor: blue ? '#2f62d6' : '#1a120e' }}
                        />
                      </div>
                    ) : (
                      <span className="font-ui text-xs font-bold text-[#2e231d]">None</span>
                    )}
                    {g.id && (
                      <span className="font-ui text-[10px] font-bold text-[#2e231d]/80 mt-1 truncate max-w-full">
                        {g.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {slots.map((slot, idx) => {
                const on = slot.id === currentSelectedId;
                return (
                  <button
                    key={slot.id ?? 'none'}
                    type="button"
                    aria-label={slot.part ? `${tab} ${idx + 1}` : `No ${tab}`}
                    onClick={() => handleSelectPart(slot.id)}
                    className={`h-16 rounded-xl border-[2.5px] p-1.5 flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                      on
                        ? 'border-[#e84a3a] bg-[#fff2d6] ring-2 ring-[#fbbf24]'
                        : 'border-[#2e231d]/25 bg-[#fffaf0] hover:border-[#2e231d]'
                    }`}
                  >
                    {slot.part ? (
                      <img
                        src={slot.part.src}
                        alt=""
                        loading="lazy"
                        className="max-h-full max-w-full object-contain"
                        draggable={false}
                      />
                    ) : (
                      <span className="font-ui text-xs font-bold text-[#2e231d]">None</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Skin Tone Selector */}
        <div className="rounded-2xl border-[2.5px] border-[#2e231d] bg-[#fff2d6] p-3">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="font-ui text-sm font-bold text-[#2e231d]">
              Skin Colour
            </span>
            <label className="inline-flex items-center gap-2 font-ui text-xs font-bold text-[#2e231d]/80 cursor-pointer">
              <span>Custom</span>
              <input
                type="color"
                value={value.skin}
                onChange={(e) => onChange({ ...value, skin: e.target.value })}
                aria-label="Choose custom skin colour"
                className="w-8 h-7 rounded border-2 border-[#2e231d] cursor-pointer bg-white"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SKINS.map((sw) => {
              const on = value.skin.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.hex}
                  type="button"
                  aria-label={sw.label}
                  title={sw.label}
                  onClick={() => onChange({ ...value, skin: sw.hex })}
                  className={`w-9 h-9 rounded-full border-[2.5px] transition-transform cursor-pointer ${
                    on
                      ? 'border-[#2e231d] ring-4 ring-[#fbbf24] scale-110'
                      : 'border-[#2e231d]/80'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
