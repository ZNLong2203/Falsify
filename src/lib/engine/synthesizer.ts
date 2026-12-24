import { compileSafeExpr, SafeExprError } from "./safe-expr";
import type {
  CounterexampleResult,
  DomainDefinition,
  DomainInput,
  Hypothesis,
  MatchedRule,
} from "./types";

export function getCanonicalHypothesis(domain: DomainDefinition): Hypothesis {
  const found = domain.hypotheses.find((h) => h.isCanonical);
  if (!found) {
    throw new Error(`Domain "${domain.id}" is missing a canonical hypothesis.`);
  }
  return found;
}

function isNumericallyEqual(a: number, b: number, tolerance: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= tolerance;
}

export function findTextbookPassCase(
  domain: DomainDefinition,
  evalFn: (params: Record<string, number>) => number
): CounterexampleResult["textbookPassCase"] | undefined {
  const canonical = getCanonicalHypothesis(domain);

  const sortedCandidates = [...domain.candidateGrid].sort((a, b) => {
    const styleScoreA = a.isTextbookStyle ? 0 : 1;
    const styleScoreB = b.isTextbookStyle ? 0 : 1;
    if (styleScoreA !== styleScoreB) return styleScoreA - styleScoreB;
    return a.complexity - b.complexity;
  });

  for (const input of sortedCandidates) {
    const truthOutput = canonical.evaluate(input.params);
    const studentOutput = evalFn(input.params);
    if (isNumericallyEqual(studentOutput, truthOutput, domain.tolerance)) {
      return {
        input,
        studentOutput,
        truthOutput,
        note: domain.getTextbookNote(input, truthOutput),
      };
    }
  }
  return undefined;
}

export interface SynthesisOptions {
  ruleLabel?: string;
  ruleFormula?: string;
  matchedHypothesisId?: string | null;
  seenInputKeys?: Set<string>;
  confidence?: number;
}

/**
 * Synthesizes a minimal adversarial counterexample maximizing cognitive divergence
 * per unit input complexity, and checks whether a flawed rule passes textbook cases.
 */
export function synthesizeCounterexample(
  domain: DomainDefinition,
  evalFn: (params: Record<string, number>) => number,
  options: SynthesisOptions = {}
): CounterexampleResult {
  const canonical = getCanonicalHypothesis(domain);
  const matchedHypothesis =
    options.matchedHypothesisId != null
      ? domain.hypotheses.find((h) => h.id === options.matchedHypothesisId) ?? null
      : null;

  // 1. Exhaustive verification over the domain grid
  let failedCount = 0;
  for (const input of domain.verificationGrid) {
    const truth = canonical.evaluate(input.params);
    const pred = evalFn(input.params);
    if (!isNumericallyEqual(pred, truth, domain.tolerance)) {
      failedCount++;
    }
  }

  const testedCount = domain.verificationGrid.length;
  const passRate = testedCount === 0 ? 1 : (testedCount - failedCount) / testedCount;
  const structuralSurvivalScore = Math.round(passRate * 100);
  const isUnfalsified = failedCount === 0;

  const confidence = options.confidence;
  const confidenceGap =
    typeof confidence === "number" ? Math.round(confidence - structuralSurvivalScore) : undefined;

  const ruleLabel = options.ruleLabel ?? matchedHypothesis?.label ?? "Custom Rule";
  const ruleFormula = options.ruleFormula ?? matchedHypothesis?.shortFormula ?? "custom(x)";

  if (isUnfalsified) {
    return {
      domainId: domain.id,
      ruleLabel,
      ruleFormula,
      isUnfalsified: true,
      testedCount,
      failedCount: 0,
      passRate: 1,
      structuralSurvivalScore: 100,
      matchedHypothesisId: matchedHypothesis?.id ?? canonical.id,
      diagnosis: `No counterexample found across ${testedCount} tested cases. Your rule survived every adversarial stress-test in this microworld.`,
      socraticPrompt: `Now prove you can transfer "${domain.invariantName}" outside familiar textbook wording by completing the transfer challenge below.`,
      confidence,
      confidenceGap,
      illusionOfCompetence: false,
    };
  }

  // 2. Search candidateGrid for minimal adversarial counterexample
  const textbookPassCase = findTextbookPassCase(domain, evalFn);

  const pickBest = (respectSeen: boolean): { input: DomainInput; score: number; pred: number; truth: number } | null => {
    let best: { input: DomainInput; score: number; pred: number; truth: number } | null = null;

    for (const input of domain.candidateGrid) {
      if (respectSeen && options.seenInputKeys?.has(input.id)) continue;

      const truth = canonical.evaluate(input.params);
      const pred = evalFn(input.params);
      if (isNumericallyEqual(pred, truth, domain.tolerance)) continue;

      const absError = Number.isFinite(pred) ? Math.abs(pred - truth) : domain.scaleForError * 3;
      const normalizedDivergence = Math.min(absError / Math.max(domain.scaleForError, 1e-6), 4);
      const isReversal =
        Number.isFinite(pred) &&
        ((pred > 0 && truth < 0) || (pred < 0 && truth > 0) || Math.abs(pred - truth) > Math.abs(truth) * 0.8);
      const reversalBonus = isReversal ? 1.5 : 1.0;

      // Penalize complex inputs so the counterexample is maximally simple and memorable
      const complexityPenalty = 1 + 0.35 * input.complexity;
      const score = (normalizedDivergence * reversalBonus) / complexityPenalty;

      if (!best || score > best.score) {
        best = { input, score, pred, truth };
      }
    }

    return best;
  };

  let chosen = pickBest(true);
  if (!chosen) {
    chosen = pickBest(false);
  }

  // Fallback to first failing verificationGrid item if candidateGrid had none
  if (!chosen) {
    for (const input of domain.verificationGrid) {
      const truth = canonical.evaluate(input.params);
      const pred = evalFn(input.params);
      if (!isNumericallyEqual(pred, truth, domain.tolerance)) {
        chosen = { input, score: 1, pred, truth };
        break;
      }
    }
  }

  const counterexample = chosen
    ? (() => {
        const absError = Number.isFinite(chosen.pred) ? Math.abs(chosen.pred - chosen.truth) : Number.POSITIVE_INFINITY;
        const denom = Math.max(Math.abs(chosen.truth), 1e-6);
        const relErrorPercent = Number.isFinite(absError)
          ? Math.round((absError / denom) * 100)
          : 999;
        const isDirectionalReversal =
          Number.isFinite(chosen.pred) &&
          ((chosen.pred > 0 && chosen.truth < 0) || (chosen.pred < 0 && chosen.truth > 0));
        return {
          input: chosen.input,
          studentOutput: chosen.pred,
          truthOutput: chosen.truth,
          absError,
          relErrorPercent,
          isDirectionalReversal,
          clashSummary: domain.describeClash(chosen.input, chosen.pred, chosen.truth, matchedHypothesis),
        };
      })()
    : undefined;

  const illusionOfCompetence = Boolean(
    textbookPassCase && !isUnfalsified && (confidence === undefined || confidence >= 65)
  );

  const diagnosis = matchedHypothesis
    ? matchedHypothesis.explanationOnClash
    : `Your rule diverged from reality on ${failedCount} of ${testedCount} stress-test cases (${structuralSurvivalScore}% structural survival). Compare the amber prediction against the emerald simulation below.`;

  const socraticPrompt = matchedHypothesis
    ? matchedHypothesis.socraticHint
    : `Look at the simplest breaking case (${counterexample?.input.label ?? "shown on canvas"}). Which invariant changes when that parameter shifts?`;

  return {
    domainId: domain.id,
    ruleLabel,
    ruleFormula,
    isUnfalsified: false,
    testedCount,
    failedCount,
    passRate,
    structuralSurvivalScore,
    textbookPassCase,
    counterexample,
    matchedHypothesisId: matchedHypothesis?.id ?? null,
    diagnosis,
    socraticPrompt,
    confidence,
    confidenceGap,
    illusionOfCompetence,
  };
}

/**
 * Checks whether a custom evaluated rule is behaviorally equivalent to any hypothesis in the domain.
 */
export function identifyClosestHypothesis(
  domain: DomainDefinition,
  evalFn: (params: Record<string, number>) => number
): Hypothesis | null {
  for (const hyp of domain.hypotheses) {
    let allMatch = true;
    for (const input of domain.verificationGrid) {
      const a = evalFn(input.params);
      const b = hyp.evaluate(input.params);
      if (!isNumericallyEqual(a, b, domain.tolerance)) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return hyp;
  }
  return null;
}

/**
 * Deterministic multi-strategy parser converting a learner's formula OR English mental model
 * into an executable rule within the domain.
 */
export function matchNaturalLanguageRule(
  domain: DomainDefinition,
  rawText: string
): { rule: MatchedRule | null; error?: string } {
  const text = rawText.trim();
  if (!text) {
    return { rule: null, error: "Enter a mental model in plain English or a formula." };
  }

  const allowedVars = domain.customFormulaVars.map((v) => v.name);

  // Strategy 1: Try parsing as a mathematical formula if it looks expression-like
  const looksLikeFormula = /^[a-zA-Z0-9_\s+\-*/^().,=×÷−²³π]+$/.test(text) && /[+\-*/^=0-9]/.test(text);
  if (looksLikeFormula) {
    try {
      const compiled = compileSafeExpr(text, allowedVars);
      const matched = identifyClosestHypothesis(domain, compiled.evaluate);
      if (matched) {
        return {
          rule: {
            source: "formula",
            hypothesisId: matched.id,
            label: matched.label,
            formula: compiled.normalized,
            expression: compiled.normalized,
            confidenceNote: `Parsed formula and matched structurally to "${matched.label}" across ${domain.verificationGrid.length} points.`,
            evaluate: compiled.evaluate,
          },
        };
      }
      return {
        rule: {
          source: "formula",
          hypothesisId: null,
          label: "Custom Formula",
          formula: compiled.normalized,
          expression: compiled.normalized,
          confidenceNote: "Compiled safely with recursive-descent parser (no eval).",
          evaluate: compiled.evaluate,
        },
      };
    } catch (err) {
      // Only surface formula error if the input clearly contains operators/equals and no English prose
      const wordCount = text.split(/\s+/).length;
      if (wordCount <= 3 && text.includes("=")) {
        const msg = err instanceof SafeExprError ? err.message : "Invalid formula syntax";
        return { rule: null, error: msg };
      }
    }
  }

  // Strategy 2: Deterministic semantic keyword matching against domain patterns
  const lower = text.toLowerCase();
  let bestMatch: { hypothesisId: string; score: number } | null = null;

  for (const pattern of domain.naturalLanguagePatterns) {
    let score = 0;
    for (const group of pattern.keywords) {
      const hit = group.some((kw) => lower.includes(kw.toLowerCase()));
      if (hit) score++;
    }
    if (score >= 1 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { hypothesisId: pattern.hypothesisId, score };
    }
  }

  if (bestMatch) {
    const hyp = domain.hypotheses.find((h) => h.id === bestMatch.hypothesisId);
    if (hyp) {
      return {
        rule: {
          source: "keyword_match",
          hypothesisId: hyp.id,
          label: hyp.label,
          formula: hyp.shortFormula,
          confidenceNote: `Matched natural-language pattern (${bestMatch.score} signal${bestMatch.score > 1 ? "s" : ""}) deterministically.`,
          evaluate: hyp.evaluate,
        },
      };
    }
  }

  return {
    rule: null,
    error: `Could not map that rule deterministically. Try a formula using (${allowedVars.join(", ")}) or pick a hypothesis below.`,
  };
}
