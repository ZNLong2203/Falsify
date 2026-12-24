import type { DomainDefinition, DomainInput } from "../types";

// All parameters are percentages (0..100 or 0.5..50) for maximum readability.
// p = base rate prevalence (%), s = sensitivity / true positive rate (%), c = specificity / true negative rate (%)
function bayesPercent(pPct: number, sPct: number, cPct: number): number {
  const p = pPct / 100;
  const s = sPct / 100;
  const fpRate = 1 - cPct / 100;
  const denom = s * p + fpRate * (1 - p);
  if (denom === 0) return 0;
  return ((s * p) / denom) * 100;
}

const candidateGrid: DomainInput[] = [
  { id: "p50_s90_c90", params: { p: 50, s: 90, c: 90 }, label: "Base rate 50%, Sens 90%, Spec 90%", complexity: 1.0, isTextbookStyle: true },
  { id: "p1_s90_c90", params: { p: 1, s: 90, c: 90 }, label: "Base rate 1%, Sens 90%, Spec 90%", complexity: 1.1 },
  { id: "p2_s95_c95", params: { p: 2, s: 95, c: 95 }, label: "Base rate 2%, Sens 95%, Spec 95%", complexity: 1.4 },
  { id: "p5_s90_c90", params: { p: 5, s: 90, c: 90 }, label: "Base rate 5%, Sens 90%, Spec 90%", complexity: 1.2 },
  { id: "p1_s99_c90", params: { p: 1, s: 99, c: 90 }, label: "Base rate 1%, Sens 99%, Spec 90%", complexity: 1.5 },
  { id: "p10_s80_c80", params: { p: 10, s: 80, c: 80 }, label: "Base rate 10%, Sens 80%, Spec 80%", complexity: 1.3 },
];

const verificationGrid: DomainInput[] = [];
for (const p of [1, 2, 5, 10, 20, 30, 50]) {
  for (const s of [70, 80, 90, 95, 99]) {
    for (const c of [70, 80, 90, 95]) {
      verificationGrid.push({
        id: `v_p${p}_s${s}_c${c}`,
        params: { p, s, c },
        label: `p=${p}%, s=${s}%, c=${c}%`,
        complexity: 2,
      });
    }
  }
}

export const bayesDomain: DomainDefinition = {
  id: "bayes",
  title: "Bayesian Base-Rate Reasoning",
  studentTitle: "The 90% Test Paradox",
  hookQuestion: "A 90%-accurate test comes back POSITIVE for a 1% rare condition. What's the real chance you have it?",
  iconKey: "activity",
  shortTitle: "Bayes",
  subtitle: "Why a 90%-accurate medical test can be WRONG 92% of the time on a rare condition.",
  subject: "Statistics",
  gradeBand: "Grades 10–College",
  invariantName: "Bayes' Theorem (Natural Frequencies)",
  invariantFormula: "P(D|+) = (s·p) / [s·p + (1−c)·(1−p)]",
  outputLabel: "True Chance P(D|+)",
  outputUnit: "%",
  outputDecimals: 1,
  tolerance: 0.4,
  scaleForError: 25,
  textbookTrapSummary: "Whenever base rate is 50% (balanced coin-flip classroom examples), ignoring the base rate gives the EXACT right answer — hiding a catastrophic statistical blind spot.",
  parameterDefs: [
    { key: "p", label: "Base Rate Prevalence", symbol: "p", unit: "%", min: 1, max: 50, step: 1, defaultValue: 1 },
    { key: "s", label: "Test Sensitivity", symbol: "s", unit: "%", min: 70, max: 99, step: 1, defaultValue: 90 },
    { key: "c", label: "Test Specificity", symbol: "c", unit: "%", min: 70, max: 99, step: 1, defaultValue: 90 },
  ],
  customFormulaVars: [
    { name: "p", description: "base rate prevalence in % (e.g. 1 for 1%)" },
    { name: "s", description: "sensitivity P(+|D) in % (e.g. 90)" },
    { name: "c", description: "specificity P(-|no D) in % (e.g. 90)" },
  ],
  defaultMisconceptionId: "ignore_base_rate",
  hypotheses: [
    {
      id: "ignore_base_rate",
      label: "Base-Rate Neglect (Accuracy = Posterior)",
      studentLabel: "About 90% — trust the test's accuracy",
      shortFormula: "s",
      plainEnglish: "If a test is 90% accurate and comes back positive, you have a 90% chance of having it.",
      isCanonical: false,
      misconceptionTag: "Inverse Probability / Base-Rate Fallacy",
      rootCausePrereqId: "conditional_partitioning",
      evaluate: ({ s }) => s,
      explanationOnClash:
        "You confused P(+ | Disease) with P(Disease | +). When 99% of a crowd is healthy, even a small 10% false-alarm rate floods the positive pile with ~99 healthy people against only ~9 sick people!",
      socraticHint:
        "Count the colored dots in the 1,000-person icon matrix. How many RED false positives sit next to the EMERALD true positives?",
    },
    {
      id: "simple_average",
      label: "Split-the-Difference Heuristic",
      studentLabel: "Average the base rate and test accuracy",
      shortFormula: "(p + s) / 2",
      plainEnglish: "Average the population prevalence and the test accuracy.",
      isCanonical: false,
      misconceptionTag: "Linear Blending of Probabilities",
      rootCausePrereqId: "conditional_partitioning",
      evaluate: ({ p, s }) => (p + s) / 2,
      explanationOnClash:
        "Probabilities update multiplicatively through odds, not by averaging. A 10% false-positive rate over a huge healthy group dominates the denominator.",
      socraticHint:
        "Does averaging p and s even respond if specificity drops from 99% to 70%?",
    },
    {
      id: "unnormalized_joint",
      label: "Unnormalized Joint Product",
      studentLabel: "Multiply base rate × test sensitivity",
      shortFormula: "(p · s) / 100",
      plainEnglish: "Multiply base rate by sensitivity, forgetting to divide by all positive tests.",
      isCanonical: false,
      misconceptionTag: "Missing Denominator Conditioning",
      rootCausePrereqId: "conditional_partitioning",
      evaluate: ({ p, s }) => (p * s) / 100,
      explanationOnClash:
        "p·s gives the share of the ENTIRE population who are both sick AND test positive — not the share of POSITIVE tests that are truly sick.",
      socraticHint:
        "Once the test comes back positive, we zoom ONLY into the people who tested positive, ignoring everyone who tested negative.",
    },
    {
      id: "canonical_bayes",
      label: "Bayes' Theorem (Canonical)",
      studentLabel: "Compare true positives to all positives",
      shortFormula: "s·p / [s·p + (100−c)·(100−p)]",
      plainEnglish: "Compare true positives against all positives (true + false) in natural frequencies.",
      isCanonical: true,
      evaluate: ({ p, s, c }) => bayesPercent(p, s, c),
      explanationOnClash: "",
      socraticHint: "",
    },
  ],
  candidateGrid,
  verificationGrid,
  transferChallenge: {
    id: "fraud_transfer",
    contextBadge: "AI & Fraud Detection Transfer",
    prompt:
      "Only 1% of credit-card transactions are fraudulent (p = 1%). An AI detector catches 90% of frauds (s = 90%) and clears 90% of legitimate swipes (c = 90%). When it flags a swipe as fraud, roughly what % are actually fraud?",
    params: { p: 1, s: 90, c: 90 },
    unit: "%",
    expectedValue: 8.3,
    tolerance: 0.6,
    hint: "Out of 1,000 swipes: 10 frauds → 9 flagged. 990 legit → 99 false alarms. Now compute 9 / (9 + 99).",
    explanation:
      "9 / (9 + 99) = 9 / 108 ≈ 8.3%! Over 91% of alerts are false alarms — the exact reason real banks run secondary verification steps instead of blindly banning cards.",
    options: [
      { label: "8.3%", value: 8.3, note: "9 / 108 flagged swipes (Bayes)" },
      { label: "0.9%", value: 0.9, note: "Unnormalized p·s" },
      { label: "45.5%", value: 45.5, note: "Averaged (p + s)/2" },
      { label: "90%", value: 90, note: "Base-rate neglect" },
    ],
  },
  naturalLanguagePatterns: [
    {
      hypothesisId: "ignore_base_rate",
      keywords: [["90%", "95%", "same as accuracy", "test accuracy", "sensitivity", "ignore base"]],
      samplePrompt: "If the test is 90% accurate, a positive result means 90% chance of disease.",
    },
    {
      hypothesisId: "simple_average",
      keywords: [["average", "halfway", "split", "between"]],
      samplePrompt: "Just average the base rate and the test accuracy.",
    },
    {
      hypothesisId: "unnormalized_joint",
      keywords: [["multiply", "p times s", "p*s", "without dividing"]],
      samplePrompt: "Multiply base rate by sensitivity.",
    },
    {
      hypothesisId: "canonical_bayes",
      keywords: [["bayes", "false positive", "natural frequen", "denominator", "base rate matters"]],
      samplePrompt: "Divide true positives by true positives plus false positives.",
    },
  ],
  formatOutput: (val) => (Number.isFinite(val) ? `${val.toFixed(1)}%` : "undef"),
  describeClash: (input, studentOutput, truthOutput) => {
    const gap = Math.abs(studentOutput - truthOutput).toFixed(1);
    return `For ${input.label}, your rule claims ${studentOutput.toFixed(1)}%, but natural frequencies prove it is only ${truthOutput.toFixed(1)}% (${gap} percentage-point error!).`;
  },
  getTextbookNote: (input, truthOutput) =>
    `At ${input.label} (50/50 split), base-rate neglect outputs ${truthOutput.toFixed(1)}% — EXACTLY matching Bayes' theorem and lulling learners into total overconfidence!`,
};
