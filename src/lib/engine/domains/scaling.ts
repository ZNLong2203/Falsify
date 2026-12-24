import type { DomainDefinition, DomainInput } from "../types";

const candidateGrid: DomainInput[] = [
  { id: "k1_a1", params: { k: 1, A0: 4 }, label: "k = 1, A₀ = 4 m²", complexity: 1, isTextbookStyle: true },
  { id: "k1_a9", params: { k: 1, A0: 9 }, label: "k = 1, A₀ = 9 m²", complexity: 1, isTextbookStyle: true },
  { id: "k2_a1", params: { k: 2, A0: 1 }, label: "k = 2, A₀ = 1 m²", complexity: 1.1 },
  { id: "k2_a4", params: { k: 2, A0: 4 }, label: "k = 2, A₀ = 4 m²", complexity: 1.4 },
  { id: "k3_a1", params: { k: 3, A0: 1 }, label: "k = 3, A₀ = 1 m²", complexity: 1.4 },
  { id: "k3_a4", params: { k: 3, A0: 4 }, label: "k = 3, A₀ = 4 m²", complexity: 1.7 },
  { id: "k4_a2", params: { k: 4, A0: 2 }, label: "k = 4, A₀ = 2 m²", complexity: 2.0 },
  { id: "k05_a8", params: { k: 0.5, A0: 8 }, label: "k = 0.5, A₀ = 8 m²", complexity: 2.2 },
  { id: "k15_a4", params: { k: 1.5, A0: 4 }, label: "k = 1.5, A₀ = 4 m²", complexity: 2.1 },
];

const verificationGrid: DomainInput[] = [];
for (const k of [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4]) {
  for (const A0 of [1, 2, 3, 4, 5, 6, 8, 9, 10, 12]) {
    verificationGrid.push({
      id: `v_k${k}_a${A0}`,
      params: { k, A0 },
      label: `k = ${k}, A₀ = ${A0}`,
      complexity: 2,
    });
  }
}

export const scalingDomain: DomainDefinition = {
  id: "scaling",
  title: "Area & Dimensional Scaling",
  studentTitle: "Double-Size Pizza Paradox",
  hookQuestion: "You double every side of a blueprint (or a pizza's width). How much more area do you actually get?",
  iconKey: "scaling",
  shortTitle: "Scaling",
  subtitle: "Why doubling a blueprint's side length does not double the paint you need.",
  subject: "Geometry",
  gradeBand: "Grades 7–12",
  invariantName: "Quadratic Area Scaling",
  invariantFormula: "A = k² · A₀",
  outputLabel: "Scaled Area",
  outputUnit: "m²",
  outputDecimals: 1,
  tolerance: 0.01,
  scaleForError: 4,
  textbookTrapSummary: "When students only check unit scale (k = 1) or perimeter, linear rules look completely correct.",
  parameterDefs: [
    { key: "k", label: "Scale Factor", symbol: "k", unit: "×", min: 0.5, max: 4, step: 0.5, defaultValue: 2 },
    { key: "A0", label: "Base Area", symbol: "A₀", unit: "m²", min: 1, max: 12, step: 1, defaultValue: 1 },
  ],
  customFormulaVars: [
    { name: "k", description: "linear scale factor (width & height multiplier)" },
    { name: "A0", description: "original base area (m²)" },
  ],
  defaultMisconceptionId: "linear_scaling",
  hypotheses: [
    {
      id: "linear_scaling",
      label: "Linear Scaling (Perimeter Confusion)",
      studentLabel: "2× the width → 2× the area",
      shortFormula: "k · A₀",
      plainEnglish: "Doubling the side length doubles the area (area scales by k).",
      isCanonical: false,
      misconceptionTag: "Linear-for-Quadratic Scaling",
      rootCausePrereqId: "multiplicative_invariance",
      evaluate: ({ k, A0 }) => k * A0,
      explanationOnClash:
        "You scaled only ONE dimension (like perimeter). Because a flat surface has BOTH width and height, multiplying both edges by k multiplies the tile count by k × k.",
      socraticHint:
        "Look at the emerald grid: count how many original unit tiles fit along the bottom edge AND up the side edge when k doubles.",
    },
    {
      id: "additive_scaling",
      label: "Additive Bump",
      studentLabel: "Each +1× scale adds a fixed slice",
      shortFormula: "A₀ + 2·(k − 1)·A₀",
      plainEnglish: "Each +1 increase in scale factor adds a fixed slice of area.",
      isCanonical: false,
      misconceptionTag: "Additive-for-Multiplicative Scaling",
      rootCausePrereqId: "multiplicative_invariance",
      evaluate: ({ k, A0 }) => A0 + 2 * (k - 1) * A0,
      explanationOnClash:
        "Your rule agrees with reality at k = 1 and k = 2 — a brutal textbook coincidence! By k = 3, growth explodes faster than constant steps because new rows overlap new columns.",
      socraticHint:
        "Check k = 3 vs k = 2. Why did the area jump by 5 tiles instead of 3?",
    },
    {
      id: "cubic_scaling",
      label: "Cubic Over-Scaling (Volume Confusion)",
      studentLabel: "Area jumps by the cube (2× → 8×)",
      shortFormula: "k³ · A₀",
      plainEnglish: "Scaling a shape multiplies its area by k³.",
      isCanonical: false,
      misconceptionTag: "Volume-for-Area Exponent",
      rootCausePrereqId: "multiplicative_invariance",
      evaluate: ({ k, A0 }) => k * k * k * A0,
      explanationOnClash:
        "k³ applies to 3D volume (length × width × height). A flat surface only expands along 2 independent axes.",
      socraticHint:
        "How many independent directions exist on a flat blueprint sheet: 1, 2, or 3?",
    },
    {
      id: "constant_area",
      label: "Fixed Area (Shape Conservation)",
      studentLabel: "Area stays the same when you scale",
      shortFormula: "A₀",
      plainEnglish: "Stretching proportionally preserves the original area.",
      isCanonical: false,
      misconceptionTag: "Over-generalized Conservation",
      rootCausePrereqId: "multiplicative_invariance",
      evaluate: ({ A0 }) => A0,
      explanationOnClash:
        "Conservation applies when reshaping without stretching (like cutting and rearranging), not when scaling every edge by k > 1.",
      socraticHint:
        "If k = 2, can you fit the original 1×1 square inside the new 2×2 square with room left over?",
    },
    {
      id: "canonical_quadratic",
      label: "Quadratic Area Law (Canonical)",
      studentLabel: "2× the width → 4× the area (k²)",
      shortFormula: "k² · A₀",
      plainEnglish: "Scaling all linear dimensions by k multiplies area by k².",
      isCanonical: true,
      evaluate: ({ k, A0 }) => k * k * A0,
      explanationOnClash: "",
      socraticHint: "",
    },
  ],
  candidateGrid,
  verificationGrid,
  transferChallenge: {
    id: "pizza_transfer",
    contextBadge: "Real-World Transfer",
    prompt:
      "A bakery sells an 8-inch circular pizza for $8 and a 16-inch pizza for $24 (same crust thickness). Assuming fair pricing per square inch of pizza, what should the 16-inch pizza cost?",
    params: { k: 2, A0: 8 },
    unit: "$",
    expectedValue: 32,
    tolerance: 0.5,
    hint: "Diameter doubled (k = 2). Area scales by k², not k.",
    explanation:
      "Doubling the diameter quadruples the area (2² = 4), so the 16-inch pizza contains 4× as much pizza as the 8-inch ($8 × 4 = $32). That is why large pizzas are almost always a dramatically better deal!",
    options: [
      { label: "$16", value: 16, note: "2× price (linear trap)" },
      { label: "$24", value: 24, note: "3× price (additive guess)" },
      { label: "$32", value: 32, note: "4× price (k² scaling)" },
      { label: "$64", value: 64, note: "8× price (cubic k³ trap)" },
    ],
  },
  naturalLanguagePatterns: [
    {
      hypothesisId: "canonical_quadratic",
      keywords: [
        ["square", "squared", "k^2", "k²", "quadrat", "four times", "4x"],
        ["area", "scale", "double", "side", "radius", "dimension"],
      ],
      samplePrompt: "Doubling the side length quadruples the area (k squared).",
    },
    {
      hypothesisId: "linear_scaling",
      keywords: [
        ["double", "twice", "same factor", "linear", "proportional", "times k", "2x"],
        ["area", "side", "radius", "diameter", "scale"],
      ],
      samplePrompt: "Doubling the side length doubles the area.",
    },
    {
      hypothesisId: "cubic_scaling",
      keywords: [["cube", "cubed", "k^3", "k³", "eight times", "8x", "volume"]],
      samplePrompt: "Scaling a shape multiplies its area by k cubed.",
    },
    {
      hypothesisId: "additive_scaling",
      keywords: [["add", "plus", "fixed", "bump", "slice"]],
      samplePrompt: "Each extra scale unit adds 2 times the base area.",
    },
  ],
  formatOutput: (val) => (Number.isFinite(val) ? `${val.toFixed(val % 1 === 0 ? 0 : 1)} m²` : "undef"),
  describeClash: (input, studentOutput, truthOutput) => {
    const ratio = truthOutput > 0 ? (truthOutput / Math.max(studentOutput, 0.001)).toFixed(1) : "∞";
    return `At ${input.label}, your rule predicts ${studentOutput.toFixed(1)} m², but the real grid holds ${truthOutput.toFixed(1)} m² — a ${ratio}× area gap.`;
  },
  getTextbookNote: (input, truthOutput) =>
    `At ${input.label}, your rule outputs ${truthOutput.toFixed(1)} m² and matches reality—so a worksheet stuck on unit scaling hands out a passing checkmark.`,
};
