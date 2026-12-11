import React, { useRef, useState } from 'react';
import { FlipHorizontal2, Maximize2, Minus, Plus } from 'lucide-react';

interface InteractiveSpriteActorProps {
  src: string;
  label: string;
  x: number; // 0..1
  y: number; // 0..1
  scale: number; // 0.45..2.2
  flipX?: boolean;
  zIndex?: number;
  animate?: boolean;
  isSelected: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  onChange: (patch: { x?: number; y?: number; scale?: number; flipX?: boolean }) => void;
}

export const InteractiveSpriteActor: React.FC<InteractiveSpriteActorProps> = ({
  src,
  label,
  x,
  y,
  scale,
  flipX = false,
  zIndex = 2,
  animate = true,
  isSelected,
  stageRef,
  onSelect,
  onChange,
}) => {
  const [, setIsDragging] = useState(false);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    mode: 'drag' | 'pinch' | null;
    startCenterX: number;
    startCenterY: number;
    startX: number;
    startY: number;
    startPinchDist: number;
    startScale: number;
  }>({
    mode: null,
    startCenterX: 0,
    startCenterY: 0,
    startX: x,
    startY: y,
    startPinchDist: 0,
    startScale: scale,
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
        startX: x,
        startY: y,
        startPinchDist: 0,
        startScale: scale,
      };
    } else if (pts.length >= 2) {
      setIsDragging(false);
      gestureRef.current = {
        mode: 'pinch',
        startCenterX: (pts[0].x + pts[1].x) / 2,
        startCenterY: (pts[0].y + pts[1].y) / 2,
        startX: x,
        startY: y,
        startPinchDist: Math.max(10, getPinchDistance(pts[0], pts[1])),
        startScale: scale,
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
        0.4,
        Math.min(2.2, gestureRef.current.startScale * ratio)
      );
      onChange({ scale: nextScale });
    } else if (gestureRef.current.mode === 'drag' && pts.length === 1) {
      const dx = (pts[0].x - gestureRef.current.startCenterX) / rect.width;
      const dy = (pts[0].y - gestureRef.current.startCenterY) / rect.height;
      const nextX = Math.max(0.06, Math.min(0.94, gestureRef.current.startX + dx));
      const nextY = Math.max(0.18, Math.min(0.9, gestureRef.current.startY + dy));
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
    }
  };

  const handleResizeCornerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const startY = e.clientY;
    const startScale = scale;

    const onMove = (ev: PointerEvent) => {
      const delta = (ev.clientX - startX + (ev.clientY - startY)) / 180;
      const nextScale = Math.max(0.4, Math.min(2.2, startScale + delta));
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

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="absolute touch-none select-none cursor-grab active:cursor-grabbing flex flex-col items-center max-w-[28%]"
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        height: '52%',
        zIndex: isSelected ? zIndex + 10 : zIndex,
        transform: `translate(-50%, -50%) scale(${scale})`,
      }}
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
          className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-30"
          style={{ transform: `scale(${1 / Math.max(0.65, scale)})` }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ flipX: !flipX });
            }}
            title="Flip"
            aria-label={`Flip ${label}`}
            className="w-9 h-9 rounded-full border-[2.5px] border-[#2e231d] bg-[#fbbf24] shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <FlipHorizontal2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ scale: Math.max(0.4, scale - 0.14) });
            }}
            title="Smaller"
            aria-label={`Make ${label} smaller`}
            className="w-9 h-9 rounded-full border-[2.5px] border-[#2e231d] bg-white shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <Minus className="w-4 h-4 stroke-[3]" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ scale: Math.min(2.2, scale + 0.14) });
            }}
            title="Bigger"
            aria-label={`Make ${label} bigger`}
            className="w-9 h-9 rounded-full border-[2.5px] border-[#2e231d] bg-white shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      )}

      {isSelected && (
        <button
          type="button"
          onPointerDown={handleResizeCornerDown}
          title="Drag to resize"
          aria-label={`Resize ${label}`}
          style={{ transform: `scale(${1 / Math.max(0.65, scale)})` }}
          className="absolute -bottom-3 -right-3 w-9 h-9 rounded-full border-[2.5px] border-[#2e231d] bg-[#bae6fd] shadow-[0_2px_0_#2e231d] flex items-center justify-center text-[#2e231d] cursor-nwse-resize z-30"
        >
          <Maximize2 className="w-4 h-4 stroke-[2.5]" />
        </button>
      )}

      <div
        className={`h-full w-full flex items-center justify-center pointer-events-none ${
          animate ? 'anim-idle-sway' : ''
        }`}
      >
        <img
          src={src}
          alt={label}
          draggable={false}
          style={{
            transform: flipX ? 'scaleX(-1)' : undefined,
          }}
          className="h-full w-auto max-w-full object-contain pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.35)]"
        />
      </div>
      <span className="mt-1 px-2.5 py-0.5 rounded-full bg-white/90 storybook-border text-xs sm:text-sm font-bold text-[#2e231d] whitespace-nowrap pointer-events-none">
        {label}
      </span>
    </div>
  );
};
