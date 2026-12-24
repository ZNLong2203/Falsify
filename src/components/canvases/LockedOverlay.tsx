"use client";

import React from "react";

interface LockedOverlayProps {
  x: number;
  y: number;
  width: number;
  height: number;
  title?: string;
  subtitle?: string;
}

/**
 * Clean non-spoiler SVG curtain rendered during Beat 1 (Bet) so learners
 * commit to their mental model BEFORE Reality is revealed.
 */
export function LockedOverlay({
  x,
  y,
  width,
  height,
  title = "Reality Locked",
  subtitle = "Lock in your bet to test it",
}: LockedOverlayProps) {
  const cx = x + width / 2;
  const cy = y + height / 2;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={12}
        fill="#F8F6F1"
        stroke="#CEC8BC"
        strokeWidth={1.8}
        strokeDasharray="6 5"
      />
      {/* Lock badge circle */}
      <circle cx={cx} cy={cy - 20} r={20} fill="#FFFFFF" stroke="#E4E0D8" strokeWidth={1.5} />
      <g transform={`translate(${cx - 8}, ${cy - 28})`}>
        <rect x="2" y="7" width="12" height="9" rx="2" fill="#0F8A65" fillOpacity={0.18} stroke="#0F8A65" strokeWidth="1.5" />
        <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="#0F8A65" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <text
        x={cx}
        y={cy + 18}
        textAnchor="middle"
        className="fill-[#16161A] font-display text-[13px] font-bold"
      >
        {title}
      </text>
      <text
        x={cx}
        y={cy + 36}
        textAnchor="middle"
        className="fill-[#70707C] text-[11px]"
      >
        {subtitle}
      </text>
    </g>
  );
}
