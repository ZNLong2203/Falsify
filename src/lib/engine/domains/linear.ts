import type { DomainDefinition, DomainInput } from "../types";

const candidateGrid: DomainInput[] = [
  { id: "x1_m2_b0", params: { m: 2, x: 1, b: 0 }, label: "m = 2, b = 0, x = 1", complexity: 1, isTextbookStyle: true },
  { id: "x0_m2_b6", params: { m: 2, x: 0, b: 6 }, label: "m = 2, b = 6, x = 0", complexity: 1.1 },
  { id: "xm2_m3_b4", params: { m: 3, x: -2, b: 4 }, label: "m = 3, b = 4, x = −2", complexity: 1.4 },
  { id: "x0_m1_b8", params: { m: 1, x: 0, b: 8 }, label: "m = 1, b = 8, x = 0", complexity: 1.2 },
  { id: "xm3_m2_b5", params: { m: 2, x: -3, b: 5 }, label: "m = 2, b = 5, x = −3", complexity: 1.6 },
  { id: "x2_m_neg2_b6", params: { m: -2, x: 2, b: 6 }, label: "m = −2, b = 6, x = 2", complexity: 1.5 },
  { id: "x3_m_neg1_b2", params: { m: -1, x: 3, b: 2 }, label: "m = −1, b = 2, x = 3", complexity: 1.6 },
  { id: "x1_m3_b5", params: { m: 3, x: 1, b: 5 }, label: "m = 3, b = 5, x = 1", complexity: 1.3 },
];

const verificationGrid: DomainInput[] = [];
for (const m of [-3, -2, -1, 0, 1, 2, 3]) {
  for (const b of [-4, 0, 2, 5, 8]) {
    for (const x of [-3, -1, 0, 1, 3]) {
      verificationGrid.push({
        id: `v_m${m}_b${b}_x${x}`,
        params: { m, b, x },
        label: `m = ${m}, b = ${b}, x = ${x}`,
        complexity: 2,
      });
    }
  }
}

export const linearDomain: DomainDefinition = {
  id: "linear",
  title: "Slope-Intercept Invariance",
  studentTitle: "The Crossing Lines Trap",
  hookQuestion: "If a line has a slope m and starting height b, how do m, x, and b combine to give its height y?",
  iconKey: "trending",
  shortTitle: "Linear",
  subtitle: "Why a steeper line is NOT always higher — and why proportional shortcuts collapse off-origin.",
  subject: "Algebra I",
  gradeBand: "Grades 8–11",
  invariantName: "Affine Linear Combination",
  invariantFormula: "y = m·x + b",
  outputLabel: "Line Value y",
  outputUnit: "",
  outputDecimals: 1,
  tolerance: 0.01,
  scaleForError: 5,
  textbookTrapSummary: "When problems pass through the origin (b = 0) or stay at x = 1, missing intercepts and swapped coefficients stay invisible.",
  parameterDefs: [
    { key: "m", label: "Slope", symbol: "m", unit: "", min: -3, max: 3, step: 0.5, defaultValue: -2 },
    { key: "b", label: "Y-Intercept", symbol: "b", unit: "", min: -4, max: 8, step: 1, defaultValue: 6 },
    { key: "x", label: "Input Position", symbol: "x", unit: "", min: -4, max: 4, step: 1, defaultValue: 2 },
  ],
  customFormulaVars: [
    { name: "m", description: "slope (rate of change)" },
    { name: "x", description: "horizontal coordinate" },
    { name: "b", description: "y-intercept (starting value at x = 0)" },
  ],
  defaultMisconceptionId: "origin_proportional",
  hypotheses: [
    {
      id: "origin_proportional",
      label: "Origin-Only Proportionality (Ignores b)",
      studentLabel: "Just multiply slope by x (ignore b)",
      shortFormula: "m · x",
      plainEnglish: "Output is just slope times x; the starting offset doesn't shift the value.",
      isCanonical: false,
      misconceptionTag: "Dropped Y-Intercept",
      rootCausePrereqId: "signed_quantities",
      evaluate: ({ m, x }) => m * x,
      explanationOnClash:
        "You treated an affine function as purely proportional (y/x = m). As soon as b ≠ 0, the entire line lifts vertically by b — especially obvious right at x = 0!",
      socraticHint:
        "Set x = 0 on the coordinate plane. Where must any line with y-intercept b cross the vertical axis?",
    },
    {
      id: "swapped_params",
      label: "Swapped Slope & Intercept",
      studentLabel: "Multiply start height b by x, add m",
      shortFormula: "b · x + m",
      plainEnglish: "Multiply the constant b by x and add m at the end.",
      isCanonical: false,
      misconceptionTag: "Swapped m and b Coefficients",
      rootCausePrereqId: "multiplicative_invariance",
      evaluate: ({ m, x, b }) => b * x + m,
      explanationOnClash:
        "Classic symbolic slip: you attached x to the intercept instead of the rate of change. Notice how at x = 1 BOTH formulas give m + b — hiding the bug on easy checks!",
      socraticHint:
        "When x increases from 0 to 1, how much should y change: by m (the slope) or by b (the starting height)?",
    },
    {
      id: "sign_blind_slope",
      label: "Sign-Blind Slope (Always Rising)",
      studentLabel: "Steepness always pulls the line upward",
      shortFormula: "|m| · x + b",
      plainEnglish: "Slope measures steepness magnitude, so positive x always raises y.",
      isCanonical: false,
      misconceptionTag: "Dropped Negative Slope Sign",
      rootCausePrereqId: "signed_quantities",
      evaluate: ({ m, x, b }) => Math.abs(m) * x + b,
      explanationOnClash:
        "Steepness is |m|, but slope carries direction! A negative slope pulls y downward as x moves right, causing a directional reversal from reality.",
      socraticHint:
        "Compare the amber line and emerald line when m = −2. Which direction does the value head as x grows?",
    },
    {
      id: "flat_intercept",
      label: "Additive Only (Ignores Slope Scaling)",
      studentLabel: "Just add slope, x, and b together",
      shortFormula: "m + x + b",
      plainEnglish: "Just add slope, x, and intercept together.",
      isCanonical: false,
      misconceptionTag: "Additive Rate Combination",
      rootCausePrereqId: "multiplicative_invariance",
      evaluate: ({ m, x, b }) => m + x + b,
      explanationOnClash:
        "Slope is a per-unit multiplier, not an additive shift. Adding m instead of multiplying m·x ignores compounding across each step in x.",
      socraticHint:
        "If a car burns 2 liters per km, after 3 km do you lose 2 + 3 liters or 2 × 3 liters?",
    },
    {
      id: "canonical_linear",
      label: "Affine Linear Law (Canonical)",
      studentLabel: "Start at b, step by m for each unit x",
      shortFormula: "m · x + b",
      plainEnglish: "Start at intercept b, then add m for every unit step in x.",
      isCanonical: true,
      evaluate: ({ m, x, b }) => m * x + b,
      explanationOnClash: "",
      socraticHint: "",
    },
  ],
  candidateGrid,
  verificationGrid,
  transferChallenge: {
    id: "phone_plan_transfer",
    contextBadge: "Real-World Transfer",
    prompt:
      "A battery starts at 80% charge (b = 80) and drains at 15% per hour (m = −15). Another older battery starts at 50% (b = 50) and drains faster at 20% per hour. After x = 2 hours, what is the first battery's charge?",
    params: { m: -15, b: 80, x: 2 },
    unit: "%",
    expectedValue: 50,
    tolerance: 0.5,
    hint: "Plug the signed slope m = −15 into y = m·x + b with b = 80 and x = 2.",
    explanation:
      "y = (−15)(2) + 80 = −30 + 80 = 50%. Steepness alone doesn't determine which value is larger at a point — both sign and starting intercept matter.",
    options: [
      { label: "50%", value: 50, note: "−15(2) + 80 (canonical)" },
      { label: "−30%", value: -30, note: "Dropped intercept b" },
      { label: "110%", value: 110, note: "Sign-blind |−15|(2) + 80" },
      { label: "145%", value: 145, note: "Swapped m and b" },
    ],
  },
  naturalLanguagePatterns: [
    {
      hypothesisId: "origin_proportional",
      keywords: [
        ["ignore b", "without intercept", "proportional", "m*x", "slope times x", "just slope"],
      ],
      samplePrompt: "The output is just slope times x without the intercept.",
    },
    {
      hypothesisId: "swapped_params",
      keywords: [["swap", "switch", "b*x", "b times x", "intercept times x"]],
      samplePrompt: "Multiply the y-intercept by x and then add the slope.",
    },
    {
      hypothesisId: "sign_blind_slope",
      keywords: [["absolute", "always positive", "always rising", "steepness", "ignore negative", "sign"]],
      samplePrompt: "Slope is always positive steepness so bigger x always increases y.",
    },
    {
      hypothesisId: "canonical_linear",
      keywords: [["m*x+b", "slope times x plus b", "start at b", "y = mx + b"]],
      samplePrompt: "Start at intercept b and change by slope m for every step in x.",
    },
  ],
  formatOutput: (val) => (Number.isFinite(val) ? val.toFixed(val % 1 === 0 ? 0 : 1) : "undef"),
  describeClash: (input, studentOutput, truthOutput) => {
    const gap = Math.abs(studentOutput - truthOutput).toFixed(1);
    return `At ${input.label}, your line hits y = ${studentOutput.toFixed(1)} while reality sits at y = ${truthOutput.toFixed(1)} (vertical clash Δ = ${gap}).`;
  },
  getTextbookNote: (input, truthOutput) =>
    `At ${input.label}, both lines intersect at y = ${truthOutput.toFixed(1)}! Easy origin or x = 1 checks hide the structural flaw completely.`,
};
