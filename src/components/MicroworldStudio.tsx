"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Gauge,
  Lightbulb,
  Loader2,
  Maximize2,
  PlayCircle,
  Sparkles,
  TrendingUp,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { DOMAIN_LIST, getDomain } from "@/lib/engine/domains";
import {
  getCanonicalHypothesis,
  synthesizeCounterexample,
} from "@/lib/engine/synthesizer";
import type { KnowledgeGraphState } from "@/lib/engine/knowledge-graph";
import type {
  CounterexampleResult,
  DomainDefinition,
  DomainIconKey,
  MicroworldId,
} from "@/lib/engine/types";
import { compileSafeExpr } from "@/lib/engine/safe-expr";
import { cn } from "@/lib/utils";
import type { ClientAiSettings } from "./AiSettingsModal";
import { BayesCanvas } from "./canvases/BayesCanvas";
import { CircuitsCanvas } from "./canvases/CircuitsCanvas";
import { KinematicsCanvas } from "./canvases/KinematicsCanvas";
import { LinearCanvas } from "./canvases/LinearCanvas";
import { ScalingCanvas } from "./canvases/ScalingCanvas";

export type StudioBeat = "bet" | "clash" | "repair" | "transfer";
type CanvasViewMode = "counterexample" | "textbook" | "explore";

interface MicroworldStudioProps {
  domainId: MicroworldId;
  beat: StudioBeat;
  onBeatChange: (beat: StudioBeat) => void;
  onSelectDomain: (id: MicroworldId, startBeat?: StudioBeat) => void;
  onNextParadox: () => void;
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
  onLaunchDemo: () => void;
  demoBanner?: string | null;
  onDismissDemoBanner?: () => void;
}

const DOMAIN_ICONS: Record<DomainIconKey, React.ComponentType<{ className?: string }>> = {
  activity: Activity,
  scaling: Maximize2,
  gauge: Gauge,
  zap: Zap,
  trending: TrendingUp,
};

const BEAT_STEPS: Array<{ id: StudioBeat; num: number; label: string }> = [
  { id: "bet", num: 1, label: "Bet" },
  { id: "clash", num: 2, label: "Clash" },
  { id: "repair", num: 3, label: "Fix" },
  { id: "transfer", num: 4, label: "Prove" },
];

const SAMPLE_FORMULAS: Record<MicroworldId, Array<{ label: string; expr: string; kind: "bug" | "canonical" }>> = {
  scaling: [
    { label: "k * A0", expr: "k * A0", kind: "bug" },
    { label: "k^2 * A0", expr: "k^2 * A0", kind: "canonical" },
  ],
  bayes: [
    { label: "s", expr: "s", kind: "bug" },
    { label: "Bayes %", expr: "100*s*p/(s*p+(100-c)*(100-p))", kind: "canonical" },
  ],
  kinematics: [
    { label: "(F/m)*t", expr: "(F/m)*t", kind: "bug" },
    { label: "v0*t + 0.5*(F/m)*t^2", expr: "v0*t + 0.5*(F/m)*t^2", kind: "canonical" },
  ],
  circuits: [
    { label: "V/(R1+R2)", expr: "V/(R1+R2)", kind: "bug" },
    { label: "V*(1/R1+1/R2)", expr: "V*(1/R1+1/R2)", kind: "canonical" },
  ],
  linear: [
    { label: "m*x", expr: "m*x", kind: "bug" },
    { label: "m*x + b", expr: "m*x + b", kind: "canonical" },
  ],
};

function getDefaultParams(domain: DomainDefinition): Record<string, number> {
  const p: Record<string, number> = {};
  for (const def of domain.parameterDefs) {
    p[def.key] = def.defaultValue;
  }
  return p;
}

function getConfidenceBadge(val: number): { label: string; color: string } {
  if (val < 40) return { label: "Just guessing", color: "text-[#70707C] bg-[#EFEBE3]" };
  if (val < 75) return { label: "Somewhat sure", color: "text-[#0E7490] bg-[#ECFEFF]" };
  return { label: "Very confident", color: "text-[#D95D24] bg-[#FFF2EA]" };
}

export function MicroworldStudio({
  domainId,
  beat,
  onBeatChange,
  onSelectDomain,
  onNextParadox,
  graphState,
  aiSettings,
  onRecordResult,
  onGoToGraph,
  onLaunchDemo,
  demoBanner,
  onDismissDemoBanner,
}: MicroworldStudioProps) {
  const domain = getDomain(domainId);
  const canonical = useMemo(() => getCanonicalHypothesis(domain), [domain]);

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
  const [falsifiedHypIds, setFalsifiedHypIds] = useState<string[]>([]);
  const [attemptCount, setAttemptCount] = useState<number>(0);

  const [showOnboarding, setShowOnboarding] = useState<boolean>(true);
  const [showFormulas, setShowFormulas] = useState<boolean>(false);
  const [showCustomBox, setShowCustomBox] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);

  const [transferSelection, setTransferSelection] = useState<number | null>(null);
  const [transferResult, setTransferResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [prevDomainId, setPrevDomainId] = useState<MicroworldId>(domainId);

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
    setFalsifiedHypIds([]);
    setAttemptCount(0);
    setShowHint(false);
    setShowCustomBox(false);
    setTransferSelection(null);
    setTransferResult("idle");
  }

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
      label: hyp.studentLabel,
      formula: hyp.shortFormula,
      evaluate: hyp.evaluate,
      hypothesisId: hyp.id,
    };
  }, [customExpr, customLabel, domain, selectedHypId]);

  const result: CounterexampleResult = useMemo(() => {
    return synthesizeCounterexample(domain, activeEvaluator.evaluate, {
      ruleLabel: activeEvaluator.label,
      ruleFormula: activeEvaluator.formula,
      matchedHypothesisId: activeEvaluator.hypothesisId,
      seenInputKeys: new Set(seenIds),
      confidence,
    });
  }, [domain, activeEvaluator, seenIds, confidence]);

  const revealed = beat !== "bet";

  const activeParams = useMemo(() => {
    if (!revealed) {
      if (result.counterexample) return result.counterexample.input.params;
      return exploreParams;
    }
    if (viewMode === "textbook" && result.textbookPassCase) {
      return result.textbookPassCase.input.params;
    }
    if (viewMode === "counterexample" && result.counterexample) {
      return result.counterexample.input.params;
    }
    return exploreParams;
  }, [revealed, viewMode, result, exploreParams]);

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

  const applyTestOutcome = (res: CounterexampleResult) => {
    setShowOnboarding(false);
    setAttemptCount((c) => c + 1);
    setShowHint(false);
    commitDiagnostic(res, confidence);

    if (res.isUnfalsified) {
      setViewMode("explore");
      onBeatChange("transfer");
    } else {
      if (res.matchedHypothesisId && !falsifiedHypIds.includes(res.matchedHypothesisId)) {
        setFalsifiedHypIds((prev) => [...prev, res.matchedHypothesisId!]);
      }
      setViewMode("counterexample");
      onBeatChange("clash");
    }
  };

  const handleStressTest = () => {
    setParseError(null);
    applyTestOutcome(result);
  };

  const handleAnotherCounterexample = () => {
    const currentId = result.counterexample?.input.id;
    if (currentId) setSeenIds((prev) => [...prev, currentId]);
    setViewMode("counterexample");
  };

  const handleInterpretNaturalLanguage = async (overrideText?: string) => {
    const trimmed = (overrideText ?? naturalText).trim();
    if (overrideText !== undefined) {
      setNaturalText(overrideText);
    }
    if (!trimmed) {
      setParseError("Enter a rule in plain English or a formula using the variables listed.");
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
      applyTestOutcome(data.result);
    } catch {
      setParseError("Network error calling /api/analyze-rule.");
    } finally {
      setIsAnalyzing(false);
    }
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
            studentLabel={showFormulas ? activeEvaluator.formula : activeEvaluator.label.slice(0, 26)}
            isDivergent={liveDivergent}
            revealed={revealed}
          />
        );
      case "linear":
        return (
          <LinearCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
            revealed={revealed}
          />
        );
      case "kinematics":
        return (
          <KinematicsCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
            revealed={revealed}
          />
        );
      case "circuits":
        return (
          <CircuitsCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
            revealed={revealed}
          />
        );
      case "bayes":
        return (
          <BayesCanvas
            params={activeParams}
            studentEval={activeEvaluator.evaluate}
            truthEval={canonical.evaluate}
            isDivergent={liveDivergent}
            revealed={revealed}
          />
        );
    }
  };

  const confBadge = getConfidenceBadge(confidence);
  const currentBeatIdx = BEAT_STEPS.findIndex((s) => s.id === beat);

  return (
    <div className="space-y-4">
      {/* Guided Judge Demo Banner */}
      {demoBanner && (
        <div className="animate-fade-up flex flex-col items-start justify-between gap-3 rounded-xl border border-[#F4C1A5] bg-[#FFF2EA] px-4 py-3 text-xs text-[#7C2D12] sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 sm:items-center">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D24] sm:mt-0" />
            <div>
              <strong className="font-semibold text-[#16161A]">30s Judge Demo:</strong> {demoBanner}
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

      {/* Compact 3-step onboarding strip for newcomers */}
      {showOnboarding && !demoBanner && (
        <div className="animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E0D8] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(22,22,26,0.03)]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4A4A55]">
            <span className="inline-flex items-center gap-2 font-medium text-[#16161A]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFF2EA] font-mono-num text-[11px] font-bold text-[#D95D24]">
                1
              </span>
              Bet on a rule
            </span>
            <ArrowRight className="hidden h-3 w-3 text-[#CEC8BC] sm:inline" />
            <span className="inline-flex items-center gap-2 font-medium text-[#16161A]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FEF2F2] font-mono-num text-[11px] font-bold text-[#DC2626]">
                2
              </span>
              Watch Falsify try to break it
            </span>
            <ArrowRight className="hidden h-3 w-3 text-[#CEC8BC] sm:inline" />
            <span className="inline-flex items-center gap-2 font-medium text-[#16161A]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E9F7F2] font-mono-num text-[11px] font-bold text-[#0F8A65]">
                3
              </span>
              Fix until unbreakable
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLaunchDemo}
              className="inline-flex items-center gap-1 rounded-lg bg-[#FFF2EA] px-2.5 py-1 text-[11px] font-semibold text-[#D95D24] hover:bg-[#FFE3D2]"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              See an example clash
            </button>
            <button
              type="button"
              onClick={() => setShowOnboarding(false)}
              className="rounded-md p-1 text-[#70707C] hover:bg-[#F1EDE5] hover:text-[#16161A]"
              aria-label="Dismiss quick guide"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Horizontal 5-Paradox Selector Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5" role="tablist" aria-label="Choose a paradox lab">
        {DOMAIN_LIST.map((d) => {
          const Icon = DOMAIN_ICONS[d.iconKey];
          const state = graphState[d.id];
          const active = d.id === domainId;
          return (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                onSelectDomain(d.id, state?.verified ? "transfer" : "bet");
              }}
              className={cn(
                "group flex flex-col justify-between rounded-2xl border p-3 text-left transition-all",
                active
                  ? "border-[#16161A] bg-[#16161A] text-white shadow-sm"
                  : "border-[#E4E0D8] bg-[#FFFFFF] text-[#16161A] hover:border-[#CEC8BC] hover:bg-[#FCFBF8]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg transition",
                    active
                      ? "bg-white/15 text-[#10B981]"
                      : "bg-[#F1EDE5] text-[#4A4A55] group-hover:bg-[#E8E2D7]"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {state?.verified ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      active ? "bg-[#0F8A65] text-white" : "bg-[#E9F7F2] text-[#0F8A65]"
                    )}
                  >
                    Mastered ✓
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
                      active ? "bg-white/12 text-white/80" : "bg-[#F1EDE5] text-[#70707C]"
                    )}
                  >
                    {d.subject}
                  </span>
                )}
              </div>
              <p className="mt-2.5 font-display text-[13px] font-bold leading-snug">
                {d.studentTitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Spacious 2-Column Stage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT (7 cols): Interactive Exhibit Stage */}
        <section className="stage-elevated flex flex-col p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0E7490]">
                {domain.subject} · {domain.gradeBand}
              </span>
              <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-[#16161A]">
                {domain.studentTitle}
              </h1>
            </div>

            {/* Mode Switcher (only shown once Reality is unlocked) */}
            {revealed && (
              <div className="flex items-center gap-1 rounded-xl border border-[#E4E0D8] bg-[#EFEBE3] p-1">
                <button
                  type="button"
                  disabled={result.isUnfalsified}
                  onClick={() => setViewMode("counterexample")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                    viewMode === "counterexample" && !result.isUnfalsified
                      ? "bg-white text-[#DC2626] shadow-sm"
                      : !result.isUnfalsified
                      ? "text-[#4A4A55] hover:text-[#16161A]"
                      : "cursor-not-allowed text-[#9CA3AF]"
                  )}
                >
                  Counterexample ✗
                </button>
                <button
                  type="button"
                  disabled={!result.textbookPassCase}
                  onClick={() => setViewMode("textbook")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                    viewMode === "textbook"
                      ? "bg-white text-[#0E7490] shadow-sm"
                      : result.textbookPassCase
                      ? "text-[#4A4A55] hover:text-[#16161A]"
                      : "cursor-not-allowed text-[#9CA3AF]"
                  )}
                >
                  {result.textbookPassCase && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D95D24]" />
                  )}
                  Textbook Trap ✓
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExploreParams(activeParams);
                    setViewMode("explore");
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                    viewMode === "explore"
                      ? "bg-white text-[#16161A] shadow-sm"
                      : "text-[#4A4A55] hover:text-[#16161A]"
                  )}
                >
                  Sandbox
                </button>
              </div>
            )}
          </div>

          {/* Interactive Canvas */}
          <div className="mt-4">{renderCanvas()}</div>

          {/* Calm legend before reveal OR crisp metric strip after reveal */}
          {!revealed ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] px-4 py-2.5 text-xs text-[#4A4A55]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D95D24]" /> Amber = Your Bet
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0F8A65]" /> Emerald = Reality
                </span>
              </div>
              <span className="whitespace-nowrap font-mono-num text-[11px] text-[#70707C]">
                {result.testedCount} test cases ready
              </span>
            </div>
          ) : (
            <div className="animate-fade-up mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-[#F4C1A5] bg-[#FFF2EA] p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9A3412]">
                    Your Rule
                  </p>
                  <p className="mt-0.5 font-mono-num text-sm font-bold text-[#D95D24]">
                    {domain.formatOutput(liveStudentOut)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#A7DEC9] bg-[#E9F7F2] p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#065F46]">
                    Reality
                  </p>
                  <p className="mt-0.5 font-mono-num text-sm font-bold text-[#0F8A65]">
                    {domain.formatOutput(liveTruthOut)}
                  </p>
                </div>
                <div
                  className={cn(
                    "rounded-xl border p-2.5",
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
                    Gap Δ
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
                <div className="hidden rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-2.5 sm:block">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#70707C]">
                    Survived
                  </p>
                  <p className="mt-0.5 font-mono-num text-sm font-bold text-[#16161A]">
                    {result.testedCount - result.failedCount}/{result.testedCount}
                  </p>
                </div>
              </div>

              {viewMode === "textbook" && result.textbookPassCase && (
                <div className="rounded-xl border border-[#A5F3FC] bg-[#ECFEFF] px-3.5 py-2.5 text-xs text-[#155E75]">
                  <strong>Why Homework Missed It:</strong> {result.textbookPassCase.note}
                </div>
              )}
              {viewMode === "counterexample" && result.counterexample && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                  <strong>Breaking Case:</strong> {result.counterexample.clashSummary}
                </div>
              )}

              {/* Live Sandbox Sliders */}
              {viewMode === "explore" && (
                <div className="space-y-3 rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4A4A55]">
                    <Compass className="h-3.5 w-3.5 text-[#0E7490]" />
                    Drag to test your own values
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {domain.parameterDefs.map((p) => (
                      <label key={p.key} htmlFor={`explore-${domain.id}-${p.key}`} className="block space-y-1">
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
                          id={`explore-${domain.id}-${p.key}`}
                          name={`explore_${p.key}`}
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
            </div>
          )}
        </section>

        {/* RIGHT (5 cols): Guided 4-Beat Action Card */}
        <aside className="stage-elevated flex flex-col p-5 sm:p-6 lg:col-span-5">
          {/* 4-Beat Stepper */}
          <div className="flex items-center justify-between gap-1 border-b border-[#EFEBE3] pb-4" aria-label="Learning progress steps">
            {BEAT_STEPS.map((step, idx) => {
              const isActive = step.id === beat;
              const isPast = idx < currentBeatIdx;
              const clickable =
                step.id === "bet" ||
                step.id === "repair" ||
                (step.id === "clash" && !result.isUnfalsified && revealed) ||
                (step.id === "transfer" && result.isUnfalsified);
              return (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && onBeatChange(step.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition",
                      isActive
                        ? "bg-[#16161A] text-white"
                        : isPast
                        ? "bg-[#E9F7F2] text-[#0F8A65]"
                        : clickable
                        ? "text-[#4A4A55] hover:bg-[#F1EDE5]"
                        : "cursor-default text-[#A1A1AA]"
                    )}
                  >
                    <span className="font-mono-num text-[10px]">{step.num}</span>
                    <span>{step.label}</span>
                  </button>
                  {idx < BEAT_STEPS.length - 1 && (
                    <span className="h-px flex-1 bg-[#E4E0D8]" />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* BEAT 1: BET */}
          {beat === "bet" && (
            <div key="beat-bet" className="animate-fade-up mt-5 flex flex-1 flex-col justify-between gap-5">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D95D24]">
                      Step 1 · Predict Before Seeing
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowFormulas((v) => !v)}
                      className="text-[11px] font-medium text-[#70707C] hover:text-[#16161A] hover:underline"
                    >
                      {showFormulas ? "Hide formulas" : "Show formulas"}
                    </button>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#16161A]">
                    {domain.hookQuestion}
                  </h2>
                </div>

                {/* Friendly choice tiles */}
                <div className="space-y-2">
                  {domain.hypotheses.map((hyp) => {
                    const selected = !customExpr && selectedHypId === hyp.id;
                    return (
                      <button
                        key={hyp.id}
                        type="button"
                        onClick={() => {
                          setCustomExpr(null);
                          setSelectedHypId(hyp.id);
                          setParseError(null);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all",
                          selected
                            ? "border-[#D95D24] bg-[#FFF2EA] shadow-sm"
                            : "border-[#E4E0D8] bg-[#FCFBF8] hover:border-[#CEC8BC] hover:bg-white"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "h-4 w-4 shrink-0 rounded-full border-2 transition",
                              selected
                                ? "border-[#D95D24] bg-[#D95D24] ring-2 ring-[#F4C1A5]"
                                : "border-[#CEC8BC] bg-white"
                            )}
                          />
                          <span className="text-[13px] font-semibold text-[#16161A]">
                            {hyp.studentLabel}
                          </span>
                        </div>
                        {showFormulas && (
                          <span className="shrink-0 rounded border border-[#E4E0D8] bg-white px-1.5 py-0.5 font-mono-num text-[10px] text-[#4A4A55]">
                            {hyp.shortFormula}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Collapsible custom rule / formula */}
                <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8]">
                  <button
                    type="button"
                    onClick={() => setShowCustomBox((v) => !v)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-[#4A4A55] hover:text-[#16161A]"
                  >
                    <span>Write your own rule or formula</span>
                    {showCustomBox ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  </button>
                  {showCustomBox && (
                    <div className="space-y-2 border-t border-[#E4E0D8] px-3.5 pb-3 pt-2.5">
                      <label htmlFor="custom-rule-input" className="sr-only">
                        Write your own rule or formula
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="custom-rule-input"
                          name="customRule"
                          type="text"
                          value={naturalText}
                          onChange={(e) => setNaturalText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleInterpretNaturalLanguage();
                          }}
                          placeholder={`e.g. ${domain.invariantFormula}`}
                          className="flex-1 rounded-lg border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs text-[#16161A] outline-none focus:border-[#16161A]"
                        />
                        <button
                          type="button"
                          disabled={isAnalyzing}
                          onClick={() => handleInterpretNaturalLanguage()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#16161A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2a2a32] disabled:opacity-60"
                        >
                          {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Test"}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10px] font-medium text-[#70707C]">Try:</span>
                        {SAMPLE_FORMULAS[domain.id].map((preset) => (
                          <button
                            key={preset.expr}
                            type="button"
                            disabled={isAnalyzing}
                            onClick={() => handleInterpretNaturalLanguage(preset.expr)}
                            className={cn(
                              "rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-medium transition hover:shadow-sm disabled:opacity-60",
                              preset.kind === "bug"
                                ? "border-[#F4C1A5] bg-[#FFF2EA] text-[#D95D24]"
                                : "border-[#A7DEC9] bg-[#E9F7F2] text-[#0F8A65]"
                            )}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <p className="font-mono-num text-[10px] text-[#70707C]">
                        Vars: {domain.customFormulaVars.map((v) => v.name).join(", ")} · {aiSettings.enabled && aiSettings.apiKey ? "Hybrid AI" : "0-Key Parser"}
                      </p>
                      {parseError && <p className="text-[11px] font-medium text-[#DC2626]">{parseError}</p>}
                    </div>
                  )}
                </div>
              </div>

              {/* Confidence + Primary CTA */}
              <div className="space-y-3 border-t border-[#EFEBE3] pt-4">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="confidence-slider" className="font-semibold text-[#16161A]">
                    How sure are you?
                  </label>
                  <div className="flex items-center gap-2">
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", confBadge.color)}>
                      {confBadge.label}
                    </span>
                    <span className="font-mono-num font-bold text-[#16161A]">{confidence}%</span>
                  </div>
                </div>
                <input
                  id="confidence-slider"
                  name="confidence"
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
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D95D24] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#c04f1c]"
                >
                  Lock In &amp; Stress-Test
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* BEAT 2: CLASH */}
          {beat === "clash" && (
            <div key="beat-clash" className="animate-fade-up mt-5 flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-bold text-[#DC2626]">
                    <XCircle className="h-3.5 w-3.5" />
                    {result.illusionOfCompetence
                      ? "Illusion of Competence Caught!"
                      : "Counterexample Found!"}
                  </span>
                  {attemptCount > 1 && (
                    <span className="font-mono-num text-[11px] text-[#70707C]">
                      Attempt #{attemptCount}
                    </span>
                  )}
                </div>

                {/* Confidence vs Reality dual bar */}
                <div className="space-y-2 rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-3.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium text-[#4A4A55]">Your Confidence</span>
                      <span className="font-mono-num font-bold text-[#D95D24]">{confidence}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEBE3]">
                      <div
                        className="h-full rounded-full bg-[#D95D24] transition-all duration-500"
                        style={{ width: `${confidence}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium text-[#4A4A55]">Cases Your Rule Survived</span>
                      <span className="font-mono-num font-bold text-[#DC2626]">
                        {result.structuralSurvivalScore}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEBE3]">
                      <div
                        className="h-full rounded-full bg-[#DC2626] transition-all duration-500"
                        style={{ width: `${Math.max(3, result.structuralSurvivalScore)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-[13px] leading-relaxed text-[#16161A]">{result.diagnosis}</p>

                {aiNote && (
                  <p className="text-[11px] text-[#0E7490]">{aiNote}</p>
                )}

                {/* Textbook Trap toggle button */}
                {result.textbookPassCase && (
                  <button
                    type="button"
                    onClick={() =>
                      setViewMode((m) => (m === "textbook" ? "counterexample" : "textbook"))
                    }
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition",
                      viewMode === "textbook"
                        ? "border-[#0E7490] bg-[#ECFEFF] text-[#0E7490]"
                        : "border-[#F4C1A5] bg-[#FFF2EA] text-[#9A3412] hover:bg-[#FFE6D6]"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {viewMode === "textbook"
                        ? "Back to Breaking Counterexample"
                        : "See Why Homework Missed This ✓"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {/* Collapsible Socratic Hint */}
                <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8]">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-semibold text-[#0E7490]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Need a hint?
                    </span>
                    {showHint ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  </button>
                  {showHint && (
                    <p className="border-t border-[#E4E0D8] px-3.5 pb-3 pt-2 text-xs leading-relaxed text-[#4A4A55]">
                      {socraticAi || result.socraticPrompt}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-[#EFEBE3] pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={handleAnotherCounterexample}
                  className="flex-1 rounded-xl border border-[#E4E0D8] bg-white px-3 py-2.5 text-xs font-semibold text-[#16161A] hover:bg-[#F1EDE5]"
                >
                  Another Example
                </button>
                <button
                  type="button"
                  onClick={() => onBeatChange("repair")}
                  className="inline-flex flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-[#16161A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#2a2a32]"
                >
                  Fix My Mental Model
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* BEAT 3: REPAIR */}
          {beat === "repair" && (
            <div key="beat-repair" className="animate-fade-up mt-5 flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0E7490]">
                    Step 3 · Repair Your Rule
                  </span>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#16161A]">
                    Revise your rule so Falsify can&apos;t break it
                  </h2>
                  <p className="mt-0.5 text-xs text-[#70707C]">
                    Crossed-out rules already failed a stress-test. Pick a stronger rule or write your own formula.
                  </p>
                </div>

                <div className="space-y-2">
                  {domain.hypotheses.map((hyp) => {
                    const selected = !customExpr && selectedHypId === hyp.id;
                    const busted = falsifiedHypIds.includes(hyp.id);
                    return (
                      <button
                        key={hyp.id}
                        type="button"
                        onClick={() => {
                          setCustomExpr(null);
                          setSelectedHypId(hyp.id);
                          setParseError(null);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all",
                          selected && !busted
                            ? "border-[#0F8A65] bg-[#E9F7F2] shadow-sm"
                            : selected && busted
                            ? "border-[#FECACA] bg-[#FEF2F2]"
                            : busted
                            ? "border-[#EFEBE3] bg-[#F8F6F1] opacity-65 hover:opacity-100"
                            : "border-[#E4E0D8] bg-[#FCFBF8] hover:border-[#CEC8BC] hover:bg-white"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "h-4 w-4 shrink-0 rounded-full border-2",
                              selected && !busted
                                ? "border-[#0F8A65] bg-[#0F8A65] ring-2 ring-[#A7DEC9]"
                                : selected && busted
                                ? "border-[#DC2626] bg-[#DC2626] ring-2 ring-[#FECACA]"
                                : "border-[#CEC8BC] bg-white"
                            )}
                          />
                          <span
                            className={cn(
                              "text-[13px] font-semibold",
                              busted ? "text-[#70707C] line-through" : "text-[#16161A]"
                            )}
                          >
                            {hyp.studentLabel}
                          </span>
                        </div>
                        {busted ? (
                          <span className="shrink-0 rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#DC2626]">
                            Busted ✗
                          </span>
                        ) : showFormulas ? (
                          <span className="shrink-0 rounded border border-[#E4E0D8] bg-white px-1.5 py-0.5 font-mono-num text-[10px] text-[#4A4A55]">
                            {hyp.shortFormula}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {/* Custom formula quick bar */}
                <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-3">
                  <label htmlFor="repair-rule-input" className="text-[11px] font-semibold text-[#4A4A55]">
                    Or type a formula ({domain.customFormulaVars.map((v) => v.name).join(", ")})
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="repair-rule-input"
                      name="repairRule"
                      type="text"
                      value={naturalText}
                      onChange={(e) => setNaturalText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleInterpretNaturalLanguage();
                      }}
                      placeholder={domain.invariantFormula}
                      className="flex-1 rounded-lg border border-[#E4E0D8] bg-white px-2.5 py-1.5 font-mono-num text-xs text-[#16161A] outline-none focus:border-[#0F8A65]"
                    />
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => handleInterpretNaturalLanguage()}
                      className="rounded-lg border border-[#E4E0D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#16161A] hover:bg-[#F1EDE5]"
                    >
                      {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Check"}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-medium text-[#70707C]">Quick test:</span>
                    {SAMPLE_FORMULAS[domain.id].map((preset) => (
                      <button
                        key={preset.expr}
                        type="button"
                        disabled={isAnalyzing}
                        onClick={() => handleInterpretNaturalLanguage(preset.expr)}
                        className={cn(
                          "rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-medium transition hover:shadow-sm disabled:opacity-60",
                          preset.kind === "bug"
                            ? "border-[#F4C1A5] bg-[#FFF2EA] text-[#D95D24]"
                            : "border-[#A7DEC9] bg-[#E9F7F2] text-[#0F8A65]"
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {parseError && <p className="mt-1 text-[11px] font-medium text-[#DC2626]">{parseError}</p>}
                </div>
              </div>

              <div className="border-t border-[#EFEBE3] pt-4">
                <button
                  type="button"
                  onClick={handleStressTest}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F8A65] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0c7455]"
                >
                  Test My Fix
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* BEAT 4: PROVE (TRANSFER) */}
          {beat === "transfer" && (
            <div key="beat-transfer" className="animate-fade-up mt-5 flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="rounded-xl border border-[#A7DEC9] bg-[#E9F7F2] px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F8A65]">
                    <CheckCircle2 className="h-4 w-4" />
                    Unfalsified! 0/{result.testedCount} breaks found
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#065F46]">
                    Now prove it in a real-world twist:
                  </p>
                </div>

                <div className="space-y-2.5">
                  <span className="inline-block rounded-md bg-[#ECFEFF] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0E7490]">
                    {domain.transferChallenge.contextBadge}
                  </span>
                  <p className="text-[13px] font-medium leading-relaxed text-[#16161A]">
                    {domain.transferChallenge.prompt}
                  </p>

                  {domain.transferChallenge.options && (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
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
                              "rounded-xl border px-3 py-2.5 text-left transition-all",
                              picked
                                ? isRight
                                  ? "border-[#0F8A65] bg-[#E9F7F2] text-[#0F8A65] shadow-sm"
                                  : "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]"
                                : "border-[#E4E0D8] bg-[#FCFBF8] text-[#16161A] hover:border-[#0E7490] hover:bg-white"
                            )}
                          >
                            <p className="font-mono-num text-sm font-bold">{opt.label}</p>
                            <p className="mt-0.5 text-[10px] leading-snug text-[#70707C]">
                              {opt.note}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {transferResult === "correct" && (
                    <div className="animate-fade-up rounded-xl border border-[#A7DEC9] bg-[#E9F7F2] p-3 text-xs leading-relaxed text-[#065F46]">
                      <strong>Paradox Mastered ✓</strong> {domain.transferChallenge.explanation}
                    </div>
                  )}
                  {transferResult === "wrong" && (
                    <div className="animate-fade-up rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                      <strong>Hint:</strong> {domain.transferChallenge.hint}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-[#EFEBE3] pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={onGoToGraph}
                  className="flex-1 rounded-xl border border-[#E4E0D8] bg-white px-3 py-2.5 text-xs font-semibold text-[#16161A] hover:bg-[#F1EDE5]"
                >
                  View Concept Map
                </button>
                <button
                  type="button"
                  onClick={onNextParadox}
                  className="inline-flex flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-[#16161A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#2a2a32]"
                >
                  Try Next Paradox
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
