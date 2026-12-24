import type { DomainDefinition, DomainInput } from "../types";

// Canonical target output: displacement x(t) = v0*t + 0.5*(F/m)*t^2
const candidateGrid: DomainInput[] = [
  { id: "rest_f0", params: { v0: 0, F: 0, m: 2, t: 2 }, label: "v₀ = 0, F = 0 N, m = 2 kg, t = 2 s", complexity: 1, isTextbookStyle: true },
  { id: "coast_f0", params: { v0: 4, F: 0, m: 2, t: 3 }, label: "v₀ = 4 m/s, F = 0 N, m = 2 kg, t = 3 s", complexity: 1.1 },
  { id: "push_t2", params: { v0: 0, F: 4, m: 2, t: 2 }, label: "v₀ = 0, F = 4 N, m = 2 kg, t = 2 s", complexity: 1.2 },
  { id: "push_t4", params: { v0: 0, F: 4, m: 2, t: 4 }, label: "v₀ = 0, F = 4 N, m = 2 kg, t = 4 s", complexity: 1.5 },
  { id: "heavy_m4", params: { v0: 0, F: 8, m: 4, t: 3 }, label: "v₀ = 0, F = 8 N, m = 4 kg, t = 3 s", complexity: 1.7 },
  { id: "brake_fneg", params: { v0: 6, F: -4, m: 2, t: 2 }, label: "v₀ = 6 m/s, F = −4 N, m = 2 kg, t = 2 s", complexity: 1.8 },
  { id: "push_t3_v2", params: { v0: 2, F: 4, m: 2, t: 3 }, label: "v₀ = 2 m/s, F = 4 N, m = 2 kg, t = 3 s", complexity: 1.6 },
];

const verificationGrid: DomainInput[] = [];
for (const v0 of [0, 2, 4, 6]) {
  for (const F of [-4, 0, 4, 8]) {
    for (const m of [1, 2, 4]) {
      for (const t of [1, 2, 3, 4]) {
        verificationGrid.push({
          id: `v_v${v0}_F${F}_m${m}_t${t}`,
          params: { v0, F, m, t },
          label: `v₀ = ${v0}, F = ${F}, m = ${m}, t = ${t}`,
          complexity: 2,
        });
      }
    }
  }
}

export const kinematicsDomain: DomainDefinition = {
  id: "kinematics",
  title: "Newtonian Force & Motion",
  studentTitle: "Frictionless Ice Puck",
  hookQuestion: "A hockey puck slides on frictionless ice at 4 m/s, then you stop pushing (F = 0). What happens next?",
  iconKey: "gauge",
  shortTitle: "Kinematics",
  subtitle: "Inspired by the Force Concept Inventory: what happens to a sliding puck when the push stops?",
  subject: "Physics",
  gradeBand: "Grades 9–12",
  invariantName: "Newton's Second Law & Kinematics",
  invariantFormula: "x(t) = v₀·t + ½·(F/m)·t²",
  outputLabel: "Position x(t)",
  outputUnit: "m",
  outputDecimals: 1,
  tolerance: 0.05,
  scaleForError: 6,
  textbookTrapSummary: "Students who believe 'motion needs force' still ace static rest problems (v₀ = 0, F = 0) and t = 2s single-step drills.",
  parameterDefs: [
    { key: "v0", label: "Initial Velocity", symbol: "v₀", unit: "m/s", min: 0, max: 8, step: 1, defaultValue: 4 },
    { key: "F", label: "Net Force", symbol: "F", unit: "N", min: -8, max: 8, step: 2, defaultValue: 0 },
    { key: "m", label: "Mass", symbol: "m", unit: "kg", min: 1, max: 5, step: 1, defaultValue: 2 },
    { key: "t", label: "Elapsed Time", symbol: "t", unit: "s", min: 0.5, max: 4, step: 0.5, defaultValue: 3 },
  ],
  customFormulaVars: [
    { name: "v0", description: "initial velocity (m/s)" },
    { name: "F", description: "constant net force (N)" },
    { name: "m", description: "object mass (kg)" },
    { name: "t", description: "elapsed time (s)" },
  ],
  defaultMisconceptionId: "aristotelian_impetus",
  hypotheses: [
    {
      id: "aristotelian_impetus",
      label: "Aristotelian Impetus (No Force = Stop)",
      studentLabel: "No push? It stops immediately",
      shortFormula: "(F / m) · t",
      plainEnglish: "Motion requires a continuous force; if F = 0, the object stays put.",
      isCanonical: false,
      misconceptionTag: "Force-Proportional-to-Velocity (FCI)",
      rootCausePrereqId: "signed_quantities",
      evaluate: ({ F, m, t }) => (F / m) * t,
      explanationOnClash:
        "This is the #1 misconception in introductory physics (Force Concept Inventory). Net force creates ACCELERATION (change in velocity), not velocity itself. On ice with F = 0, a moving puck keeps coasting!",
      socraticHint:
        "Watch the emerald puck when F = 0 N and v₀ = 4 m/s. Does it need a pushing hand to keep moving in a frictionless world?",
    },
    {
      id: "linear_distance_under_force",
      label: "Linear Speed Assumption (Misses ½t²)",
      studentLabel: "Steady push adds steady fixed speed",
      shortFormula: "v₀·t + (F / m)·t",
      plainEnglish: "A constant force adds a steady constant velocity, so distance grows linearly with t.",
      isCanonical: false,
      misconceptionTag: "Missing Quadratic Acceleration Term",
      rootCausePrereqId: "multiplicative_invariance",
      evaluate: ({ v0, F, m, t }) => v0 * t + (F / m) * t,
      explanationOnClash:
        "Notice a sneaky textbook trap: at t = 2 s, ½t² equals t (= 2), so your formula matches reality! By t = 4 s, continuous acceleration compounds velocity every second, doubling the real distance.",
      socraticHint:
        "If speed grows from 0 → 2 → 4 → 6 m/s each second, is the average speed equal to the final speed or half of it?",
    },
    {
      id: "heavier_moves_faster",
      label: "Heavy Moves Faster (Multiplies by m)",
      studentLabel: "Heavier pucks speed up faster",
      shortFormula: "v₀·t + ½·(F·m)·t²",
      plainEnglish: "More mass adds more momentum push, making the object accelerate faster.",
      isCanonical: false,
      misconceptionTag: "Inverted Inertia (F·m instead of F/m)",
      rootCausePrereqId: "proportional_reasoning",
      evaluate: ({ v0, F, m, t }) => v0 * t + 0.5 * (F * m) * t * t,
      explanationOnClash:
        "Mass measures inertia — resistance to acceleration. For the same net force F, doubling the mass cuts acceleration in half (a = F/m).",
      socraticHint:
        "Push an empty shopping cart and a full one with the same shove. Which one accelerates faster?",
    },
    {
      id: "canonical_newton",
      label: "Newtonian Kinematics (Canonical)",
      studentLabel: "It keeps coasting; force accelerates it",
      shortFormula: "v₀·t + ½·(F/m)·t²",
      plainEnglish: "Velocity persists without force; net force accelerates at a = F/m, curving position quadratically.",
      isCanonical: true,
      evaluate: ({ v0, F, m, t }) => v0 * t + 0.5 * (F / m) * t * t,
      explanationOnClash: "",
      socraticHint: "",
    },
  ],
  candidateGrid,
  verificationGrid,
  transferChallenge: {
    id: "voyager_transfer",
    contextBadge: "Space Physics Transfer",
    prompt:
      "A probe in deep space (zero friction, zero gravity) coasts at v₀ = 5 m/s after its engines shut off (F = 0 N). How far does it travel during the next t = 4 seconds?",
    params: { v0: 5, F: 0, m: 100, t: 4 },
    unit: "m",
    expectedValue: 20,
    tolerance: 0.2,
    hint: "With F = 0 N, acceleration a = F/m = 0, so v stays at 5 m/s.",
    explanation:
      "With zero net force, inertia keeps the probe moving at a constant 5 m/s: x = 5 × 4 = 20 m. Thrusters are only needed to speed up, slow down, or turn.",
    options: [
      { label: "0 m", value: 0, note: "Stops when engine cuts (impetus trap)" },
      { label: "5 m", value: 5, note: "Velocity confused with distance" },
      { label: "20 m", value: 20, note: "Coasts at constant 5 m/s (Newton's 1st Law)" },
      { label: "40 m", value: 40, note: "Assumes phantom acceleration" },
    ],
  },
  naturalLanguagePatterns: [
    {
      hypothesisId: "aristotelian_impetus",
      keywords: [
        ["stops", "no force", "zero force", "needs force", "force equals velocity", "without force"],
      ],
      samplePrompt: "When there is no force pushing the puck, it immediately stops.",
    },
    {
      hypothesisId: "heavier_moves_faster",
      keywords: [["heavier", "more mass", "faster", "bigger mass"]],
      samplePrompt: "Heavier objects accelerate faster under the same force.",
    },
    {
      hypothesisId: "linear_distance_under_force",
      keywords: [["linear", "no square", "no half", "constant speed under force"]],
      samplePrompt: "Under constant force distance grows linearly as (F/m)*t.",
    },
    {
      hypothesisId: "canonical_newton",
      keywords: [["inertia", "keeps moving", "coasts", "1/2", "0.5", "f/m", "acceler"]],
      samplePrompt: "Without force it coasts at v0, and force creates acceleration F/m.",
    },
  ],
  formatOutput: (val) => (Number.isFinite(val) ? `${val.toFixed(1)} m` : "undef"),
  describeClash: (input, studentOutput, truthOutput) => {
    return `At ${input.label}, your ghost puck lands at ${studentOutput.toFixed(1)} m while the Newtonian puck reaches ${truthOutput.toFixed(1)} m.`;
  },
  getTextbookNote: (input, truthOutput) =>
    `At ${input.label}, both pucks stop at ${truthOutput.toFixed(1)} m — static/coincidence cases mask the core misunderstanding.`,
};
