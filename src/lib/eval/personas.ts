import type { MicroworldId } from "../engine/types";

export interface SyntheticPersona {
  id: string;
  name: string;
  domainId: MicroworldId;
  trueHypothesisId: string;
  misconceptionLabel: string;
  slipRate: number;
  initialConfidence: number; // Simulated pre-feedback JOL confidence (0-100)
  revisionProbOnConflict: number; // Probability learner updates model on a minimal counterexample
}

export const SYNTHETIC_PERSONAS: SyntheticPersona[] = [
  // Scaling
  {
    id: "p_scale_linear",
    name: "Aria (Perimeter-for-Area)",
    domainId: "scaling",
    trueHypothesisId: "linear_scaling",
    misconceptionLabel: "k · A₀",
    slipRate: 0.10,
    initialConfidence: 88,
    revisionProbOnConflict: 0.72,
  },
  {
    id: "p_scale_additive",
    name: "Devon (Additive Bump)",
    domainId: "scaling",
    trueHypothesisId: "additive_scaling",
    misconceptionLabel: "A₀ + 2(k−1)A₀",
    slipRate: 0.12,
    initialConfidence: 84,
    revisionProbOnConflict: 0.68,
  },
  {
    id: "p_scale_cubic",
    name: "Mina (Volume-for-Area)",
    domainId: "scaling",
    trueHypothesisId: "cubic_scaling",
    misconceptionLabel: "k³ · A₀",
    slipRate: 0.09,
    initialConfidence: 76,
    revisionProbOnConflict: 0.78,
  },

  // Linear
  {
    id: "p_lin_origin",
    name: "Lucas (Dropped Intercept)",
    domainId: "linear",
    trueHypothesisId: "origin_proportional",
    misconceptionLabel: "m · x",
    slipRate: 0.11,
    initialConfidence: 82,
    revisionProbOnConflict: 0.75,
  },
  {
    id: "p_lin_swap",
    name: "Priya (Swapped m & b)",
    domainId: "linear",
    trueHypothesisId: "swapped_params",
    misconceptionLabel: "b · x + m",
    slipRate: 0.10,
    initialConfidence: 80,
    revisionProbOnConflict: 0.70,
  },
  {
    id: "p_lin_sign",
    name: "Noah (Sign-Blind Slope)",
    domainId: "linear",
    trueHypothesisId: "sign_blind_slope",
    misconceptionLabel: "|m| · x + b",
    slipRate: 0.12,
    initialConfidence: 79,
    revisionProbOnConflict: 0.74,
  },

  // Kinematics
  {
    id: "p_kin_impetus",
    name: "Elena (Aristotelian Impetus)",
    domainId: "kinematics",
    trueHypothesisId: "aristotelian_impetus",
    misconceptionLabel: "(F/m) · t",
    slipRate: 0.10,
    initialConfidence: 91,
    revisionProbOnConflict: 0.66,
  },
  {
    id: "p_kin_linear",
    name: "Mateo (Missing ½t²)",
    domainId: "kinematics",
    trueHypothesisId: "linear_distance_under_force",
    misconceptionLabel: "v₀t + (F/m)t",
    slipRate: 0.12,
    initialConfidence: 85,
    revisionProbOnConflict: 0.69,
  },
  {
    id: "p_kin_heavy",
    name: "Chloe (Inverted Inertia)",
    domainId: "kinematics",
    trueHypothesisId: "heavier_moves_faster",
    misconceptionLabel: "v₀t + ½(F·m)t²",
    slipRate: 0.09,
    initialConfidence: 74,
    revisionProbOnConflict: 0.76,
  },

  // Circuits
  {
    id: "p_cir_add",
    name: "Sam (Series-for-Parallel)",
    domainId: "circuits",
    trueHypothesisId: "parallel_adds_resistance",
    misconceptionLabel: "V / (R₁ + R₂)",
    slipRate: 0.10,
    initialConfidence: 87,
    revisionProbOnConflict: 0.73,
  },
  {
    id: "p_cir_avg",
    name: "Zoe (Average Resistance)",
    domainId: "circuits",
    trueHypothesisId: "parallel_averages_resistance",
    misconceptionLabel: "V / ((R₁+R₂)/2)",
    slipRate: 0.11,
    initialConfidence: 78,
    revisionProbOnConflict: 0.71,
  },
  {
    id: "p_cir_const",
    name: "Omar (Fixed Current Source)",
    domainId: "circuits",
    trueHypothesisId: "constant_current_source",
    misconceptionLabel: "V / R₁",
    slipRate: 0.11,
    initialConfidence: 81,
    revisionProbOnConflict: 0.70,
  },

  // Bayes
  {
    id: "p_bay_neglect",
    name: "Hannah (Base-Rate Neglect)",
    domainId: "bayes",
    trueHypothesisId: "ignore_base_rate",
    misconceptionLabel: "P(D|+) = s",
    slipRate: 0.09,
    initialConfidence: 93,
    revisionProbOnConflict: 0.65,
  },
  {
    id: "p_bay_avg",
    name: "Ethan (Probability Averaging)",
    domainId: "bayes",
    trueHypothesisId: "simple_average",
    misconceptionLabel: "(p + s) / 2",
    slipRate: 0.11,
    initialConfidence: 77,
    revisionProbOnConflict: 0.72,
  },
  {
    id: "p_bay_joint",
    name: "Sofia (Unnormalized Joint)",
    domainId: "bayes",
    trueHypothesisId: "unnormalized_joint",
    misconceptionLabel: "p · s",
    slipRate: 0.10,
    initialConfidence: 75,
    revisionProbOnConflict: 0.74,
  },
];
