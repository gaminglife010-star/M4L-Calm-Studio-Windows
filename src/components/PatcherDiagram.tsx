import React from 'react';
import { GenrePreset, M4LObjectNode } from '../audio/genres';

interface PatcherDiagramProps {
  genre: GenrePreset;
  selectedNodeId: string | null;
  onSelectNode: (node: M4LObjectNode) => void;
}

const ROLE_STYLES: Record<M4LObjectNode['role'], { border: string; header: string; label: string }> = {
  control: { border: '#E59F36', header: '#2F271B', label: 'Live UI Control' },
  logic: { border: '#60A5FA', header: '#1B2533', label: 'Max JS / Clock' },
  midi: { border: '#A78BFA', header: '#252033', label: 'MIDI Routing' },
  dsp: { border: '#34D399', header: '#192B25', label: 'MSP Audio DSP' },
  liveapi: { border: '#F59E0B', header: '#2B2218', label: 'Ableton Live API' },
};

export const PatcherDiagram: React.FC<PatcherDiagramProps> = ({
  genre,
  selectedNodeId,
  onSelectNode,
}) => {
  const nodeMap = new Map<string, M4LObjectNode>();
  genre.m4lNodes.forEach((n) => nodeMap.set(n.id, n));

  const boxWidth = 152;
  const boxHeight = 46;

  return (
    <div className="relative w-full overflow-x-auto rounded-md border border-[#2A2D36] bg-[#141518] p-4">
      <svg viewBox="0 0 580 375" className="w-full min-w-[540px] h-[340px]">
        <defs>
          <pattern id="m4l-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1C1E25" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="580" height="375" fill="url(#m4l-grid)" rx="6" />

        {/* Patchcords */}
        {genre.m4lConnections.map((conn, idx) => {
          const src = nodeMap.get(conn.from);
          const dst = nodeMap.get(conn.to);
          if (!src || !dst) return null;

          const x1 = src.x + 28 + conn.outlet * 32;
          const y1 = src.y + boxHeight;
          const x2 = dst.x + 28 + conn.inlet * 32;
          const y2 = dst.y;
          const midY = (y1 + y2) / 2;

          const isDsp = src.role === 'dsp' || dst.role === 'dsp';
          return (
            <path
              key={`${conn.from}-${conn.to}-${idx}`}
              d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
              fill="none"
              stroke={isDsp ? '#34D399' : '#6B7280'}
              strokeWidth={isDsp ? 2 : 1.5}
              strokeDasharray={isDsp ? '5 3' : undefined}
              opacity={0.8}
            />
          );
        })}

        {/* Max Object Boxes */}
        {genre.m4lNodes.map((node) => {
          const style = ROLE_STYLES[node.role];
          const isSelected = selectedNodeId === node.id;

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              onClick={() => onSelectNode(node)}
              className="cursor-pointer"
            >
              <rect
                width={boxWidth}
                height={boxHeight}
                rx="4"
                fill="#1D2027"
                stroke={isSelected ? '#FFFFFF' : style.border}
                strokeWidth={isSelected ? 1.8 : 1.2}
              />
              <rect width={boxWidth} height="16" rx="4" fill={style.header} />
              <text
                x="8"
                y="11"
                fill="#9CA3AF"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.maxClass}
              </text>
              <text
                x="8"
                y="33"
                fill="#F3F4F6"
                fontSize="11"
                fontWeight="500"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.label}
              </text>
              {/* Inlet / Outlet ports */}
              <circle cx="28" cy="0" r="3" fill="#4B5563" />
              <circle cx="60" cy="0" r="3" fill="#4B5563" />
              <circle cx="28" cy={boxHeight} r="3" fill={style.border} />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
