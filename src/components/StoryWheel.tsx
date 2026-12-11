import React, { useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { GENRES, GenreInfo } from '../data/storyData';
import { StoryGenre } from '../types';

interface StoryWheelProps {
  title?: string;
  subtitle?: string;
  selectedGenre?: StoryGenre | null;
  onResult: (genre: StoryGenre) => void;
  compact?: boolean;
  actionLabel?: string;
}

function playWheelTick(ctx: AudioContext, pitch = 680) {
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.035);

    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
  } catch {
    // ignore audio errors
  }
}

function playLandingChime(ctx: AudioContext) {
  try {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  } catch {
    // ignore audio errors
  }
}

export const StoryWheel: React.FC<StoryWheelProps> = ({
  title = 'Magic Story Wheel',
  subtitle = 'Tap SPIN to see where the story takes you next!',
  selectedGenre = null,
  onResult,
  compact = false,
  actionLabel = 'Continue Story!',
}) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [landedGenre, setLandedGenre] = useState<GenreInfo | null>(
    selectedGenre ? GENRES.find((g) => g.id === selectedGenre) || null : null
  );
  const spinTimerRef = useRef<number | null>(null);
  const tickTimersRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const sliceAngle = 360 / GENRES.length; // 60 deg per slice

  const clearTicks = () => {
    tickTimersRef.current.forEach((id) => window.clearTimeout(id));
    tickTimersRef.current = [];
  };

  const scheduleSpinTicks = () => {
    clearTicks();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    // Schedule ~24 ticks over 2.55s, spacing them out as the wheel slows down
    const totalTicks = 24;
    for (let i = 0; i < totalTicks; i++) {
      const progress = i / totalTicks;
      // Ease-in time spacing so ticks are rapid at start and slow near the end
      const delayMs = Math.round(Math.pow(progress, 1.75) * 2480);
      const timerId = window.setTimeout(() => {
        playWheelTick(ctx, 740 - progress * 200);
      }, delayMs);
      tickTimersRef.current.push(timerId);
    }

    const chimeId = window.setTimeout(() => {
      playLandingChime(ctx);
    }, 2620);
    tickTimersRef.current.push(chimeId);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setLandedGenre(null);
    scheduleSpinTicks();

    const winIndex = Math.floor(Math.random() * GENRES.length);
    const chosen = GENRES[winIndex];

    const sliceCenter = winIndex * sliceAngle + sliceAngle / 2;
    const jitter = (Math.random() - 0.5) * 28;
    const targetMod = (360 - sliceCenter + jitter + 360) % 360;
    const currentMod = rotation % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const extraSpins = 360 * (4 + Math.floor(Math.random() * 2));
    const nextRotation = rotation + extraSpins + delta;

    setRotation(nextRotation);

    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    spinTimerRef.current = window.setTimeout(() => {
      setIsSpinning(false);
      setLandedGenre(chosen);
      if (compact) {
        onResult(chosen.id);
      }
    }, 2650);
  };

  const size = compact ? 300 : 410;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 12;

  return (
    <div className="flex flex-col items-center text-center select-none">
      {!compact && (
        <>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2e231d] mb-1">
            {title}
          </h2>
          <p className="text-base sm:text-lg text-[#5c493e] mb-4">{subtitle}</p>
        </>
      )}

      <div className="relative flex items-center justify-center my-1 max-w-full">
        {/* Top Pointer */}
        <div
          className="absolute -top-3.5 z-20 drop-shadow"
          style={{
            width: 0,
            height: 0,
            borderLeft: '16px solid transparent',
            borderRight: '16px solid transparent',
            borderTop: '28px solid #2e231d',
          }}
        />
        <div
          className="absolute -top-3 z-20"
          style={{
            width: 0,
            height: 0,
            borderLeft: '12px solid transparent',
            borderRight: '12px solid transparent',
            borderTop: '21px solid #fbbf24',
          }}
        />

        {/* Spinning SVG Wheel */}
        <div
          className="max-w-full"
          style={{
            width: size,
            height: size,
            transform: `rotate(${rotation}deg)`,
            transition: isSpinning
              ? 'transform 2.6s cubic-bezier(0.15, 0.85, 0.2, 1)'
              : 'none',
          }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="drop-shadow-md max-w-full h-auto"
          >
            <circle cx={cx} cy={cy} r={r + 5} fill="#2e231d" />
            {GENRES.map((genre, i) => {
              const startDeg = i * sliceAngle - 90;
              const endDeg = (i + 1) * sliceAngle - 90;
              const startRad = (startDeg * Math.PI) / 180;
              const endRad = (endDeg * Math.PI) / 180;
              const x1 = cx + r * Math.cos(startRad);
              const y1 = cy + r * Math.sin(startRad);
              const x2 = cx + r * Math.cos(endRad);
              const y2 = cy + r * Math.sin(endRad);
              const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;

              const midDeg = startDeg + sliceAngle / 2;
              const midRad = (midDeg * Math.PI) / 180;
              const labelR = r * 0.64;
              const lx = cx + labelR * Math.cos(midRad);
              const ly = cy + labelR * Math.sin(midRad);

              return (
                <g key={genre.id}>
                  <path
                    d={d}
                    fill={genre.color}
                    stroke="#2e231d"
                    strokeWidth="3"
                  />
                  <g transform={`translate(${lx}, ${ly}) rotate(${midDeg + 90})`}>
                    <text
                      x="0"
                      y="-9"
                      textAnchor="middle"
                      fontSize={compact ? '18' : '24'}
                    >
                      {genre.emoji}
                    </text>
                    <text
                      x="0"
                      y="14"
                      textAnchor="middle"
                      fill={genre.textColor}
                      fontSize={compact ? '14' : '18'}
                      fontWeight="bold"
                      fontFamily="'KG Perfect Penmanship', 'Patrick Hand', sans-serif"
                    >
                      {genre.label}
                    </text>
                  </g>
                </g>
              );
            })}
            <circle
              cx={cx}
              cy={cy}
              r={compact ? 22 : 28}
              fill="#fff9ee"
              stroke="#2e231d"
              strokeWidth="3.5"
            />
            <text
              x={cx}
              y={cy + 6}
              textAnchor="middle"
              fontSize={compact ? '16' : '22'}
            >
              ★
            </text>
          </svg>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-col items-center gap-2">
        {!landedGenre || compact ? (
          <button
            type="button"
            onClick={handleSpin}
            disabled={isSpinning}
            className="storybook-btn bg-[#fbbf24] hover:bg-[#f59e0b] text-[#2e231d] font-bold px-8 py-3 rounded-2xl text-xl sm:text-2xl flex items-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            {isSpinning
              ? 'Spinning...'
              : landedGenre
              ? `Spin Again (${landedGenre.label})`
              : 'SPIN THE WHEEL!'}
          </button>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div
              className="px-6 py-2 rounded-full storybook-border font-bold text-2xl"
              style={{
                backgroundColor: landedGenre.color,
                color: landedGenre.textColor,
              }}
            >
              {landedGenre.emoji} {landedGenre.label}!
            </div>
            <button
              type="button"
              onClick={() => onResult(landedGenre.id)}
              className="storybook-btn bg-[#16a34a] hover:bg-[#15803d] text-white font-bold px-9 py-3.5 rounded-2xl text-2xl"
            >
              {actionLabel} →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
