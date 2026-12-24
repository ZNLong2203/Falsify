"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { LockedOverlay } from "./LockedOverlay";

interface CanvasProps {
  params: Record<string, number>;
  studentEval: (params: Record<string, number>) => number;
  truthEval: (params: Record<string, number>) => number;
  isDivergent: boolean;
  revealed?: boolean;
}

export function KinematicsCanvas({
  params,
  studentEval,
  truthEval,
  isDivergent,
  revealed = true,
}: CanvasProps) {
  const targetT = Math.max(0.5, params.t ?? 3);
  const v0 = params.v0 ?? 4;
  const F = params.F ?? 0;

  const [simT, setSimT] = useState(targetT);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setSimT(targetT);
  }, [targetT, v0, F, params.m]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setSimT((prev) => {
        const next = prev + dt;
        if (next >= targetT) {
          setPlaying(false);
          return targetT;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, targetT]);

  const evalAt = (fn: (p: Record<string, number>) => number, t: number) => {
    const val = fn({ ...params, t });
    return Number.isFinite(val) ? val : 0;
  };

  const sampleMax = Math.max(
    Math.abs(evalAt(truthEval, targetT)),
    Math.abs(evalAt(studentEval, targetT)),
    12
  );
  const trackLeft = 72;
  const trackRight = 546;
  const mapPos = (x: number) => {
    const clamped = Math.max(-sampleMax * 0.2, Math.min(sampleMax * 1.05, x));
    return trackLeft + (clamped / (sampleMax * 1.05)) * (trackRight - trackLeft);
  };

  const truthPos = evalAt(truthEval, simT);
  const studentPos = evalAt(studentEval, simT);

  const truthX = mapPos(truthPos);
  const studentX = mapPos(studentPos);
  const forceArrowLen = Math.max(-36, Math.min(36, F * 4.5));

  return (
    <div className="w-full space-y-2.5">
      <svg
        viewBox="0 0 600 245"
        className="h-auto w-full rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] scientific-grid"
        role="img"
        aria-label="Split-reality dual-track physics simulation"
      >
        {/* Track 1: Reality (Emerald) */}
        {revealed ? (
          <>
            <text x="24" y="42" className="fill-[#0F8A65] text-[11px] font-semibold uppercase tracking-wider">
              Reality (Newtonian Ice Track)
            </text>
            <text x="576" y="42" textAnchor="end" className="fill-[#0F8A65] font-mono-num text-[11px] font-semibold">
              x = {truthPos.toFixed(1)} m
            </text>
            <line x1={trackLeft} y1="80" x2={trackRight} y2="80" stroke="#0F8A65" strokeOpacity={0.28} strokeWidth={4} strokeLinecap="round" />
            <line x1={trackLeft} y1="62" x2={trackLeft} y2="98" stroke="#16161A" strokeOpacity={0.35} strokeDasharray="3 3" />

            <line x1={trackLeft} y1="80" x2={truthX} y2="80" stroke="#0F8A65" strokeWidth={3} strokeOpacity={0.6} />
            <circle cx={truthX} cy="80" r={14} fill="#0F8A65" stroke="#FFFFFF" strokeWidth={2.5} />
            <text x={truthX} y="84" textAnchor="middle" className="fill-white text-[9px] font-bold">
              R
            </text>

            {Math.abs(F) > 0 && (
              <g>
                <line x1={truthX} y1="56" x2={truthX + forceArrowLen} y2="56" stroke="#0E7490" strokeWidth={2.5} />
                <text
                  x={truthX + forceArrowLen / 2}
                  y="49"
                  textAnchor="middle"
                  className="fill-[#0E7490] font-mono-num text-[9px] font-semibold"
                >
                  F={F}N
                </text>
              </g>
            )}
            {F === 0 && (
              <text x={truthX} y="56" textAnchor="middle" className="fill-[#0E7490] font-mono-num text-[9px] font-semibold">
                F = 0 N (coasting)
              </text>
            )}
          </>
        ) : (
          <LockedOverlay
            x={24}
            y={18}
            width={552}
            height={92}
            title="Real Physics Track Locked"
            subtitle="Press Lock In & Stress-Test to launch both pucks"
          />
        )}

        {/* Clash gap connector (drawn before text labels so it never strikes through copy) */}
        {revealed && isDivergent && Math.abs(truthX - studentX) > 6 && (
          <line
            x1={truthX}
            y1="94"
            x2={studentX}
            y2="162"
            stroke="#DC2626"
            strokeWidth={1.8}
            strokeOpacity={0.65}
            strokeDasharray="4 3"
          />
        )}

        {/* Track 2: Student Ghost Model (Amber) */}
        <rect x="20" y="124" width="234" height="19" rx={4} fill="#FCFBF8" fillOpacity={0.94} />
        <text x="24" y="137" className="fill-[#D95D24] text-[11px] font-semibold uppercase tracking-wider">
          Your Bet (Ghost Prediction Track)
        </text>
        <text x="576" y="137" textAnchor="end" className="fill-[#D95D24] font-mono-num text-[11px] font-semibold">
          x = {studentPos.toFixed(1)} m
        </text>
        <line x1={trackLeft} y1="176" x2={trackRight} y2="176" stroke="#D95D24" strokeOpacity={0.22} strokeWidth={4} strokeLinecap="round" />
        <line x1={trackLeft} y1="158" x2={trackLeft} y2="194" stroke="#16161A" strokeOpacity={0.35} strokeDasharray="3 3" />

        <line x1={trackLeft} y1="176" x2={studentX} y2="176" stroke="#D95D24" strokeWidth={3} strokeDasharray="6 4" />
        <circle
          cx={studentX}
          cy="176"
          r={14}
          fill="#FFF2EA"
          stroke="#D95D24"
          strokeWidth={2.5}
          strokeDasharray="4 3"
        />
        <text x={studentX} y="180" textAnchor="middle" className="fill-[#D95D24] text-[9px] font-bold">
          Y
        </text>

        {/* Gap readout badge (right-aligned for generous spacing from left params) */}
        {revealed && isDivergent && Math.abs(truthX - studentX) > 6 && (
          <g>
            <rect x="388" y="206" width="188" height="24" rx={6} fill="#FEF2F2" stroke="#FECACA" />
            <text
              x="482"
              y="222"
              textAnchor="middle"
              className="fill-[#DC2626] font-mono-num text-[11px] font-semibold"
            >
              Gap at t={simT.toFixed(1)}s: {Math.abs(truthPos - studentPos).toFixed(1)} m
            </text>
          </g>
        )}

        <text x="24" y="222" className="fill-[#70707C] font-mono-num text-[10px]">
          v₀ = {v0} m/s · F = {F} N · m = {params.m ?? 2} kg
        </text>
      </svg>

      {/* Playback controls (shown once revealed) */}
      {revealed && (
        <div className="flex items-center gap-3 rounded-lg border border-[#E4E0D8] bg-[#FFFFFF] px-3 py-2">
          <button
            type="button"
            onClick={() => {
              if (simT >= targetT - 0.05) setSimT(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#16161A] px-2.5 py-1 text-xs font-medium text-white transition hover:bg-[#2c2c34]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Launch Pucks"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setSimT(0);
            }}
            className="rounded-md border border-[#E4E0D8] p-1 text-[#4A4A55] hover:bg-[#F1EDE5]"
            aria-label="Reset simulation time"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            min={0}
            max={targetT}
            step={0.05}
            value={simT}
            onChange={(e) => {
              setPlaying(false);
              setSimT(Number(e.target.value));
            }}
            className="scientific-slider flex-1"
            aria-label="Simulation time"
          />
          <span className="font-mono-num min-w-[68px] text-right text-xs text-[#4A4A55]">
            t = {simT.toFixed(1)}s
          </span>
        </div>
      )}
    </div>
  );
}
