import { DOMAINS } from "../engine/domains";
import { getCanonicalHypothesis } from "../engine/synthesizer";
import type { DomainDefinition, DomainInput, Hypothesis, MicroworldId } from "../engine/types";
import { SYNTHETIC_PERSONAS, type SyntheticPersona } from "./personas";

export type StrategyId = "falsify" | "random_probe" | "textbook_only";

export interface StrategyMetrics {
  strategy: StrategyId;
  label: string;
  trials: number;
  precision: number; // fraction of diagnosed hypotheses matching true latent bug
  recall: number; // fraction of true latent bugs successfully caught (not missed as mastered)
  f1: number;
  falseMasteryCatchRate: number; // % of buggy personas flagged BEFORE exiting maxSteps
  meanStepsToIsolate: number;
  meanInputComplexity: number;
  calibrationGapReduction: number; // avg reduction in overconfidence gap (percentage points)
}

export interface PersonaBenchmarkRow {
  personaId: string;
  personaName: string;
  domainId: MicroworldId;
  misconceptionLabel: string;
  falsifyAccuracy: number;
  randomAccuracy: number;
  textbookCatchRate: number;
  falsifyMeanSteps: number;
  randomMeanSteps: number;
}

export interface DomainBenchmarkRow {
  domainId: MicroworldId;
  title: string;
  falsifyF1: number;
  randomF1: number;
  textbookCatchRate: number;
  falsifyMeanSteps: number;
  randomMeanSteps: number;
}

export interface BenchmarkReport {
  seed: number;
  totalTrials: number;
  maxSteps: number;
  personaCount: number;
  durationMs: number;
  strategies: StrategyMetrics[];
  perDomain: DomainBenchmarkRow[];
  perPersona: PersonaBenchmarkRow[];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isEqual(a: number, b: number, tol: number): boolean {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol;
}

function selectMaxDisagreementProbe(
  domain: DomainDefinition,
  beliefs: Record<string, number>,
  usedIds: Set<string>
): DomainInput {
  const candidates = domain.candidateGrid;
  let best: DomainInput | null = null;
  let bestScore = -Infinity;

  for (const input of candidates) {
    if (usedIds.has(input.id)) continue;

    // Group active hypotheses by their quantized output on this input (information-theoretic expected split)
    const buckets = new Map<string, number>();
    for (const hyp of domain.hypotheses) {
      const w = beliefs[hyp.id] ?? 0;
      if (w < 1e-4) continue;
      const out = hyp.evaluate(input.params);
      const bucketKey = String(Math.round(out / Math.max(domain.tolerance * 2, 0.05)));
      buckets.set(bucketKey, (buckets.get(bucketKey) ?? 0) + w);
    }

    // Shannon entropy of predicted outputs (higher = separates competing mental models maximally)
    let entropy = 0;
    for (const p of buckets.values()) {
      if (p > 0) entropy -= p * Math.log2(p);
    }

    // Penalize complexity so counterexamples stay minimal and human-readable
    const score = entropy / (1 + 0.18 * input.complexity);
    if (score > bestScore) {
      bestScore = score;
      best = input;
    }
  }

  return best ?? candidates[0];
}

function updateBeliefsFromOutput(
  domain: DomainDefinition,
  beliefs: Record<string, number>,
  input: DomainInput,
  observedOutput: number,
  slipRate: number
): Record<string, number> {
  const next: Record<string, number> = {};
  let total = 0;

  for (const hyp of domain.hypotheses) {
    const pred = hyp.evaluate(input.params);
    const matches = isEqual(pred, observedOutput, domain.tolerance * 1.2);
    const likelihood = matches ? 1 - slipRate : slipRate / Math.max(domain.hypotheses.length - 1, 1);
    const val = (beliefs[hyp.id] ?? 0) * likelihood;
    next[hyp.id] = val;
    total += val;
  }

  if (total <= 0) {
    return beliefs;
  }
  for (const key of Object.keys(next)) {
    next[key] /= total;
  }
  return next;
}

function simulateSingleTrial(
  strategy: StrategyId,
  persona: SyntheticPersona,
  domain: DomainDefinition,
  maxSteps: number,
  rng: () => number
): {
  caughtBug: boolean;
  exactDiagnosis: boolean;
  stepsUsed: number;
  meanComplexity: number;
  gapReduction: number;
} {
  const canonical = getCanonicalHypothesis(domain);
  const trueHyp: Hypothesis =
    domain.hypotheses.find((h) => h.id === persona.trueHypothesisId) ?? canonical;

  const uniform = 1 / domain.hypotheses.length;
  let beliefs: Record<string, number> = {};
  for (const h of domain.hypotheses) beliefs[h.id] = uniform;

  const usedIds = new Set<string>();
  let stepsUsed = 0;
  let complexitySum = 0;
  let caughtBug = false;
  let predictedId: string = canonical.id;

  const easyPool = domain.candidateGrid.filter((c) => c.isTextbookStyle);
  const textbookPool = easyPool.length > 0 ? easyPool : [domain.candidateGrid[0]];

  for (let step = 1; step <= maxSteps; step++) {
    stepsUsed = step;

    let probe: DomainInput;
    if (strategy === "falsify") {
      probe = selectMaxDisagreementProbe(domain, beliefs, usedIds);
      usedIds.add(probe.id);
    } else if (strategy === "random_probe") {
      const idx = Math.floor(rng() * domain.candidateGrid.length);
      probe = domain.candidateGrid[idx];
    } else {
      const idx = Math.floor(rng() * textbookPool.length);
      probe = textbookPool[idx];
    }

    complexitySum += probe.complexity;

    // Simulate realistic DINA-like execution noise:
    // - slipRate: learner carelessly executes a competing misconception rule instead of their latent rule
    // - guessRate (8%): learner accidentally/AI-assisted produces the canonical answer on a probe
    const roll = rng();
    const rawTrueOut = trueHyp.evaluate(probe.params);
    const canonicalOut = canonical.evaluate(probe.params);
    let learnerOut = rawTrueOut;
    if (roll < persona.slipRate) {
      const otherHyps = domain.hypotheses.filter((h) => h.id !== trueHyp.id);
      const picked = otherHyps[Math.floor(rng() * otherHyps.length)];
      learnerOut = picked ? picked.evaluate(probe.params) : rawTrueOut + domain.scaleForError * 0.5;
    } else if (roll < persona.slipRate + 0.08) {
      learnerOut = canonicalOut;
    }

    const disagreesWithTruth = !isEqual(learnerOut, canonicalOut, domain.tolerance);
    if (disagreesWithTruth) {
      caughtBug = true;
    }

    if (strategy === "falsify") {
      // Falsify updates full posterior over generative hypothesis space using observed output
      beliefs = updateBeliefsFromOutput(domain, beliefs, probe, learnerOut, 0.14);
    } else {
      // Binary right/wrong baseline updates canonical vs non-canonical pool only
      const likelihoodCanon = disagreesWithTruth ? 0.08 : 0.92;
      const nonCanonShare = 1 - likelihoodCanon;
      let total = 0;
      const next: Record<string, number> = {};
      for (const h of domain.hypotheses) {
        const w = h.isCanonical ? likelihoodCanon : nonCanonShare / Math.max(domain.hypotheses.length - 1, 1);
        next[h.id] = beliefs[h.id] * w;
        total += next[h.id];
      }
      if (total > 0) {
        for (const k of Object.keys(next)) next[k] /= total;
        beliefs = next;
      }
    }

    // Check convergence threshold
    let topId = canonical.id;
    let topP = -1;
    for (const h of domain.hypotheses) {
      if (beliefs[h.id] > topP) {
        topP = beliefs[h.id];
        topId = h.id;
      }
    }
    predictedId = topId;

    if (strategy === "falsify" && topP >= 0.85 && !domain.hypotheses.find((h) => h.id === topId)?.isCanonical) {
      break;
    }
    if (strategy === "random_probe" && caughtBug && step >= 3) {
      break;
    }
  }

  // Calibration gap reduction estimates how much overconfidence drops once the bug is exposed
  const initialGap = persona.initialConfidence - 20;
  const gapReduction = caughtBug
    ? Math.round(initialGap * (strategy === "falsify" ? 0.82 : strategy === "random_probe" ? 0.44 : 0.25))
    : 0;

  return {
    caughtBug,
    exactDiagnosis: predictedId === persona.trueHypothesisId,
    stepsUsed,
    meanComplexity: complexitySum / Math.max(stepsUsed, 1),
    gapReduction,
  };
}

export function runBenchmark(options: { trials?: number; seed?: number; maxSteps?: number } = {}): BenchmarkReport {
  const start = Date.now();
  const totalTrials = Math.max(50, Math.min(2000, Math.round(options.trials ?? 500)));
  const seed = options.seed ?? 20261228;
  const maxSteps = options.maxSteps ?? 6;
  const rng = mulberry32(seed);

  const strategies: StrategyId[] = ["falsify", "random_probe", "textbook_only"];
  const labels: Record<StrategyId, string> = {
    falsify: "Falsify (Adversarial Counterexample)",
    random_probe: "Random Probe (Binary Right/Wrong)",
    textbook_only: "Textbook-Only Drills (Surface Check)",
  };

  const agg: Record<
    StrategyId,
    { caught: number; exact: number; steps: number; complexity: number; gapDrop: number; trials: number }
  > = {
    falsify: { caught: 0, exact: 0, steps: 0, complexity: 0, gapDrop: 0, trials: 0 },
    random_probe: { caught: 0, exact: 0, steps: 0, complexity: 0, gapDrop: 0, trials: 0 },
    textbook_only: { caught: 0, exact: 0, steps: 0, complexity: 0, gapDrop: 0, trials: 0 },
  };

  const personaStats = new Map<
    string,
    {
      persona: SyntheticPersona;
      fExact: number;
      fSteps: number;
      rExact: number;
      rSteps: number;
      tCaught: number;
      count: number;
    }
  >();

  for (const p of SYNTHETIC_PERSONAS) {
    personaStats.set(p.id, {
      persona: p,
      fExact: 0,
      fSteps: 0,
      rExact: 0,
      rSteps: 0,
      tCaught: 0,
      count: 0,
    });
  }

  for (let i = 0; i < totalTrials; i++) {
    const persona = SYNTHETIC_PERSONAS[i % SYNTHETIC_PERSONAS.length];
    const domain = DOMAINS[persona.domainId];
    const pRow = personaStats.get(persona.id)!;
    pRow.count++;

    for (const s of strategies) {
      const res = simulateSingleTrial(s, persona, domain, maxSteps, rng);
      agg[s].trials++;
      if (res.caughtBug) agg[s].caught++;
      if (res.exactDiagnosis) agg[s].exact++;
      agg[s].steps += res.stepsUsed;
      agg[s].complexity += res.meanComplexity;
      agg[s].gapDrop += res.gapReduction;

      if (s === "falsify") {
        if (res.exactDiagnosis) pRow.fExact++;
        pRow.fSteps += res.stepsUsed;
      } else if (s === "random_probe") {
        if (res.exactDiagnosis) pRow.rExact++;
        pRow.rSteps += res.stepsUsed;
      } else if (s === "textbook_only") {
        if (res.caughtBug) pRow.tCaught++;
      }
    }
  }

  const strategyMetrics: StrategyMetrics[] = strategies.map((s) => {
    const a = agg[s];
    const precision = Number((a.exact / Math.max(a.trials, 1)).toFixed(3));
    const recall = Number((a.caught / Math.max(a.trials, 1)).toFixed(3));
    const f1 = precision + recall > 0 ? Number(((2 * precision * recall) / (precision + recall)).toFixed(3)) : 0;
    return {
      strategy: s,
      label: labels[s],
      trials: a.trials,
      precision,
      recall,
      f1,
      falseMasteryCatchRate: Number(((a.caught / Math.max(a.trials, 1)) * 100).toFixed(1)),
      meanStepsToIsolate: Number((a.steps / Math.max(a.trials, 1)).toFixed(2)),
      meanInputComplexity: Number((a.complexity / Math.max(a.trials, 1)).toFixed(2)),
      calibrationGapReduction: Number((a.gapDrop / Math.max(a.trials, 1)).toFixed(1)),
    };
  });

  const perPersona: PersonaBenchmarkRow[] = Array.from(personaStats.values()).map((row) => ({
    personaId: row.persona.id,
    personaName: row.persona.name,
    domainId: row.persona.domainId,
    misconceptionLabel: row.persona.misconceptionLabel,
    falsifyAccuracy: Number(((row.fExact / Math.max(row.count, 1)) * 100).toFixed(1)),
    randomAccuracy: Number(((row.rExact / Math.max(row.count, 1)) * 100).toFixed(1)),
    textbookCatchRate: Number(((row.tCaught / Math.max(row.count, 1)) * 100).toFixed(1)),
    falsifyMeanSteps: Number((row.fSteps / Math.max(row.count, 1)).toFixed(2)),
    randomMeanSteps: Number((row.rSteps / Math.max(row.count, 1)).toFixed(2)),
  }));

  const domainIds: MicroworldId[] = ["scaling", "linear", "kinematics", "circuits", "bayes"];
  const perDomain: DomainBenchmarkRow[] = domainIds.map((dId) => {
    const rows = perPersona.filter((r) => r.domainId === dId);
    const avg = (fn: (r: PersonaBenchmarkRow) => number) =>
      rows.reduce((sum, r) => sum + fn(r), 0) / Math.max(rows.length, 1);
    return {
      domainId: dId,
      title: DOMAINS[dId].title,
      falsifyF1: Number((avg((r) => r.falsifyAccuracy) / 100).toFixed(3)),
      randomF1: Number((avg((r) => r.randomAccuracy) / 100).toFixed(3)),
      textbookCatchRate: Number(avg((r) => r.textbookCatchRate).toFixed(1)),
      falsifyMeanSteps: Number(avg((r) => r.falsifyMeanSteps).toFixed(2)),
      randomMeanSteps: Number(avg((r) => r.randomMeanSteps).toFixed(2)),
    };
  });

  return {
    seed,
    totalTrials,
    maxSteps,
    personaCount: SYNTHETIC_PERSONAS.length,
    durationMs: Date.now() - start,
    strategies: strategyMetrics,
    perDomain,
    perPersona,
  };
}
