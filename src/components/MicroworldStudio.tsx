"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FlaskConical,
  Loader2,
  Sparkles,
  Wrench,
  XCircle,
} from "lucide-react";
import { DOMAIN_LIST, getDomain } from "@/lib/engine/domains";
import {
  getCanonicalHypothesis,
  synthesizeCounterexample,
} from "@/lib/engine/synthesizer";
import type { KnowledgeGraphState } from "@/lib/engine/knowledge-graph";
import type { CounterexampleResult, DomainDefinition, MicroworldId } from "@/lib/engine/types";
import { compileSafeExpr } from "@/lib/engine/safe-expr";
import { cn } from "@/lib/utils";
import type { ClientAiSettings } from "./AiSettingsModal";
import { BayesCanvas } from "./canvases/BayesCanvas";
import { CircuitsCanvas } from "./canvases/CircuitsCanvas";
import { KinematicsCanvas } from "./canvases/KinematicsCanvas";
import { LinearCanvas } from "./canvases/LinearCanvas";
import { ScalingCanvas } from "./canvases/ScalingCanvas";

type CanvasViewMode = "counterexample" | "textbook" | "explore";

interface MicroworldStudioProps {
  domainId: MicroworldId;
  onSelectDomain: (id: MicroworldId) => void;
  graphState: KnowledgeGraphState;
  aiSettings: ClientAiSettings;
  onRecordResult: (
    domainId: MicroworldId,
    update: {
      surfacePass?: boolean;
      structuralMastery: number;
      transferPassed?: boolean;
      confidence?: number;
      illusionCaught?: boolean;
      misconceptionTag?: string;
      verified: boolean;
    }
  ) => void;
  onGoToGraph: () => void;
  demoBanner?: string | null;
  onDismissDemoBanner?: () => void;
}

function getDefaultParams(domain: DomainDefinition): Record<string, number> {
  const p: Record<string, number> = {};
  for (const def of domain.parameterDefs) {
    p[def.key] = def.defaultValue;
  }
  return p;
}

export function MicroworldStudio({
  domainId,
  onSelectDomain,
  graphState,
  aiSettings,
  onRecordResult,
  onGoToGraph,
  demoBanner,
  onDismissDemoBanner,
}: MicroworldStudioProps) {
  const domain = getDomain(domainId);
  const canonical = useMemo(() => getCanonicalHypothesis(domain), [domain]);

  // Active mental model state per domain selection
  const [selectedHypId, setSelectedHypId] = useState<string>(domain.defaultMisconceptionId);
  const [customExpr, setCustomExpr] = useState<string | null>(null);
  const [customLabel, setCustomLabel] = useState<string>("Custom Rule");
  const [naturalText, setNaturalText] = useState<string>("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [socraticAi, setSocraticAi] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const [confidence, setConfidence] = useState<number>(85);
  const [viewMode, setViewMode] = useState<CanvasViewMode>("counterexample");
  const [exploreParams, setExploreParams] = useState<Record<string, number>>(() => getDefaultParams(domain));
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [hasStressTested, setHasStressTested] = useState<boolean>(true);
  const [transferSelection, setTransferSelection] = useState<number | null>(null);
  const [transferResult, setTransferResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [prevDomainId, setPrevDomainId] = useState<MicroworldId>(domainId);

  // Reset local studio controls when user switches microworlds
  if (prevDomainId !== domainId) {
    setPrevDomainId(domainId);
    const nextDomain = getDomain(domainId);
    setSelectedHypId(nextDomain.defaultMisconceptionId);
    setCustomExpr(null);
    setCustomLabel("Custom Rule");
    setNaturalText("");
    setParseError(null);
    setAiNote(null);
    setSocraticAi(null);
    setConfidence(85);
    setViewMode("counterexample");
    setExploreParams(getDefaultParams(nextDomain));
    setSeenIds([]);
    setHasStressTested(true);
    setTransferSelection(null);
    setTransferResult("idle");
  }

  // Active evaluator function (either custom safe expression or selected hypothesis)
  const activeEvaluator = useMemo(() => {
    if (customExpr) {
      try {
        const compiled = compileSafeExpr(
          customExpr,
          domain.customFormulaVars.map((v) => v.name)
        );
        return {
          label: customLabel,
          formula: compiled.normalized,
          evaluate: compiled.evaluate,
          hypothesisId: null as string | null,
        };
      } catch {
        // Fallback safely to selected hypothesis if invalid
      }
    }
    const hyp = domain.hypotheses.find((h) => h.id === selectedHypId) ?? domain.hypotheses[0];
    return {
      label: hyp.label,
      formula: hyp.shortFormula,
      evaluate: hyp.evaluate,
      hypothesisId: hyp.id,
    };
  }, [customExpr, customLabel, domain, selectedHypId]);

  // Formal counterexample synthesis runs deterministically in <1ms
  const result: CounterexampleResult = useMemo(() => {
    return synthesizeCounterexample(domain, activeEvaluator.evaluate, {
      ruleLabel: activeEvaluator.label,
      ruleFormula: activeEvaluator.formula,
      matchedHypothesisId: activeEvaluator.hypothesisId,
      seenInputKeys: new Set(seenIds),
      confidence,
    });
  }, [domain, activeEvaluator, seenIds, confidence]);

  // Determine which parameters drive the split-reality canvas right now
  const activeParams = useMemo(() => {
    if (viewMode === "textbook" && result.textbookPassCase) {
      return result.textbookPassCase.input.params;
    }
    if (viewMode === "counterexample" && result.counterexample) {
      return result.counterexample.input.params;
    }
    return exploreParams;
  }, [viewMode, result, exploreParams]);

  const liveStudentOut = activeEvaluator.evaluate(activeParams);
  const liveTruthOut = canonical.evaluate(activeParams);
  const liveDivergent =
    !Number.isFinite(liveStudentOut) || Math.abs(liveStudentOut - liveTruthOut) > domain.tolerance;

  const commitDiagnostic = (res: CounterexampleResult, conf: number) => {
    const hyp = res.matchedHypothesisId
      ? domain.hypotheses.find((h) => h.id === res.matchedHypothesisId)
      : undefined;
    onRecordResult(domain.id, {
      surfacePass: Boolean(res.textbookPassCase),
      structuralMastery: res.isUnfalsified ? 100 : Math.max(15, res.structuralSurvivalScore),
      confidence: conf,
      illusionCaught: res.illusionOfCompetence,
      misconceptionTag: hyp?.misconceptionTag,
      verified: res.isUnfalsified,
    });
  };

  const handleStressTest = () => {
    setHasStressTested(true);
    setParseError(null);
    setViewMode(result.isUnfalsified ? "explore" : "counterexample");
    commitDiagnostic(result, confidence);
  };

  const handleAnotherCounterexample = () => {
    const currentId = result.counterexample?.input.id;
    const nextSeen = currentId ? [...seenIds, currentId] : seenIds;
    setSeenIds(nextSeen);
    setViewMode("counterexample");
    setHasStressTested(true);
  };

  const handleInterpretNaturalLanguage = async () => {
    const trimmed = naturalText.trim();
    if (!trimmed) {
      setParseError("Enter a rule in English or a formula using the listed variables.");
      return;
    }
    setIsAnalyzing(true);
    setParseError(null);
    setAiNote(null);
    setSocraticAi(null);

    try {
      const response = await fetch("/api/analyze-rule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domainId: domain.id,
          text: trimmed,
          confidence,
          aiConfig:
            aiSettings.enabled && aiSettings.apiKey
              ? {
                  provider: aiSettings.provider,
                  apiKey: aiSettings.apiKey,
                  model: aiSettings.model || undefined,
                }
              : undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setParseError(data.error || "Could not interpret rule.");
        return;
      }

      if (data.compiledExpression) {
        setCustomExpr(data.compiledExpression);
        setCustomLabel(data.ruleLabel || "Custom Rule");
      } else if (data.matchedHypothesisId) {
        setCustomExpr(null);
        setSelectedHypId(data.matchedHypothesisId);
      }

      setAiNote(data.confidenceNote);
      setSocraticAi(data.socraticFollowUp || null);
      setSeenIds([]);
      setHasStressTested(true);
      setViewMode(data.result.isUnfalsified ? "explore" : "counterexample");
      commitDiagnostic(data.result, confidence);
    } catch {
      setParseError("Network error calling /api/analyze-rule.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRepairToCanonical = () => {
    setCustomExpr(null);
    setSelectedHypId(canonical.id);
    setSeenIds([]);
    setSocraticAi(null);
    setAiNote("Switched to canonical invariant — verified across every test case in this domain.");
    setHasStressTested(true);
    setViewMode("explore");
    onRecordResult(domain.id, {
      structuralMastery: 100,
      confidence,
      verified: true,
    });
  };

  const handleCheckTransfer = (value: number) => {
    setTransferSelection(value);
    const tc = domain.transferChallenge;
    const isCorrect = Math.abs(value - tc.expectedValue) <= tc.tolerance;
    setTransferResult(isCorrect ? "correct" : "wrong");
    if (isCorrect) {
      onRecordResult(domain.id, {
        structuralMastery: 100,
        transferPassed: true,
        verified: true,
      });
    }
  };

  const renderCanvas = () => {
    switch (domain.id) {
      case "scaling":
        return (
          <ScalingCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            studentLabel={activeEvaluator.formula}
            isDivergent={liveDivergent}
          />
        );
      case "linear":
        return (
          <LinearCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
          />
        );
      case "kinematics":
        return (
          <KinematicsCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
          />
        );
      case "circuits":
        return (
          <CircuitsCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
          />
        );
      case "bayes":
        return (
          <BayesCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
          />
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Optional Guided Judge Demo Banner */}
      {demoBanner && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#F4C1A5] bg-[#FFF2EA] px-4 py-3 text-xs text-[#7C2D12] sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D24]" />
            <div>
              <strong className="font-semibold text-[#16161A]">30-Second Judge Walkthrough:</strong>{" "}
              {demoBanner}
            </div>
          </div>
          {onDismissDemoBanner && (
            <button
              type="button"
              onClick={onDismissDemoBanner}
              className="shrink-0 rounded-md border border-[#F4C1A5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#9A3412] hover:bg-[#FFEDD5]"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT RAIL: 5 Microworld Selector + Problem Anchor */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="panel-card p-3">
            <p className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-[#70707C]">
              Interactive Microworlds
            </p>
            <div className="space-y-1.5">
              {DOMAIN_LIST.map((d) => {
                const state = graphState[d.id];
                const active = d.id === domainId;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onSelectDomain(d.id)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left transition",
                      active
                        ? "border-[#16161A] bg-[#16161A] text-white shadow-sm"
                        : "border-transparent bg-[#FCFBF8] text-[#16161A] hover:border-[#E4E0D8] hover:bg-white"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold">{d.shortTitle}</span>
                      {state?.verified ? (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            active ? "bg-[#0F8A65] text-white" : "bg-[#E9F7F2] text-[#0F8A65]"
                          )}
                        >
                          Verified
                        </span>
                      ) : state?.illusionCaught ? (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            active ? "bg-[#DC2626] text-white" : "bg-[#FEF2F2] text-[#DC2626]"
                          )}
                        >
                          Trap Caught
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-medium",
                            active ? "bg-white/15 text-white/90" : "bg-[#EFEBE3] text-[#70707C]"
                          )}
                        >
                          {d.subject}
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        "mt-1 font-mono-num text-[11px]",
                        active ? "text-[#10B981]" : "text-[#0E7490]"
                      )}
                    >
                      {d.invariantFormula}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Why This Matters Callout */}
          <div className="panel-card space-y-2.5 bg-[#FCFBF8] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#D95D24]">
              Why &ldquo;Right Answers&rdquo; Fail
            </p>
            <p className="text-xs leading-relaxed text-[#4A4A55]">
              Only <strong className="font-mono-num text-[#16161A]">20%</strong> of ACT 2025 test-takers met all 4 college-readiness benchmarks while GPAs climbed. Unguarded AI homework help cut real exam scores by <strong className="font-mono-num text-[#DC2626]">−17%</strong> (Wharton, <em>PNAS</em> 2025).
            </p>
            <p className="text-[11px] leading-relaxed text-[#70707C]">
              Falsify replaces MCQ answer-checking with <strong>adversarial counterexamples</strong> that shatter the illusion of competence visually.
            </p>
            <button
              type="button"
              onClick={onGoToGraph}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7490] hover:underline"
            >
              Inspect Causal Knowledge Graph <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </aside>

        {/* CENTER STAGE: Split-Reality Microworld Canvas */}
        <section className="space-y-4 lg:col-span-5">
          <div className="panel-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#EFEBE3] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#4A4A55]">
                    {domain.subject} · {domain.gradeBand}
                  </span>
                </div>
                <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#16161A]">
                  {domain.title}
                </h1>
                <p className="mt-1 text-sm text-[#4A4A55]">{domain.subtitle}</p>
              </div>
            </div>

            {/* Split-Reality Mode Switcher */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E4E0D8] bg-[#EFEBE3] p-1">
              <button
                type="button"
                disabled={!result.textbookPassCase}
                onClick={() => setViewMode("textbook")}
                className={cn(
                  "flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                  viewMode === "textbook"
                    ? "bg-white text-[#0E7490] shadow-sm"
                    : result.textbookPassCase
                    ? "text-[#4A4A55] hover:text-[#16161A]"
                    : "cursor-not-allowed text-[#9CA3AF]"
                )}
              >
                {result.textbookPassCase ? "Textbook Trap ✓" : "No Trap Case"}
              </button>
              <button
                type="button"
                disabled={result.isUnfalsified}
                onClick={() => setViewMode("counterexample")}
                className={cn(
                  "flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                  viewMode === "counterexample" && !result.isUnfalsified
                    ? "bg-white text-[#DC2626] shadow-sm"
                    : !result.isUnfalsified
                    ? "text-[#4A4A55] hover:text-[#16161A]"
                    : "cursor-not-allowed text-[#9CA3AF]"
                )}
              >
                {result.isUnfalsified ? "No Break Found" : "Counterexample ✗"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExploreParams(activeParams);
                  setViewMode("explore");
                }}
                className={cn(
                  "flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                  viewMode === "explore"
                    ? "bg-white text-[#16161A] shadow-sm"
                    : "text-[#4A4A55] hover:text-[#16161A]"
                )}
              >
                Free Explore
              </button>
            </div>

            {/* Active canvas */}
            <div className="mt-4">{renderCanvas()}</div>

            {/* Live telemetry strip */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-[#F4C1A5] bg-[#FFF2EA] p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9A3412]">
                  Your Rule
                </p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#D95D24]">
                  {domain.formatOutput(liveStudentOut)}
                </p>
              </div>
              <div className="rounded-lg border border-[#A7DEC9] bg-[#E9F7F2] p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#065F46]">
                  Reality
                </p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#0F8A65]">
                  {domain.formatOutput(liveTruthOut)}
                </p>
              </div>
              <div
                className={cn(
                  "rounded-lg border p-2.5",
                  liveDivergent
                    ? "border-[#FECACA] bg-[#FEF2F2]"
                    : "border-[#A7DEC9] bg-[#E9F7F2]"
                )}
              >
                <p
                  className={cn(
                    "text-[10px] font-semibold uppercase tracking-wide",
                    liveDivergent ? "text-[#991B1B]" : "text-[#065F46]"
                  )}
                >
                  Divergence Δ
                </p>
                <p
                  className={cn(
                    "mt-0.5 font-mono-num text-sm font-bold",
                    liveDivergent ? "text-[#DC2626]" : "text-[#0F8A65]"
                  )}
                >
                  {Number.isFinite(liveStudentOut)
                    ? `${Math.abs(liveTruthOut - liveStudentOut).toFixed(domain.outputDecimals)} ${domain.outputUnit}`.trim()
                    : "undef"}
                </p>
              </div>
              <div className="rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#70707C]">
                  Survived
                </p>
                <p className="mt-0.5 font-mono-num text-sm font-bold text-[#16161A]">
                  {result.testedCount - result.failedCount}/{result.testedCount}
                </p>
              </div>
            </div>

            {/* Interactive Parameter Sliders (always accessible in Free Explore) */}
            {viewMode === "explore" && (
              <div className="mt-4 space-y-3 rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4A4A55]">
                  <Compass className="h-3.5 w-3.5 text-[#0E7490]" />
                  Manipulate Parameters Live
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {domain.parameterDefs.map((p) => (
                    <label key={p.key} className="block space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#16161A]">
                          {p.label} ({p.symbol})
                        </span>
                        <span className="font-mono-num font-semibold text-[#0E7490]">
                          {exploreParams[p.key] ?? p.defaultValue}
                          {p.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={p.min}
                        max={p.max}
                        step={p.step}
                        value={exploreParams[p.key] ?? p.defaultValue}
                        onChange={(e) =>
                          setExploreParams((prev) => ({
                            ...prev,
                            [p.key]: Number(e.target.value),
                          }))
                        }
                        className="scientific-slider w-full"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Case explanation caption */}
            {viewMode === "textbook" && result.textbookPassCase && (
              <div className="mt-3 rounded-xl border border-[#A5F3FC] bg-[#ECFEFF] px-3.5 py-2.5 text-xs text-[#155E75]">
                <strong>The Right-Answer Trap:</strong> {result.textbookPassCase.note}
              </div>
            )}
            {viewMode === "counterexample" && result.counterexample && (
              <div className="mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                <strong>Minimal Adversarial Counterexample:</strong> {result.counterexample.clashSummary}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT CONSOLE: Hypothesis Builder, Confidence Calibration & Productive Failure Debrief */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="panel-card space-y-4 p-5">
            <div>
              <h2 className="font-display text-base font-bold text-[#16161A]">
                1. State Your Mental Model
              </h2>
              <p className="mt-0.5 text-xs text-[#70707C]">
                Pick a belief or type your own formula / plain-English rule. Falsify tries to break it.
              </p>
            </div>

            {/* Hypothesis Selector */}
            <div className="space-y-1.5">
              {domain.hypotheses.map((hyp) => {
                const selected = !customExpr && selectedHypId === hyp.id;
                return (
                  <button
                    key={hyp.id}
                    type="button"
                    onClick={() => {
                      setCustomExpr(null);
                      setSelectedHypId(hyp.id);
                      setSeenIds([]);
                      setParseError(null);
                      setSocraticAi(null);
                      setAiNote(null);
                      if (hyp.isCanonical) {
                        setViewMode("explore");
                      } else {
                        setViewMode("counterexample");
                      }
                    }}
                    className={cn(
                      "w-full rounded-xl border px-3 py-2.5 text-left transition",
                      selected
                        ? hyp.isCanonical
                          ? "border-[#0F8A65] bg-[#E9F7F2]"
                          : "border-[#D95D24] bg-[#FFF2EA]"
                        : "border-[#E4E0D8] bg-[#FCFBF8] hover:border-[#CEC8BC] hover:bg-white"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#16161A]">{hyp.label}</span>
                      <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#4A4A55] border border-[#E4E0D8]">
                        {hyp.shortFormula}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#4A4A55]">
                      {hyp.plainEnglish}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Free-form English or Formula box */}
            <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-3">
              <label
                htmlFor="custom-rule-input"
                className="text-[11px] font-semibold uppercase tracking-wide text-[#4A4A55]"
              >
                Or write your own rule / formula
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="custom-rule-input"
                  name="customRule"
                  type="text"
                  value={naturalText}
                  onChange={(e) => setNaturalText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleInterpretNaturalLanguage();
                  }}
                  placeholder={`e.g. ${domain.naturalLanguagePatterns[0]?.samplePrompt.slice(0, 38) || domain.invariantFormula}...`}
                  className="flex-1 rounded-lg border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs text-[#16161A] outline-none focus:border-[#16161A]"
                />
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={handleInterpretNaturalLanguage}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#16161A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2a2a32] disabled:opacity-60"
                >
                  {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Test"}
                </button>
              </div>
              <p className="mt-1.5 font-mono-num text-[10px] text-[#70707C]">
                Variables: {domain.customFormulaVars.map((v) => v.name).join(", ")} · {aiSettings.enabled && aiSettings.apiKey ? "Hybrid AI + Symbolic" : "Zero-Key Symbolic Parser"}
              </p>
              {parseError && <p className="mt-1 text-[11px] font-medium text-[#DC2626]">{parseError}</p>}
              {aiNote && <p className="mt-1 text-[11px] text-[#0E7490]">{aiNote}</p>}
            </div>

            {/* Confidence calibration slider */}
            <div className="space-y-1.5 border-t border-[#EFEBE3] pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#16161A]">
                  2. Pre-Test Confidence (JOL Calibration)
                </span>
                <span className="font-mono-num font-bold text-[#D95D24]">{confidence}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                className="scientific-slider w-full"
              />
              <button
                type="button"
                onClick={handleStressTest}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D95D24] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bf4e1c]"
              >
                <FlaskConical className="h-4 w-4" />
                Stress-Test My Model
              </button>
            </div>
          </div>

          {/* Cognitive Conflict / Verification Debrief Card */}
          {hasStressTested && !result.isUnfalsified && (
            <div className="panel-card space-y-3 border-[#FECACA] bg-[#FFFFFF] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                  <XCircle className="h-3.5 w-3.5" />
                  Model Falsified ({result.structuralSurvivalScore}% survived)
                </span>
                {typeof result.confidenceGap === "number" && result.confidenceGap > 20 && (
                  <span className="font-mono-num text-[11px] font-semibold text-[#D95D24]">
                    Overconfidence: +{result.confidenceGap} pts
                  </span>
                )}
              </div>

              {result.illusionOfCompetence && (
                <div className="rounded-lg border border-[#F4C1A5] bg-[#FFF2EA] p-2.5 text-xs text-[#9A3412]">
                  <strong className="inline-flex items-center gap-1 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" /> Illusion of Competence Caught!
                  </strong>{" "}
                  Your rule passed textbook check ({result.textbookPassCase?.input.label}), masking a{" "}
                  {100 - result.structuralSurvivalScore}% failure rate elsewhere.
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#16161A]">{result.diagnosis}</p>

              <div className="rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] p-3 text-xs text-[#4A4A55]">
                <strong className="text-[#0E7490]">Socratic Prompt:</strong>{" "}
                {socraticAi || result.socraticPrompt}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleAnotherCounterexample}
                  className="flex-1 rounded-lg border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-semibold text-[#16161A] hover:bg-[#F1EDE5]"
                >
                  Next Counterexample
                </button>
                <button
                  type="button"
                  onClick={handleRepairToCanonical}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0F8A65] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0c7455]"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Repair &amp; Verify
                </button>
              </div>
            </div>
          )}

          {/* Unfalsified + Transfer Challenge */}
          {hasStressTested && result.isUnfalsified && (
            <div className="panel-card space-y-3 border-[#A7DEC9] bg-[#FFFFFF] p-5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F8A65]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Unfalsified Across {result.testedCount} Cases
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#4A4A55]">{result.diagnosis}</p>

              {/* Transfer Challenge */}
              <div className="rounded-xl border border-[#A5F3FC] bg-[#ECFEFF]/60 p-3.5 space-y-2.5">
                <span className="rounded bg-[#0E7490] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                  {domain.transferChallenge.contextBadge}
                </span>
                <p className="text-xs font-medium leading-relaxed text-[#16161A]">
                  {domain.transferChallenge.prompt}
                </p>

                {domain.transferChallenge.options && (
                  <div className="grid grid-cols-2 gap-2">
                    {domain.transferChallenge.options.map((opt) => {
                      const picked = transferSelection === opt.value;
                      const isRight =
                        Math.abs(opt.value - domain.transferChallenge.expectedValue) <=
                        domain.transferChallenge.tolerance;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleCheckTransfer(opt.value)}
                          className={cn(
                            "rounded-lg border px-2.5 py-2 text-left transition",
                            picked
                              ? isRight
                                ? "border-[#0F8A65] bg-[#E9F7F2] text-[#0F8A65]"
                                : "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]"
                              : "border-[#E4E0D8] bg-white text-[#16161A] hover:border-[#0E7490]"
                          )}
                        >
                          <p className="font-mono-num text-xs font-bold">{opt.label}</p>
                          <p className="mt-0.5 text-[10px] text-[#70707C]">{opt.note}</p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {transferResult === "correct" && (
                  <div className="rounded-lg border border-[#A7DEC9] bg-[#E9F7F2] p-2.5 text-xs text-[#065F46]">
                    <strong>Transfer Verified ✓</strong> {domain.transferChallenge.explanation}
                  </div>
                )}
                {transferResult === "wrong" && (
                  <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]">
                    <strong>Hint:</strong> {domain.transferChallenge.hint}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
