"use client";

import React from "react";
import { LockedOverlay } from "./LockedOverlay";

interface CanvasProps {
  params: Record<string, number>;
  studentEval: (params: Record<string, number>) => number;
  truthEval: (params: Record<string, number>) => number;
  isDivergent: boolean;
  revealed?: boolean;
}

export function BayesCanvas({
  params,
  studentEval,
  truthEval,
  isDivergent,
  revealed = true,
}: CanvasProps) {
  const p = params.p ?? 1;
  const s = params.s ?? 90;
  const c = params.c ?? 90;

  const population = 1000;
  const sick = Math.round((p / 100) * population);
  const healthy = population - sick;
  const truePos = Math.round((s / 100) * sick);
  const falsePos = Math.round(((100 - c) / 100) * healthy);

  const truthPct = truthEval(params);
  const studentPct = Math.max(0, Math.min(100, studentEval(params)));

  // Scale 200 dot matrix (each dot = 5 people) for crisp legibility
  const dotValue = 5;
  const tpDots = Math.max(truePos > 0 ? 1 : 0, Math.round(truePos / dotValue));
  const fpDots = Math.max(falsePos > 0 ? 1 : 0, Math.round(falsePos / dotValue));
  const totalDots = 200;
  const cols = 20;

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 600 280"
        className="h-auto w-full rounded-xl border border-[#E4E0D8] bg-[#FCFBF8]"
        role="img"
        aria-label="Split-reality natural frequency matrix for Bayes theorem"
      >
        {/* Left: 1,000-person natural frequency grid */}
        <text x="24" y="28" className="fill-[#16161A] text-[12px] font-semibold uppercase tracking-wider">
          1,000 People Tested (1 dot = 5 people)
        </text>
        <text x="24" y="45" className="fill-[#4A4A55] font-mono-num text-[11px]">
          {revealed
            ? `${truePos} True Positives vs ${falsePos} False Alarms`
            : `${p}% base rate · ${s}% sens · ${c}% spec`}
        </text>

        <g transform="translate(24, 62)">
          {Array.from({ length: totalDots }).map((_, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            let fill = "#E4E0D8";
            if (revealed) {
              if (idx < tpDots) {
                fill = "#0F8A65"; // True Positive
              } else if (idx < tpDots + fpDots) {
                fill = "#DC2626"; // False Positive
              }
            }
            return (
              <circle
                key={idx}
                cx={col * 13.5 + 5}
                cy={row * 16 + 5}
                r={4.2}
                fill={fill}
                className="transition-all duration-500 ease-out"
              />
            );
          })}
          {!revealed && (
            <LockedOverlay
              x={-4}
              y={10}
              width={276}
              height={138}
              title="Population Results Hidden"
              subtitle="Lock in your bet to count real positives"
            />
          )}
        </g>

        {/* Legend below matrix */}
        <g transform="translate(24, 236)">
          {revealed ? (
            <>
              <circle cx="6" cy="6" r="4.5" fill="#0F8A65" />
              <text x="15" y="10" className="fill-[#0F8A65] text-[10px] font-semibold">
                True + ({truePos})
              </text>
              <circle cx="94" cy="6" r="4.5" fill="#DC2626" />
              <text x="103" y="10" className="fill-[#DC2626] text-[10px] font-semibold">
                False Alarm ({falsePos})
              </text>
              <circle cx="204" cy="6" r="4.5" fill="#E4E0D8" />
              <text x="213" y="10" className="fill-[#70707C] text-[10px]">
                Negative ({Math.max(0, population - truePos - falsePos)})
              </text>
            </>
          ) : (
            <text x="0" y="10" className="fill-[#70707C] text-[10px]">
              1 dot = 5 people · revealed after you bet
            </text>
          )}
        </g>

        {/* Center divider */}
        <line x1="316" y1="22" x2="316" y2="258" stroke="#E4E0D8" strokeWidth={1.5} />

        {/* Right: Probability bar comparison */}
        <text x="340" y="28" className="fill-[#16161A] text-[12px] font-semibold uppercase tracking-wider">
          If You Test Positive: P(Disease | +)
        </text>
        <text x="340" y="45" className="fill-[#4A4A55] font-mono-num text-[11px]">
          {revealed
            ? `${truePos} / (${truePos} + ${falsePos}) = ${truthPct.toFixed(1)}%`
            : "Compare your bet against reality"}
        </text>

        {/* Emerald bar: Reality (locked when !revealed) */}
        <text x="340" y="92" className="fill-[#0F8A65] text-[11px] font-semibold">
          Reality (Bayes)
        </text>
        <text x="572" y="92" textAnchor="end" className="fill-[#0F8A65] font-mono-num text-[12px] font-bold">
          {revealed ? `${truthPct.toFixed(1)}%` : "??.?%"}
        </text>
        <rect
          x="340"
          y="100"
          width="232"
          height="26"
          rx={6}
          fill={revealed ? "#E9F7F2" : "#F1EDE5"}
          stroke={revealed ? "#A7DEC9" : "#CEC8BC"}
          strokeDasharray={revealed ? undefined : "4 3"}
        />
        {revealed ? (
          <rect
            x="340"
            y="100"
            width={Math.max(4, (truthPct / 100) * 232)}
            height="26"
            rx={6}
            fill="#0F8A65"
            className="transition-all duration-500 ease-out"
          />
        ) : (
          <text x="456" y="117" textAnchor="middle" className="fill-[#70707C] text-[10px] font-medium">
            Hidden until you stress-test
          </text>
        )}

        {/* Amber bar: Student Rule */}
        <text x="340" y="160" className="fill-[#D95D24] text-[11px] font-semibold">
          Your Bet
        </text>
        <text x="572" y="160" textAnchor="end" className="fill-[#D95D24] font-mono-num text-[12px] font-bold">
          {studentPct.toFixed(1)}%
        </text>
        <rect x="340" y="168" width="232" height="26" rx={6} fill="#FFF2EA" stroke="#F4C1A5" />
        <rect
          x="340"
          y="168"
          width={Math.max(4, (studentPct / 100) * 232)}
          height="26"
          rx={6}
          fill="#D95D24"
          fillOpacity={0.88}
          className="transition-all duration-500 ease-out"
        />

        {/* Verdict pill */}
        {!revealed ? (
          <g>
            <rect x="340" y="220" width="232" height="32" rx={8} fill="#F1EDE5" stroke="#E4E0D8" />
            <text
              x="456"
              y="240"
              textAnchor="middle"
              className="fill-[#4A4A55] text-[11px] font-semibold"
            >
              Ready — press Lock In &amp; Stress-Test
            </text>
          </g>
        ) : isDivergent ? (
          <g>
            <rect x="340" y="220" width="232" height="32" rx={8} fill="#FEF2F2" stroke="#FECACA" />
            <text
              x="456"
              y="240"
              textAnchor="middle"
              className="fill-[#DC2626] font-mono-num text-[11px] font-semibold"
            >
              Error: {Math.abs(studentPct - truthPct).toFixed(1)} percentage points off
            </text>
          </g>
        ) : (
          <g>
            <rect x="340" y="220" width="232" height="32" rx={8} fill="#E9F7F2" stroke="#A7DEC9" />
            <text
              x="456"
              y="240"
              textAnchor="middle"
              className="fill-[#0F8A65] font-mono-num text-[11px] font-semibold"
            >
              Matches Bayes! ({p}% base rate)
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
