import type { DomainDefinition, DomainInput } from "../types";

// Canonical target output: total current I = V * (1/R1 + 1/R2) drawn from battery
const candidateGrid: DomainInput[] = [
  { id: "v12_r6_r6", params: { V: 12, R1: 6, R2: 6 }, label: "V = 12 V, R₁ = 6 Ω, R₂ = 6 Ω", complexity: 1.0 },
  { id: "v12_r4_r4", params: { V: 12, R1: 4, R2: 4 }, label: "V = 12 V, R₁ = 4 Ω, R₂ = 4 Ω", complexity: 1.1 },
  { id: "v12_r12_r4", params: { V: 12, R1: 12, R2: 4 }, label: "V = 12 V, R₁ = 12 Ω, R₂ = 4 Ω", complexity: 1.5 },
  { id: "v12_r6_r3", params: { V: 12, R1: 6, R2: 3 }, label: "V = 12 V, R₁ = 6 Ω, R₂ = 3 Ω", complexity: 1.4 },
  { id: "v6_r6_r6", params: { V: 6, R1: 6, R2: 6 }, label: "V = 6 V, R₁ = 6 Ω, R₂ = 6 Ω", complexity: 1.2 },
  { id: "v12_r12_r12", params: { V: 12, R1: 12, R2: 12 }, label: "V = 12 V, R₁ = 12 Ω, R₂ = 12 Ω", complexity: 1.2 },
  { id: "v12_r2_r2", params: { V: 12, R1: 2, R2: 2 }, label: "V = 12 V, R₁ = 2 Ω, R₂ = 2 Ω", complexity: 1.3 },
];

const verificationGrid: DomainInput[] = [];
for (const V of [6, 9, 12, 18, 24]) {
  for (const R1 of [2, 3, 4, 6, 8, 12]) {
    for (const R2 of [2, 3, 4, 6, 8, 12]) {
      verificationGrid.push({
        id: `v_V${V}_R1_${R1}_R2_${R2}`,
        params: { V, R1, R2 },
        label: `V = ${V} V, R₁ = ${R1} Ω, R₂ = ${R2} Ω`,
        complexity: 2,
      });
    }
  }
}

export const circuitsDomain: DomainDefinition = {
  id: "circuits",
  title: "Parallel DC Circuits",
  studentTitle: "The Extra-Bulb Paradox",
  hookQuestion: "You wire a second bulb in parallel to the same 12 V battery. Does total current drop, stay the same, or jump?",
  iconKey: "zap",
  shortTitle: "Circuits",
  subtitle: "Why adding a second parallel bulb makes the battery push MORE current, not less.",
  subject: "Physics / EE",
  gradeBand: "Grades 9–12",
  invariantName: "Conductance Addition (Parallel)",
  invariantFormula: "I = V · (1/R₁ + 1/R₂)",
  outputLabel: "Total Current I",
  outputUnit: "A",
  outputDecimals: 2,
  tolerance: 0.05,
  scaleForError: 2.5,
  textbookTrapSummary: "Because series resistors DO add (R₁ + R₂), learners blindly carry that rule into parallel branches and fail to check conductance paths.",
  parameterDefs: [
    { key: "V", label: "Battery Voltage", symbol: "V", unit: "V", min: 6, max: 24, step: 3, defaultValue: 12 },
    { key: "R1", label: "Branch 1 Resistor", symbol: "R₁", unit: "Ω", min: 2, max: 12, step: 1, defaultValue: 6 },
    { key: "R2", label: "Branch 2 Resistor", symbol: "R₂", unit: "Ω", min: 2, max: 12, step: 1, defaultValue: 6 },
  ],
  customFormulaVars: [
    { name: "V", description: "battery voltage (V)" },
    { name: "R1", description: "branch 1 resistance (Ω)" },
    { name: "R2", description: "branch 2 resistance (Ω)" },
  ],
  defaultMisconceptionId: "parallel_adds_resistance",
  hypotheses: [
    {
      id: "parallel_adds_resistance",
      label: "Series Rule Applied to Parallel (R₁ + R₂)",
      studentLabel: "Drops — extra bulb adds resistance",
      shortFormula: "V / (R₁ + R₂)",
      plainEnglish: "Adding another resistor in parallel adds more resistance, cutting total current.",
      isCanonical: false,
      misconceptionTag: "Series-for-Parallel Addition",
      rootCausePrereqId: "proportional_reasoning",
      evaluate: ({ V, R1, R2 }) => V / (R1 + R2),
      explanationOnClash:
        "A second parallel branch is like opening a SECOND checkout lane at a grocery store: it relieves the bottleneck and lets MORE total current flow, cutting equivalent resistance in half for two equal bulbs!",
      socraticHint:
        "Both bulbs feel the full battery voltage V across their ends. How much current flows through Branch 1 alone, and how much through Branch 2?",
    },
    {
      id: "parallel_averages_resistance",
      label: "Average Resistance Shortcut",
      studentLabel: "Acts like the average of both bulbs",
      shortFormula: "V / ((R₁ + R₂) / 2)",
      plainEnglish: "Two parallel resistors behave like the average of their resistances.",
      isCanonical: false,
      misconceptionTag: "Averaged Equivalent Resistance",
      rootCausePrereqId: "proportional_reasoning",
      evaluate: ({ V, R1, R2 }) => V / ((R1 + R2) / 2),
      explanationOnClash:
        "Even with identical 6 Ω branches, two lanes together offer HALF the resistance (3 Ω), not the average (6 Ω). Averaging forgets there are TWO simultaneous pathways.",
      socraticHint:
        "If one 6 Ω lane carries 2 A at 12 V, how many amps leave the battery when you add a second identical 6 Ω lane next to it?",
    },
    {
      id: "constant_current_source",
      label: "Fixed Battery Current (Splits Only)",
      studentLabel: "Stays the same — battery splits current",
      shortFormula: "V / R₁",
      plainEnglish: "A battery always supplies one fixed current (set by R₁), ignoring the new branch.",
      isCanonical: false,
      misconceptionTag: "Constant-Current Battery Mental Model",
      rootCausePrereqId: "proportional_reasoning",
      evaluate: ({ V, R1 }) => V / R1,
      explanationOnClash:
        "Standard batteries are constant-VOLTAGE sources, not constant-current sources. Plugging more appliances into a home power strip draws more total current until the breaker trips!",
      socraticHint:
        "When you turn on a toaster in addition to a microwave on the same wall outlet, does the microwave dim or does total current rise?",
    },
    {
      id: "canonical_parallel",
      label: "Parallel Conductance Law (Canonical)",
      studentLabel: "Jumps — each branch pulls full current",
      shortFormula: "V · (1/R₁ + 1/R₂)",
      plainEnglish: "Each branch independently draws I_k = V / R_k, so total battery current adds up.",
      isCanonical: true,
      evaluate: ({ V, R1, R2 }) => V * (1 / R1 + 1 / R2),
      explanationOnClash: "",
      socraticHint: "",
    },
  ],
  candidateGrid,
  verificationGrid,
  transferChallenge: {
    id: "breaker_transfer",
    contextBadge: "Home Safety Transfer",
    prompt:
      "A 120 V kitchen circuit already runs a toaster (R₁ = 12 Ω). You plug in an identical coffee maker (R₂ = 12 Ω) in parallel into the same wall strip. What total current now flows from the breaker?",
    params: { V: 120, R1: 12, R2: 12 },
    unit: "A",
    expectedValue: 20,
    tolerance: 0.5,
    hint: "Each parallel outlet receives the full 120 V independently: I_total = I₁ + I₂.",
    explanation:
      "Each appliance draws 120 V / 12 Ω = 10 A, so total current DOUBLES to 20 A — which is exactly why overloading a power strip trips a 15 A circuit breaker!",
    options: [
      { label: "5 A", value: 5, note: "Added R₁ + R₂ = 24 Ω (series trap)" },
      { label: "10 A", value: 10, note: "Assumed fixed current / averaged R" },
      { label: "20 A", value: 20, note: "10 A + 10 A parallel addition (trips 15 A breaker!)" },
      { label: "30 A", value: 30, note: "Triple-counted voltage" },
    ],
  },
  naturalLanguagePatterns: [
    {
      hypothesisId: "parallel_adds_resistance",
      keywords: [["add", "sum", "r1+r2", "r1 + r2", "more resistance", "less current", "slower"]],
      samplePrompt: "Adding a resistor in parallel adds resistance (R1 + R2) and lowers current.",
    },
    {
      hypothesisId: "parallel_averages_resistance",
      keywords: [["average", "mean", "middle", "(r1+r2)/2"]],
      samplePrompt: "Two parallel resistors act like their average resistance.",
    },
    {
      hypothesisId: "constant_current_source",
      keywords: [["same current", "constant current", "splits", "fixed current", "v/r1"]],
      samplePrompt: "The battery supplies a fixed current that just splits between branches.",
    },
    {
      hypothesisId: "canonical_parallel",
      keywords: [["1/r", "reciprocal", "conductance", "more current", "half", "lane", "each branch"]],
      samplePrompt: "Each branch draws V/R independently so total current adds up.",
    },
  ],
  formatOutput: (val) => (Number.isFinite(val) ? `${val.toFixed(2)} A` : "undef"),
  describeClash: (input, studentOutput, truthOutput) => {
    const ratio = (truthOutput / Math.max(studentOutput, 0.01)).toFixed(1);
    return `With ${input.label}, your model predicts ${studentOutput.toFixed(2)} A drawn from the battery, while reality pushes ${truthOutput.toFixed(2)} A (${ratio}× more flow!).`;
  },
  getTextbookNote: (input, truthOutput) =>
    `At ${input.label} (real current ${truthOutput.toFixed(2)} A), series intuition fails completely — compare directly to your household outlet.`,
};
