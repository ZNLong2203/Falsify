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

export function CircuitsCanvas({
  params,
  studentEval,
  truthEval,
  isDivergent,
  revealed = true,
}: CanvasProps) {
  const V = params.V ?? 12;
  const R1 = params.R1 ?? 6;
  const R2 = params.R2 ?? 6;

  const truthI = Math.max(0.01, truthEval(params));
  const studentI = Math.max(0.01, studentEval(params));
  const reqTruth = V / truthI;

  const truthDuration = Math.max(0.45, 2.4 / Math.max(truthI / 2, 0.5));
  const studentDuration = Math.max(0.45, 2.4 / Math.max(studentI / 2, 0.5));

  const truthGlow = Math.min(1, truthI / 6);
  const studentGlow = Math.min(1, studentI / 6);

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 600 280"
        className="h-auto w-full rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] scientific-grid"
        role="img"
        aria-label="Split-reality parallel DC circuit comparison"
      >
        {/* Left: Real Circuit */}
        <g>
          <text x="150" y="28" textAnchor="middle" className={revealed ? "fill-[#0F8A65] text-[12px] font-semibold uppercase tracking-wider" : "fill-[#16161A] text-[12px] font-semibold uppercase tracking-wider"}>
            {revealed ? "Reality (Parallel Conductance)" : "Parallel Circuit Setup"}
          </text>
          <text x="150" y="45" textAnchor="middle" className="fill-[#4A4A55] font-mono-num text-[11px]">
            {revealed
              ? `I_total = ${truthI.toFixed(2)} A · R_eq = ${reqTruth.toFixed(1)} Ω`
              : `${V} V battery · Two parallel bulbs`}
          </text>

          <rect
            x="55"
            y="82"
            width="190"
            height="140"
            rx={10}
            fill="none"
            stroke={revealed ? "#0F8A65" : "#4A4A55"}
            strokeWidth={2.5}
          />
          <line x1="168" y1="82" x2="168" y2="222" stroke={revealed ? "#0F8A65" : "#4A4A55"} strokeWidth={2.5} />

          {revealed && (
            <rect
              x="55"
              y="82"
              width="190"
              height="140"
              rx={10}
              fill="none"
              stroke="#10B981"
              strokeWidth={3}
              strokeDasharray="4 12"
              className="animate-current"
              style={{ animationDuration: `${truthDuration.toFixed(2)}s` }}
            />
          )}

          {/* Battery */}
          <rect x="38" y="130" width="34" height="44" rx={6} fill="#FFFFFF" stroke="#16161A" strokeWidth={2} />
          <text x="55" y="156" textAnchor="middle" className="fill-[#16161A] font-mono-num text-[10px] font-semibold">
            {V}V
          </text>

          {/* Bulb R1 */}
          {revealed && (
            <circle cx="168" cy="152" r={20 + truthGlow * 6} fill={`rgba(16, 185, 129, ${0.18 + truthGlow * 0.4})`} />
          )}
          <circle cx="168" cy="152" r={15} fill={revealed ? "#E9F7F2" : "#FFFFFF"} stroke={revealed ? "#0F8A65" : "#4A4A55"} strokeWidth={2} />
          <text x="168" y="156" textAnchor="middle" className={revealed ? "fill-[#0F8A65] font-mono-num text-[9px] font-semibold" : "fill-[#16161A] font-mono-num text-[9px] font-semibold"}>
            {R1}Ω
          </text>

          {/* Bulb R2 */}
          {revealed && (
            <circle cx="245" cy="152" r={20 + truthGlow * 6} fill={`rgba(16, 185, 129, ${0.18 + truthGlow * 0.4})`} />
          )}
          <circle cx="245" cy="152" r={15} fill={revealed ? "#E9F7F2" : "#FFFFFF"} stroke={revealed ? "#0F8A65" : "#4A4A55"} strokeWidth={2} />
          <text x="245" y="156" textAnchor="middle" className={revealed ? "fill-[#0F8A65] font-mono-num text-[9px] font-semibold" : "fill-[#16161A] font-mono-num text-[9px] font-semibold"}>
            {R2}Ω
          </text>

          <text x="150" y="252" textAnchor="middle" className={revealed ? "fill-[#0F8A65] font-mono-num text-[11px] font-semibold" : "fill-[#70707C] text-[10px]"}>
            {revealed
              ? `Branch current: ${(V / R1).toFixed(1)} A + ${(V / R2).toFixed(1)} A`
              : "How fast will current flow when closed?"}
          </text>
        </g>

        {/* Center divider */}
        <line x1="300" y1="22" x2="300" y2="258" stroke="#E4E0D8" strokeWidth={1.5} />

        {/* Right: Student Predicted Current Gauge */}
        <g>
          <text x="450" y="28" textAnchor="middle" className="fill-[#D95D24] text-[12px] font-semibold uppercase tracking-wider">
            Your Bet Prediction
          </text>
          <text x="450" y="45" textAnchor="middle" className="fill-[#4A4A55] font-mono-num text-[11px]">
            I_pred = {studentI.toFixed(2)} A
          </text>

          {!revealed ? (
            <>
              <rect
                x="355"
                y="82"
                width="190"
                height="140"
                rx={10}
                fill="none"
                stroke="#D95D24"
                strokeWidth={2.5}
                strokeDasharray="7 4"
              />
              <rect
                x="355"
                y="82"
                width="190"
                height="140"
                rx={10}
                fill="none"
                stroke="#F59E0B"
                strokeWidth={3}
                strokeDasharray="4 12"
                className="animate-current"
                style={{ animationDuration: `${studentDuration.toFixed(2)}s` }}
              />
              <LockedOverlay
                x={368}
                y={104}
                width={164}
                height={96}
                title="Ammeter Hidden"
                subtitle="Lock in your bet to compare"
              />
              <text x="450" y="252" textAnchor="middle" className="fill-[#D95D24] font-mono-num text-[11px] font-semibold">
                Your rule expects {studentI.toFixed(2)} A
              </text>
            </>
          ) : (
            <>
              <rect
                x="355"
                y="82"
                width="190"
                height="140"
                rx={10}
                fill="none"
                stroke="#D95D24"
                strokeWidth={2.5}
                strokeDasharray="7 4"
              />
              <rect
                x="355"
                y="82"
                width="190"
                height="140"
                rx={10}
                fill="none"
                stroke="#F59E0B"
                strokeWidth={3}
                strokeDasharray="4 12"
                className="animate-current"
                style={{ animationDuration: `${studentDuration.toFixed(2)}s` }}
              />

              <rect x="338" y="130" width="34" height="44" rx={6} fill="#FFFFFF" stroke="#D95D24" strokeWidth={2} />
              <text x="355" y="156" textAnchor="middle" className="fill-[#D95D24] font-mono-num text-[10px] font-semibold">
                {V}V
              </text>

              <text x="455" y="118" textAnchor="middle" className="fill-[#4A4A55] text-[10px] font-medium">
                Ammeter Comparison
              </text>

              <rect x="392" y="130" width="128" height="16" rx={4} fill="#E9F7F2" />
              <rect
                x="392"
                y="130"
                width={Math.min(128, (truthI / Math.max(truthI, studentI, 1)) * 128)}
                height="16"
                rx={4}
                fill="#0F8A65"
                className="transition-all duration-500 ease-out"
              />
              <text x="392" y="127" className="fill-[#0F8A65] font-mono-num text-[9px] font-semibold">
                Real: {truthI.toFixed(2)} A
              </text>

              <rect x="392" y="164" width="128" height="16" rx={4} fill="#FFF2EA" />
              <rect
                x="392"
                y="164"
                width={Math.min(128, (studentI / Math.max(truthI, studentI, 1)) * 128)}
                height="16"
                rx={4}
                fill="#D95D24"
                className="transition-all duration-500 ease-out"
              />
              <text x="392" y="161" className="fill-[#D95D24] font-mono-num text-[9px] font-semibold">
                Yours: {studentI.toFixed(2)} A
              </text>

              {isDivergent ? (
                <g>
                  <rect x="355" y="236" width="190" height="24" rx={6} fill="#FEF2F2" stroke="#FECACA" />
                  <text
                    x="450"
                    y="252"
                    textAnchor="middle"
                    className="fill-[#DC2626] font-mono-num text-[11px] font-semibold"
                  >
                    {truthI > studentI
                      ? `${(truthI / studentI).toFixed(1)}× higher real current!`
                      : `Over-predicts by ${(studentI - truthI).toFixed(2)} A`}
                  </text>
                </g>
              ) : (
                <text x="450" y="252" textAnchor="middle" className="fill-[#0F8A65] font-mono-num text-[11px] font-semibold">
                  Ammeter matches reality (glow {(studentGlow * 100).toFixed(0)}%)
                </text>
              )}
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
