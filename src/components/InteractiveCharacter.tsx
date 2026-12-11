import React, { useRef, useState } from 'react';
import { FlipHorizontal2, Maximize2, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Character, PlacedCharacter } from '../types';

interface InteractiveCharacterProps {
  character: Character;
  placed: PlacedCharacter;
  isSelected: boolean;
  danceMode?: boolean;
  canRemove?: boolean;
  animIndex?: number;
  stageRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  onChange: (patch: Partial<PlacedCharacter>) => void;
  onEdit: () => void;
  onRemove?: () => void;
}

export const InteractiveCharacter: React.FC<InteractiveCharacterProps> = ({
  character,
  placed,
  isSelected,
  danceMode = false,
  canRemove = false,
  animIndex = 0,
  stageRef,
  onSelect,
  onChange,
  onEdit,
  onRemove,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    mode: 'drag' | 'pinch' | null;
    startCenterX: number;
    startCenterY: number;
    startPlacedX: number;
    startPlacedY: number;
    startPinchDist: number;
    startScale: number;
  }>({
    mode: null,
    startCenterX: 0,
    startCenterY: 0,
    startPlacedX: placed.x,
    startPlacedY: placed.y,
    startPinchDist: 0,
    startScale: placed.scale,
  });

  const getPinchDistance = (
    a: { x: number; y: number },
    b: { x: number; y: number }
  ) => Math.hypot(a.x - b.x, a.y - b.y);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onSelect();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      setIsDragging(true);
      gestureRef.current = {
        mode: 'drag',
        startCenterX: pts[0].x,
        startCenterY: pts[0].y,
        startPlacedX: placed.x,
        startPlacedY: placed.y,
        startPinchDist: 0,
        startScale: placed.scale,
      };
    } else if (pts.length >= 2) {
      setIsDragging(false);
      gestureRef.current = {
        mode: 'pinch',
        startCenterX: (pts[0].x + pts[1].x) / 2,
        startCenterY: (pts[0].y + pts[1].y) / 2,
        startPlacedX: placed.x,
        startPlacedY: placed.y,
        startPinchDist: Math.max(10, getPinchDistance(pts[0], pts[1])),
        startScale: placed.scale,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const pts = Array.from(pointersRef.current.values());
    if (gestureRef.current.mode === 'pinch' && pts.length >= 2) {
      const dist = Math.max(10, getPinchDistance(pts[0], pts[1]));
      const ratio = dist / gestureRef.current.startPinchDist;
      const nextScale = Math.max(
        0.45,
        Math.min(2.2, gestureRef.current.startScale * ratio)
      );
      onChange({ scale: nextScale });
    } else if (gestureRef.current.mode === 'drag' && pts.length === 1) {
      const dx = (pts[0].x - gestureRef.current.startCenterX) / rect.width;
      const dy = (pts[0].y - gestureRef.current.startCenterY) / rect.height;
      const nextX = Math.max(
        0.07,
        Math.min(0.93, gestureRef.current.startPlacedX + dx)
      );
      const nextY = Math.max(
        0.18,
        Math.min(0.88, gestureRef.current.startPlacedY + dy)
      );
      onChange({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (pointersRef.current.size === 0) {
      gestureRef.current.mode = null;
      setIsDragging(false);
    } else if (pointersRef.current.size === 1) {
      const [pt] = Array.from(pointersRef.current.values());
      gestureRef.current = {
        mode: 'drag',
        startCenterX: pt.x,
        startCenterY: pt.y,
        startPlacedX: placed.x,
        startPlacedY: placed.y,
        startPinchDist: 0,
        startScale: placed.scale,
      };
    }
  };

  const handleResizeCornerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    const startScale = placed.scale;

    const onMove = (ev: PointerEvent) => {
      const delta = (ev.clientX - startX + (ev.clientY - startY)) / 180;
      const nextScale = Math.max(0.45, Math.min(2.2, startScale + delta));
      onChange({ scale: nextScale });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const baseW = 156;
  const baseH = 190;
  const bodyScale = character.bodyScale ?? 1.0;
  const headWidth = baseW * 0.56 * character.baseHeadScale * character.headScale;
  const neckLeftPct = (0.5 + (character.neckX - 0.5) * bodyScale) * 100;
  const neckTopPct = (0.5 + (character.neckY - 0.5) * bodyScale) * 100;
  const delaySec = `${(animIndex % 6) * 0.16}s`;
  const bodySrc = character.recoloredBodyDataUrl || character.bodySrc;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        left: `${placed.x * 100}%`,
        top: `${placed.y * 100}%`,
        width: `${baseW}px`,
        height: `${baseH}px`,
        zIndex: placed.zIndex,
        transform: `translate(-50%, -50%) scale(${placed.scale})`,
      }}
      className="absolute touch-none select-none cursor-grab active:cursor-grabbing"
    >
      {isSelected && (
        <div
          className="absolute -inset-2 rounded-3xl border-[3px] border-dashed border-[#2e231d] bg-white/10 pointer-events-none"
          style={{
            boxShadow: '0 0 0 3px rgba(251, 191, 36, 0.85)',
          }}
        />
      )}

      {isSelected && (
        <div
          className="absolute -top-13 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-30"
          style={{ transform: `scale(${1 / Math.max(0.65, placed.scale)})` }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ flipX: !placed.flipX });
            }}
            title="Flip"
            aria-label="Flip Character"
            className="w-10 h-10 rounded-full border-[2.5px] border-[#2e231d] bg-[#fbbf24] shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <FlipHorizontal2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ scale: Math.max(0.45, placed.scale - 0.14) });
            }}
            title="Smaller"
            aria-label="Make Smaller"
            className="w-10 h-10 rounded-full border-[2.5px] border-[#2e231d] bg-white shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <Minus className="w-4 h-4 stroke-[3]" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ scale: Math.min(2.2, placed.scale + 0.14) });
            }}
            title="Bigger"
            aria-label="Make Bigger"
            className="w-10 h-10 rounded-full border-[2.5px] border-[#2e231d] bg-white shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            title="Edit Character"
            aria-label="Edit Character"
            className="w-10 h-10 rounded-full border-[2.5px] border-[#2e231d] bg-[#bae6fd] shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          {canRemove && onRemove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              title="Remove from page"
              aria-label="Remove from page"
              className="w-10 h-10 rounded-full border-[2.5px] border-[#2e231d] bg-[#fee2e2] shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#dc2626] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {isSelected && (
        <button
          type="button"
          onPointerDown={handleResizeCornerDown}
          title="Drag to resize"
          aria-label="Resize handle"
          style={{ transform: `scale(${1 / Math.max(0.65, placed.scale)})` }}
          className="absolute -bottom-4 -right-4 w-10 h-10 rounded-full border-[2.5px] border-[#2e231d] bg-[#bae6fd] shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-nwse-resize z-30"
        >
          <Maximize2 className="w-4 h-4 stroke-[2.5]" />
        </button>
      )}

      {/* Flip Wrapper */}
      <div
        className="w-full h-full relative"
        style={{
          transform: placed.flipX ? 'scaleX(-1)' : undefined,
        }}
      >
        <div
          className={`w-full h-full relative ${
            danceMode
              ? 'anim-dance-hop'
              : isDragging
              ? 'anim-step-bounce'
              : 'anim-idle-sway'
          }`}
          style={{ animationDelay: delaySec }}
        >
          <div
            style={{
              top: `${(0.5 + 0.47 * bodyScale) * 100}%`,
              width: `${56 * bodyScale}%`,
              height: `${Math.max(8, 16 * bodyScale)}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute left-1/2 rounded-full bg-[#2e231d]/20 blur-[1px]"
          />

          <div
            className={`w-full h-full relative ${
              danceMode ? 'anim-dance-body' : 'anim-breathe'
            }`}
            style={{ animationDelay: delaySec }}
          >
            <img
              src={bodySrc}
              alt={character.name}
              draggable={false}
              style={{
                transform: `scale(${bodyScale})`,
                transformOrigin: 'center center',
              }}
              className="w-full h-full object-contain pointer-events-none drop-shadow-[0_3px_0_rgba(46,35,29,0.2)]"
            />
            <div
              style={{
                left: `calc(${neckLeftPct}% + ${character.headOffsetX * 0.78}px)`,
                top: `calc(${neckTopPct}% + ${character.headOffsetY * 0.78}px)`,
                width: `${headWidth}px`,
                transform: `translate(-50%, -84%) rotate(${character.headTilt}deg)`,
              }}
              className="absolute pointer-events-none"
            >
              <div
                className={danceMode ? 'anim-dance-head' : 'anim-head-bob'}
                style={{ animationDelay: delaySec }}
              >
                <img
                  src={character.headDataUrl}
                  alt={`${character.name} face`}
                  draggable={false}
                  className="w-full h-auto object-contain drop-shadow-[0_3px_2px_rgba(46,35,29,0.28)]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {isSelected && character.name && (
        <div
          className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-xl border-2 border-[#2e231d] bg-[#fff9ee] text-sm font-bold text-[#2e231d] whitespace-nowrap shadow-[0_2px_0_#2e231d]"
          style={{ transform: `scale(${1 / Math.max(0.7, placed.scale)})` }}
        >
          {character.name}
        </div>
      )}
    </div>
  );
};
