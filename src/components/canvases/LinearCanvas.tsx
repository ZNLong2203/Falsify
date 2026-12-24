"use client";

import React from "react";

interface CanvasProps {
  params: Record<string, number>;
  studentEval: (params: Record<string, number>) => number;
  truthEval: (params: Record<string, number>) => number;
  isDivergent: boolean;
  revealed?: boolean;
}

export function LinearCanvas({
  params,
  studentEval,
  truthEval,
  isDivergent,
  revealed = true,
}: CanvasProps) {
  const m = params.m ?? -2;
  const b = params.b ?? 6;
  const focusX = params.x ?? 2;

  const width = 600;
  const height = 280;
  const padL = 54;
  const padR = 28;
  const padT = 26;
  const padB = 34;

  const xMin = -4;
  const xMax = 4;

  const xs = [-4, -2, 0, 2, 4];
  const ys: number[] = [-4, 12];
  for (const xi of xs) {
    const t = truthEval({ ...params, x: xi });
    const s = studentEval({ ...params, x: xi });
    if (Number.isFinite(t)) ys.push(t);
    if (Number.isFinite(s)) ys.push(s);
  }
  const rawSpan = Math.max(Math.max(...ys) - Math.min(...ys), 8);
  const yStep = rawSpan > 24 ? 6 : rawSpan > 14 ? 4 : 2;
  const yMin = Math.floor(Math.min(...ys) / yStep) * yStep;
  const yMax = Math.ceil(Math.max(...ys) / yStep) * yStep;

  const mapX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * (width - padL - padR);
  const mapY = (y: number) => height - padB - ((y - yMin) / Math.max(yMax - yMin, 1)) * (height - padT - padB);

  const buildPath = (fn: (x: number) => number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = xMin + (i / 40) * (xMax - xMin);
      const y = fn(x);
      if (!Number.isFinite(y)) continue;
      pts.push(`${pts.length === 0 ? "M" : "L"} ${mapX(x).toFixed(1)} ${mapY(y).toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const truthPath = buildPath((x) => truthEval({ ...params, x }));
  const studentPath = buildPath((x) => studentEval({ ...params, x }));

  const focusTruthY = truthEval(params);
  const focusStudentY = studentEval(params);
  const px = mapX(Math.max(xMin, Math.min(xMax, focusX)));
  const pyTruth = mapY(focusTruthY);
  const pyStudent = mapY(focusStudentY);

  const yTickValues: number[] = [];
  for (let v = yMin; v <= yMax; v += yStep) {
    yTickValues.push(v);
  }

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full rounded-xl border border-[#E4E0D8] bg-[#FCFBF8]"
        role="img"
        aria-label="Split-reality linear function coordinate plane"
      >
        {/* Subtle grid */}
        {Array.from({ length: 9 }).map((_, i) => {
          const xVal = xMin + i;
          const sx = mapX(xVal);
          return (
            <g key={`x-${xVal}`}>
              <line
                x1={sx}
                y1={padT}
                x2={sx}
                y2={height - padB}
                stroke={xVal === 0 ? "#16161A" : "#E8E3D9"}
                strokeOpacity={xVal === 0 ? 0.35 : 0.8}
                strokeWidth={xVal === 0 ? 1.5 : 1}
              />
              <text
                x={sx}
                y={height - 14}
                textAnchor="middle"
                className="fill-[#70707C] font-mono-num text-[10px]"
              >
                {xVal}
              </text>
            </g>
          );
        })}

        {yTickValues.map((yVal) => {
          const sy = mapY(yVal);
          return (
            <g key={`y-${yVal}`}>
              <line
                x1={padL}
                y1={sy}
                x2={width - padR}
                y2={sy}
                stroke={yVal === 0 ? "#16161A" : "#E8E3D9"}
                strokeOpacity={yVal === 0 ? 0.35 : 0.8}
                strokeWidth={yVal === 0 ? 1.5 : 1}
              />
              <text
                x={padL - 8}
                y={sy + 3}
                textAnchor="end"
                className="fill-[#70707C] font-mono-num text-[10px]"
              >
                {yVal}
              </text>
            </g>
          );
        })}

        {/* Divergence connector at active x */}
        {revealed && isDivergent && Number.isFinite(focusStudentY) && (
          <line
            x1={px}
            y1={pyTruth}
            x2={px}
            y2={pyStudent}
            stroke="#DC2626"
            strokeWidth={4}
            strokeLinecap="round"
            strokeOpacity={0.75}
          />
        )}

        {/* Truth Curve (Emerald — hidden until revealed) */}
        {revealed && (
          <path d={truthPath} fill="none" stroke="#0F8A65" strokeWidth={3} strokeLinecap="round" />
        )}

        {/* Student Rule Curve (Amber dashed) */}
        <path
          d={studentPath}
          fill="none"
          stroke="#D95D24"
          strokeWidth={3}
          strokeDasharray="8 5"
          strokeLinecap="round"
        />

        {/* Active points */}
        {revealed && (
          <circle cx={px} cy={pyTruth} r={6} fill="#0F8A65" stroke="#FFFFFF" strokeWidth={2} />
        )}
        {Number.isFinite(focusStudentY) && (
          <circle cx={px} cy={pyStudent} r={6} fill="#D95D24" stroke="#FFFFFF" strokeWidth={2} />
        )}

        {/* Legend pill */}
        <g transform="translate(64, 10)">
          <rect width={revealed ? 268 : 226} height="24" rx={6} fill="#FFFFFF" stroke="#E4E0D8" />
          {revealed ? (
            <>
              <line x1="12" y1="12" x2="30" y2="12" stroke="#0F8A65" strokeWidth={3} />
              <text x="36" y="16" className="fill-[#0F8A65] text-[10px] font-semibold">
                Reality: {m}x + {b}
              </text>
              <line x1="146" y1="12" x2="164" y2="12" stroke="#D95D24" strokeWidth={3} strokeDasharray="4 3" />
              <text x="170" y="16" className="fill-[#D95D24] text-[10px] font-semibold">
                Your Bet
              </text>
            </>
          ) : (
            <>
              <line x1="12" y1="12" x2="30" y2="12" stroke="#D95D24" strokeWidth={3} strokeDasharray="4 3" />
              <text x="36" y="16" className="fill-[#D95D24] text-[10px] font-semibold">
                Your Bet (Reality line locked)
              </text>
            </>
          )}
        </g>

        {/* Active delta readout */}
        <text
          x={width - padR}
          y="24"
          textAnchor="end"
          className="fill-[#4A4A55] font-mono-num text-[11px] font-medium"
        >
          {revealed
            ? `at x = ${focusX}: Δ = ${Math.abs(focusTruthY - focusStudentY).toFixed(1)}`
            : `m = ${m}, b = ${b} · x = ${focusX}`}
        </text>
      </svg>
    </div>
  );
}
