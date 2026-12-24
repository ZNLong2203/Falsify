"use client";

import React from "react";
import { LockedOverlay } from "./LockedOverlay";

interface CanvasProps {
  params: Record<string, number>;
  studentEval: (params: Record<string, number>) => number;
  truthEval: (params: Record<string, number>) => number;
  studentLabel: string;
  isDivergent: boolean;
  revealed?: boolean;
}

export function ScalingCanvas({
  params,
  studentEval,
  truthEval,
  studentLabel,
  isDivergent,
  revealed = true,
}: CanvasProps) {
  const k = Math.max(0.5, params.k ?? 2);
  const A0 = Math.max(1, params.A0 ?? 1);
  const studentArea = Math.max(0, studentEval(params));
  const truthArea = Math.max(0, truthEval(params));

  const maxArea = Math.max(studentArea, truthArea, A0 * 4, 1);
  const truthSide = Math.sqrt(truthArea / maxArea) * 165;
  const studentSide = Math.sqrt(Math.max(studentArea, 0.01) / maxArea) * 165;
  const baseSide = Math.sqrt(A0 / maxArea) * 165;

  const gridCount = Math.min(Math.max(Math.round(k), 1), 6);
  const showTiles = k >= 1 && Number.isInteger(k * 2) && k <= 4;
  const originX = 56;
  const originY = 236;

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 600 280"
        className="h-auto w-full rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] scientific-grid"
        role="img"
        aria-label="Split-reality area scaling visualization"
      >
        {/* Reality panel (left) */}
        <text x="56" y="28" className="fill-[#0F8A65] text-[12px] font-semibold tracking-wide">
          {revealed ? "REALITY (True Area = k² · A₀)" : `CHALLENGE (Scale k = ${k}×)`}
        </text>
        <text x="56" y="45" className="fill-[#4A4A55] font-mono-num text-[11px]">
          {revealed
            ? `${truthArea.toFixed(1)} m² (${(truthArea / A0).toFixed(1)}× base)`
            : `Base A₀ = ${A0} m² · area hidden`}
        </text>

        {revealed ? (
          <>
            {/* Emerald True Square */}
            <rect
              x={originX}
              y={originY - truthSide}
              width={truthSide}
              height={truthSide}
              rx={3}
              fill="rgba(15, 138, 101, 0.14)"
              stroke="#0F8A65"
              strokeWidth={2.5}
              className="transition-all duration-500 ease-out"
            />

            {/* Tiling grid inside truth square */}
            {showTiles &&
              Array.from({ length: gridCount - 1 }).map((_, idx) => {
                const frac = (idx + 1) / k;
                if (frac >= 1) return null;
                const offset = frac * truthSide;
                return (
                  <g key={idx}>
                    <line
                      x1={originX + offset}
                      y1={originY - truthSide}
                      x2={originX + offset}
                      y2={originY}
                      stroke="#0F8A65"
                      strokeOpacity={0.32}
                      strokeDasharray="3 3"
                    />
                    <line
                      x1={originX}
                      y1={originY - offset}
                      x2={originX + truthSide}
                      y2={originY - offset}
                      stroke="#0F8A65"
                      strokeOpacity={0.32}
                      strokeDasharray="3 3"
                    />
                  </g>
                );
              })}

            {/* Original 1×A0 unit reference corner */}
            <rect
              x={originX}
              y={originY - baseSide}
              width={baseSide}
              height={baseSide}
              fill="rgba(14, 116, 144, 0.22)"
              stroke="#0E7490"
              strokeWidth={1.5}
            />
            {baseSide >= 26 && (
              <text
                x={originX + baseSide / 2}
                y={originY - baseSide / 2 + 4}
                textAnchor="middle"
                className="fill-[#0E7490] font-mono-num text-[10px] font-semibold"
              >
                A₀
              </text>
            )}

            {/* Dimension labels */}
            <text
              x={originX + truthSide / 2}
              y={originY + 18}
              textAnchor="middle"
              className="fill-[#16161A] font-mono-num text-[11px] font-medium"
            >
              width × {k}
            </text>
            <text
              x={originX - 10}
              y={originY - truthSide / 2}
              textAnchor="end"
              transform={`rotate(-90 ${originX - 14} ${originY - truthSide / 2})`}
              className="fill-[#16161A] font-mono-num text-[11px] font-medium"
            >
              height × {k}
            </text>
          </>
        ) : (
          <LockedOverlay
            x={34}
            y={64}
            width={236}
            height={186}
            title="Real Grid Locked"
            subtitle="Press Stress-Test to tile the true shape"
          />
        )}

        {/* Center divider */}
        <line x1="296" y1="22" x2="296" y2="258" stroke="#E4E0D8" strokeWidth={1.5} />

        {/* Split-Reality overlay panel (right) */}
        <text x="330" y="28" className="fill-[#D95D24] text-[12px] font-semibold uppercase tracking-wider">
          {revealed ? "Overlay: Your Rule vs Reality" : "Your Bet Prediction"}
        </text>
        <text x="330" y="45" className="fill-[#4A4A55] font-mono-num text-[11px]">
          {`Predicted: ${studentArea.toFixed(1)} m²${studentLabel ? ` (${studentLabel.length > 14 ? `${studentLabel.slice(0, 13)}…` : studentLabel})` : ""}`}
        </text>

        {/* Emerald True background (only when revealed) */}
        {revealed && (
          <rect
            x="338"
            y={originY - truthSide}
            width={truthSide}
            height={truthSide}
            rx={3}
            fill={isDivergent ? "rgba(220, 38, 38, 0.09)" : "rgba(15, 138, 101, 0.14)"}
            stroke="#0F8A65"
            strokeWidth={2.2}
            className="transition-all duration-500 ease-out"
          />
        )}

        {/* Amber Student Ghost square */}
        <rect
          x="338"
          y={originY - studentSide}
          width={studentSide}
          height={studentSide}
          rx={3}
          fill="rgba(217, 93, 36, 0.22)"
          stroke="#D95D24"
          strokeWidth={2.5}
          strokeDasharray="6 4"
          className="transition-all duration-500 ease-out"
        />

        {/* Status badge */}
        {!revealed ? (
          <g>
            <rect x="338" y="246" width="224" height="24" rx={6} fill="#F1EDE5" stroke="#E4E0D8" />
            <text
              x="450"
              y="262"
              textAnchor="middle"
              className="fill-[#4A4A55] font-mono-num text-[11px] font-semibold"
            >
              Your bet predicts {studentArea.toFixed(1)} m²
            </text>
          </g>
        ) : isDivergent ? (
          <g>
            <rect x="338" y="246" width="224" height="24" rx={6} fill="#FEF2F2" stroke="#FECACA" />
            <text
              x="450"
              y="262"
              textAnchor="middle"
              className="fill-[#DC2626] font-mono-num text-[11px] font-semibold"
            >
              {truthArea > studentArea
                ? `Missing ${(truthArea - studentArea).toFixed(1)} m² of real area`
                : `Overshoots by ${(studentArea - truthArea).toFixed(1)} m²`}
            </text>
          </g>
        ) : (
          <g>
            <rect x="338" y="246" width="224" height="24" rx={6} fill="#E9F7F2" stroke="#A7DEC9" />
            <text
              x="450"
              y="262"
              textAnchor="middle"
              className="fill-[#0F8A65] font-mono-num text-[11px] font-semibold"
            >
              Exact match at k = {k}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
