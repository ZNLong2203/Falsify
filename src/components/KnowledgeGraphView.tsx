"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, GitBranch, Layers } from "lucide-react";
import {
  KNOWLEDGE_NODES,
  KNOWLEDGE_NODE_MAP,
  findRootCausePath,
  type KnowledgeGraphState,
} from "@/lib/engine/knowledge-graph";
import type { MicroworldId } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

interface KnowledgeGraphViewProps {
  graphState: KnowledgeGraphState;
  onLaunchMicroworld: (id: MicroworldId) => void;
}

export function KnowledgeGraphView({ graphState, onLaunchMicroworld }: KnowledgeGraphViewProps) {
  const [selectedId, setSelectedId] = useState<string>("scaling");
  const [showRootTrace, setShowRootTrace] = useState<boolean>(true);

  const selectedNode = KNOWLEDGE_NODE_MAP.get(selectedId) ?? KNOWLEDGE_NODES[0];
  const selectedState = graphState[selectedNode.id];

  const rootTrace = useMemo(() => findRootCausePath(selectedId, graphState), [selectedId, graphState]);
  const traceSet = useMemo(
    () => new Set(showRootTrace ? rootTrace.pathIds : []),
    [showRootTrace, rootTrace.pathIds]
  );

  const nodeColors = (id: string) => {
    const s = graphState[id];
    if (s?.verified) return { fill: "#E9F7F2", stroke: "#0F8A65", text: "#0F8A65", badge: "Verified" };
    if (s?.illusionCaught) return { fill: "#FEF2F2", stroke: "#DC2626", text: "#DC2626", badge: "Illusion Caught" };
    if (s && s.structuralMastery > 0) return { fill: "#ECFEFF", stroke: "#0E7490", text: "#0E7490", badge: "In Progress" };
    return { fill: "#FFFFFF", stroke: "#CEC8BC", text: "#4A4A55", badge: "Unverified" };
  };

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="panel-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#ECFEFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E7490]">
              Prerequisite &amp; Invariant Ontology
            </span>
            <span className="font-mono-num text-xs text-[#70707C]">12 nodes · 15 causal edges</span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-bold text-[#16161A]">
            Causal Knowledge Graph &amp; Backwards Root-Cause Trace
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#4A4A55]">
            Click any concept — especially a capstone college-readiness node — to trace backwards along prerequisite invariants and locate the earliest unverified mental model.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-[#16161A]">
          <input
            type="checkbox"
            checked={showRootTrace}
            onChange={(e) => setShowRootTrace(e.target.checked)}
            className="accent-[#D95D24]"
          />
          <GitBranch className="h-3.5 w-3.5 text-[#D95D24]" />
          Highlight Root-Cause Path
        </label>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main Graph SVG */}
        <div className="panel-card overflow-x-auto p-4 lg:col-span-8">
          <svg
            viewBox="0 0 860 610"
            className="h-auto min-w-[680px] w-full rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] scientific-grid"
            role="img"
            aria-label="12-node causal prerequisite knowledge graph"
          >
            <defs>
              <marker id="arrow-muted" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                <polygon points="0 0, 8 3, 0 6" fill="#C4BDB0" />
              </marker>
              <marker id="arrow-trace" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                <polygon points="0 0, 8 3, 0 6" fill="#D95D24" />
              </marker>
            </defs>

            {/* Tier labels */}
            <text x="110" y="28" textAnchor="middle" className="fill-[#70707C] text-[10px] font-semibold uppercase tracking-widest">
              Foundations
            </text>
            <text x="420" y="28" textAnchor="middle" className="fill-[#0E7490] text-[10px] font-semibold uppercase tracking-widest">
              Interactive Microworlds
            </text>
            <text x="730" y="28" textAnchor="middle" className="fill-[#16161A] text-[10px] font-semibold uppercase tracking-widest">
              College Readiness
            </text>

            {/* Edges */}
            {KNOWLEDGE_NODES.map((target) =>
              target.prerequisites.map((srcId) => {
                const src = KNOWLEDGE_NODE_MAP.get(srcId);
                if (!src) return null;
                const isTraced = showRootTrace && traceSet.has(target.id) && traceSet.has(src.id);
                const x1 = src.x + 88;
                const y1 = src.y;
                const x2 = target.x - 88;
                const y2 = target.y;
                const midX = (x1 + x2) / 2;
                return (
                  <path
                    key={`${src.id}-${target.id}`}
                    d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={isTraced ? "#D95D24" : "#C4BDB0"}
                    strokeWidth={isTraced ? 2.6 : 1.5}
                    strokeDasharray={isTraced ? "6 3" : undefined}
                    markerEnd={isTraced ? "url(#arrow-trace)" : "url(#arrow-muted)"}
                  />
                );
              })
            )}

            {/* Nodes */}
            {KNOWLEDGE_NODES.map((node) => {
              const col = nodeColors(node.id);
              const s = graphState[node.id];
              const isSelected = node.id === selectedId;
              const isRoot = showRootTrace && rootTrace.rootCauseId === node.id && !s?.verified;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x - 88}, ${node.y - 31})`}
                  onClick={() => setSelectedId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.title} (${s?.structuralMastery ?? 0}% mastery, ${col.badge})`}
                  className="cursor-pointer outline-none focus-visible:opacity-90"
                >
                  <rect
                    width="176"
                    height="62"
                    rx={12}
                    fill={col.fill}
                    stroke={isSelected ? "#16161A" : isRoot ? "#D95D24" : col.stroke}
                    strokeWidth={isSelected ? 2.8 : isRoot ? 2.4 : 1.6}
                  />
                  <text x="12" y="21" className="fill-[#16161A] text-[11px] font-bold">
                    {node.shortTitle}
                  </text>
                  <text x="12" y="36" className="fill-[#70707C] font-mono-num text-[9.5px]">
                    {node.invariant}
                  </text>
                  {/* Tiny mastery bar */}
                  <rect x="12" y="46" width="110" height="5" rx={3} fill="#E8E3D9" />
                  <rect
                    x="12"
                    y="46"
                    width={Math.max(s?.structuralMastery ? 4 : 0, ((s?.structuralMastery ?? 0) / 100) * 110)}
                    height="5"
                    rx={3}
                    fill={col.stroke}
                  />
                  <text x="164" y="51" textAnchor="end" className="font-mono-num text-[9.5px] font-semibold" fill={col.text}>
                    {s?.structuralMastery ?? 0}%
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#4A4A55]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0F8A65]" /> Verified Invariant
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0E7490]" /> In Progress
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Illusion Caught
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D95D24]" /> Root-Cause Trace
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[#CEC8BC] bg-white" /> Unverified
            </span>
          </div>
        </div>

        {/* Selected Node Side Inspector */}
        <div className="panel-card flex flex-col justify-between p-5 lg:col-span-4">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#F1EDE5] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#4A4A55]">
                  {selectedNode.tier} · {selectedNode.subject}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    selectedState?.verified
                      ? "bg-[#E9F7F2] text-[#0F8A65]"
                      : selectedState?.illusionCaught
                      ? "bg-[#FEF2F2] text-[#DC2626]"
                      : "bg-[#F1EDE5] text-[#4A4A55]"
                  )}
                >
                  {selectedState?.verified ? <CheckCircle2 className="h-3 w-3" /> : null}
                  {nodeColors(selectedNode.id).badge}
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-[#16161A]">
                {selectedNode.title}
              </h3>
              <p className="mt-1 rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] px-3 py-2 font-mono-num text-xs font-medium text-[#0E7490]">
                {selectedNode.invariant}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4A4A55]">
                {selectedNode.description}
              </p>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#70707C]">
                  Structural Mastery
                </p>
                <p className="mt-0.5 font-mono-num text-xl font-bold text-[#16161A]">
                  {selectedState?.structuralMastery ?? 0}%
                </p>
              </div>
              <div className="rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#70707C]">
                  Transfer Check
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-[#16161A]">
                  {selectedState?.transferPassed ? "Passed ✓" : "Pending"}
                </p>
              </div>
            </div>

            {/* Diagnosed misconceptions */}
            {selectedState?.diagnosedMisconceptions.length > 0 && (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#DC2626]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Diagnosed Misconceptions
                </p>
                <ul className="mt-1.5 space-y-1">
                  {selectedState.diagnosedMisconceptions.map((m) => (
                    <li key={m} className="text-xs text-[#7F1D1D]">
                      • {m}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Backwards Root-Cause Path */}
            <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#16161A]">
                <Layers className="h-3.5 w-3.5 text-[#D95D24]" />
                Backwards Root-Cause Trace
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {rootTrace.pathIds.map((pid, idx) => {
                  const pNode = KNOWLEDGE_NODE_MAP.get(pid);
                  return (
                    <React.Fragment key={pid}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(pid)}
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[11px] font-medium transition",
                          pid === rootTrace.rootCauseId && !graphState[pid]?.verified
                            ? "border-[#D95D24] bg-[#FFF2EA] text-[#D95D24]"
                            : "border-[#E4E0D8] bg-white text-[#4A4A55] hover:border-[#16161A]"
                        )}
                      >
                        {pNode?.shortTitle ?? pid}
                      </button>
                      {idx < rootTrace.pathIds.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-[#C4BDB0]" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5">
            {selectedNode.microworldId ? (
              <button
                type="button"
                onClick={() => onLaunchMicroworld(selectedNode.microworldId!)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#16161A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2a2a32]"
              >
                Launch {selectedNode.shortTitle} Microworld
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const firstWorld = selectedNode.prerequisites.find((pid) => KNOWLEDGE_NODE_MAP.get(pid)?.microworldId);
                  const fallback = KNOWLEDGE_NODES.find((n) => n.microworldId && !graphState[n.id]?.verified);
                  const target = firstWorld ? KNOWLEDGE_NODE_MAP.get(firstWorld)?.microworldId : fallback?.microworldId;
                  if (target) onLaunchMicroworld(target);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#16161A] bg-white px-4 py-2.5 text-sm font-semibold text-[#16161A] transition hover:bg-[#F1EDE5]"
              >
                Drill Linked Microworld
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
