import React, { useState, useRef, useCallback } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  alt?: string;
  className?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Kondisi 0% (Sebelum)',
  afterLabel = 'Hasil / Progres',
  alt = 'Perbandingan foto pembangunan desa',
  className = ''
}) => {
  const [position, setPosition] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    updateFromClientX(e.clientX);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on unsupported elements
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="group"
        aria-label="Perbandingan foto sebelum dan sesudah pembangunan"
        className="relative w-full h-56 sm:h-72 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 select-none cursor-ew-resize touch-none shadow-sm"
      >
        {/* After Image (Full Background) */}
        <img
          src={afterSrc}
          alt={`${alt} - ${afterLabel}`}
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Before Image (Clipped to Slider Position) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={`${alt} - ${beforeLabel}`}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Stage Badges */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[10px] font-bold backdrop-blur-md border border-white/15">
            {beforeLabel}
          </span>
        </div>
        <div className="absolute top-3 right-3 z-10 pointer-events-none">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-700/90 text-white text-[10px] font-bold backdrop-blur-md border border-emerald-300/30">
            {afterLabel}
          </span>
        </div>

        {/* Vertical Divider Line & Handle */}
        <div
          className="absolute top-0 bottom-0 z-20 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.65)] pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-slate-900 shadow-lg border-2 border-emerald-600 flex items-center justify-center">
            <MoveHorizontal className="w-4 h-4 text-emerald-700" />
          </div>
        </div>
      </div>

      {/* Accessible Keyboard & Fine Range Control */}
      <div className="flex items-center gap-3 px-1">
        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
          Geser Perbandingan
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(position)}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Persentase posisi pembanding foto sebelum dan sesudah"
          className="w-full accent-emerald-600 cursor-pointer h-1.5"
        />
        <span className="text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums w-9 text-right shrink-0">
          {Math.round(position)}%
        </span>
      </div>
    </div>
  );
};
