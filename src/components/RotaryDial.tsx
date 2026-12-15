import React, { useRef } from 'react';

interface RotaryDialProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  formatValue?: (val: number) => string;
  onChange: (val: number) => void;
  accentColor?: string;
}

export const RotaryDial: React.FC<RotaryDialProps> = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  defaultValue,
  formatValue,
  onChange,
  accentColor = '#E59F36',
}) => {
  const dragStartRef = useRef<{ y: number; val: number } | null>(null);
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));

  // 270-degree sweep from -135deg to +135deg
  const startAngle = -135;
  const sweepAngle = 270;
  const currentAngle = startAngle + ratio * sweepAngle;

  const radius = 21;
  const cx = 28;
  const cy = 28;

  const polarToCartesian = (angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number) => {
    const start = polarToCartesian(endDeg);
    const end = polarToCartesian(startDeg);
    const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, val: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dy = dragStartRef.current.y - e.clientY;
    const range = max - min;
    const delta = (dy / 130) * range;
    const raw = Math.max(min, Math.min(max, dragStartRef.current.val + delta));
    const snapped = Math.round(raw / step) * step;
    onChange(Number(snapped.toFixed(4)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleDoubleClick = () => {
    if (defaultValue !== undefined) {
      onChange(defaultValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const bigStep = (max - min) * 0.05;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(Math.min(max, Number((value + Math.max(step, bigStep)).toFixed(4))));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(Math.max(min, Number((value - Math.max(step, bigStep)).toFixed(4))));
    }
  };

  const pointerEnd = polarToCartesian(currentAngle);
  const pointerInner = {
    x: cx + (radius - 9) * Math.cos(((currentAngle - 90) * Math.PI) / 180),
    y: cy + (radius - 9) * Math.sin(((currentAngle - 90) * Math.PI) / 180),
  };

  const displayText = formatValue ? formatValue(value) : `${Math.round(ratio * 100)}%`;

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <span className="text-[11px] font-medium text-[#9CA3AF] tracking-wide whitespace-nowrap">
        {label}
      </span>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onKeyDown={handleKeyDown}
        title="Drag vertically to adjust · Double-click to reset"
        className="relative w-14 h-14 flex items-center justify-center cursor-ns-resize rounded-md focus-visible:outline-2 focus-visible:outline-[#E59F36]"
      >
        <svg width="56" height="56" viewBox="0 0 56 56" className="overflow-visible">
          {/* Background track arc */}
          <path
            d={describeArc(startAngle, startAngle + sweepAngle)}
            fill="none"
            stroke="#2D313B"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Active value arc */}
          {ratio > 0.005 && (
            <path
              d={describeArc(startAngle, currentAngle)}
              fill="none"
              stroke={accentColor}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}
          {/* Inner dial cap */}
          <circle cx={cx} cy={cy} r="15" fill="#21242B" stroke="#343844" strokeWidth="1" />
          {/* Pointer line */}
          <line
            x1={pointerInner.x}
            y1={pointerInner.y}
            x2={pointerEnd.x}
            y2={pointerEnd.y}
            stroke="#F3F4F6"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="font-mono text-[11px] text-[#E6E8EC] tabular-nums whitespace-nowrap">
        {displayText}
      </span>
    </div>
  );
};
