import type { MicroworldId } from "./types";

export type NodeTier = "foundation" | "microworld" | "capstone";

export interface KnowledgeNodeDef {
  id: string;
  title: string;
  shortTitle: string;
  tier: NodeTier;
  subject: string;
  invariant: string;
  description: string;
  prerequisites: string[];
  microworldId?: MicroworldId;
  x: number;
  y: number;
}

export interface NodeProgressState {
  surfacePass: boolean;
  structuralMastery: number; // 0..100
  transferPassed: boolean;
  confidence: number | null;
  illusionCaught: boolean;
  diagnosedMisconceptions: string[];
  attempts: number;
  verified: boolean;
}

export type KnowledgeGraphState = Record<string, NodeProgressState>;

export const KNOWLEDGE_NODES: KnowledgeNodeDef[] = [
  // Foundation tier (left)
  {
    id: "multiplicative_invariance",
    title: "Multiplicative Invariance",
    shortTitle: "Multiplicative Scaling",
    tier: "foundation",
    subject: "Arithmetic",
    invariant: "f(kx) = k^d f(x)",
    description: "Distinguishing additive increments from multiplicative factors across dimensions.",
    prerequisites: [],
    x: 110,
    y: 95,
  },
  {
    id: "signed_quantities",
    title: "Signed Quantities & Intercepts",
    shortTitle: "Signed Values",
    tier: "foundation",
    subject: "Pre-Algebra",
    invariant: "a + (-b) = a - b",
    description: "Preserving direction and offset when inputs cross zero or change sign.",
    prerequisites: [],
    x: 110,
    y: 235,
  },
  {
    id: "proportional_reasoning",
    title: "Proportional & Reciprocal Ratios",
    shortTitle: "Reciprocal Ratios",
    tier: "foundation",
    subject: "Algebra",
    invariant: "1/R_eq = Σ 1/R_i",
    description: "Understanding how parallel pathways combine rates/conductances rather than raw resistances.",
    prerequisites: [],
    x: 110,
    y: 375,
  },
  {
    id: "conditional_partitioning",
    title: "Sample-Space Partitioning",
    shortTitle: "Base-Rate Partitions",
    tier: "foundation",
    subject: "Probability",
    invariant: "P(A∩B) = P(A)·P(B|A)",
    description: "Decomposing a population into natural-frequency cells before taking conditional ratios.",
    prerequisites: [],
    x: 110,
    y: 515,
  },

  // Microworld tier (center)
  {
    id: "scaling",
    title: "Area & Dimensional Scaling",
    shortTitle: "Dimensional Scaling",
    tier: "microworld",
    subject: "Geometry",
    invariant: "A = k² · A₀",
    description: "Both width and height scale by k, causing area to grow quadratically instead of linearly.",
    prerequisites: ["multiplicative_invariance"],
    microworldId: "scaling",
    x: 420,
    y: 80,
  },
  {
    id: "linear",
    title: "Slope-Intercept Invariance",
    shortTitle: "Linear Functions",
    tier: "microworld",
    subject: "Algebra I",
    invariant: "y = m·x + b",
    description: "Slope determines rate of change, not absolute height—intercept and sign dominate at low or negative x.",
    prerequisites: ["signed_quantities", "multiplicative_invariance"],
    microworldId: "linear",
    x: 420,
    y: 195,
  },
  {
    id: "kinematics",
    title: "Newtonian Force & Motion",
    shortTitle: "Force & Motion",
    tier: "microworld",
    subject: "Physics",
    invariant: "x = v₀t + ½(F/m)t²",
    description: "Net force causes acceleration, not velocity; objects coast at constant speed when F = 0.",
    prerequisites: ["signed_quantities", "multiplicative_invariance"],
    microworldId: "kinematics",
    x: 420,
    y: 310,
  },
  {
    id: "circuits",
    title: "Parallel DC Circuits",
    shortTitle: "Parallel Circuits",
    tier: "microworld",
    subject: "Physics",
    invariant: "I = V · (1/R₁ + 1/R₂)",
    description: "Adding a parallel resistor opens another path for current, reducing equivalent resistance.",
    prerequisites: ["proportional_reasoning"],
    microworldId: "circuits",
    x: 420,
    y: 425,
  },
  {
    id: "bayes",
    title: "Bayesian Base-Rate Reasoning",
    shortTitle: "Bayes & Base Rates",
    tier: "microworld",
    subject: "Statistics",
    invariant: "P(D|+) = sp / [sp + (1-c)(1-p)]",
    description: "Even highly accurate tests produce mostly false positives when the underlying base rate is rare.",
    prerequisites: ["conditional_partitioning", "proportional_reasoning"],
    microworldId: "bayes",
    x: 420,
    y: 540,
  },

  // Capstone college-readiness tier (right)
  {
    id: "calculus_derivatives",
    title: "Local Linearity & Calculus",
    shortTitle: "Derivatives & Calculus",
    tier: "capstone",
    subject: "AP Calculus",
    invariant: "Δf ≈ f′(x)Δx",
    description: "Readiness for rates of change, optimization, and multivariable scaling arguments.",
    prerequisites: ["scaling", "linear", "kinematics"],
    x: 730,
    y: 195,
  },
  {
    id: "systems_modeling",
    title: "Conservation & Network Modeling",
    shortTitle: "Systems Modeling",
    tier: "capstone",
    subject: "Engineering",
    invariant: "Σ I_in = Σ I_out",
    description: "Reasoning about coupled feedback systems across mechanics and electrical networks.",
    prerequisites: ["kinematics", "circuits"],
    x: 730,
    y: 360,
  },
  {
    id: "bayesian_decision_making",
    title: "Evidence-Based Inference",
    shortTitle: "Statistical Inference",
    tier: "capstone",
    subject: "Data Science",
    invariant: "Posterior ∝ Likelihood × Prior",
    description: "Evaluating medical tests, scientific evidence, and AI confidence claims without base-rate neglect.",
    prerequisites: ["bayes", "linear"],
    x: 730,
    y: 515,
  },
];

export const KNOWLEDGE_NODE_MAP = new Map(KNOWLEDGE_NODES.map((n) => [n.id, n]));

export function createInitialGraphState(): KnowledgeGraphState {
  const state: KnowledgeGraphState = {};
  for (const node of KNOWLEDGE_NODES) {
    state[node.id] = {
      surfacePass: false,
      structuralMastery: 0,
      transferPassed: false,
      confidence: null,
      illusionCaught: false,
      diagnosedMisconceptions: [],
      attempts: 0,
      verified: false,
    };
  }
  return state;
}

/**
 * Propagates mastery updates from a microworld session to its prerequisite foundations
 * and capstone readiness nodes.
 */
export function applyMicroworldUpdate(
  prev: KnowledgeGraphState,
  microworldId: MicroworldId,
  update: {
    surfacePass?: boolean;
    structuralMastery: number;
    transferPassed?: boolean;
    confidence?: number;
    illusionCaught?: boolean;
    misconceptionTag?: string;
    verified: boolean;
  }
): KnowledgeGraphState {
  const next: KnowledgeGraphState = { ...prev };
  const current = prev[microworldId] ?? {
    surfacePass: false,
    structuralMastery: 0,
    transferPassed: false,
    confidence: null,
    illusionCaught: false,
    diagnosedMisconceptions: [],
    attempts: 0,
    verified: false,
  };

  const misconceptions = new Set(current.diagnosedMisconceptions);
  if (update.misconceptionTag) misconceptions.add(update.misconceptionTag);

  next[microworldId] = {
    surfacePass: current.surfacePass || Boolean(update.surfacePass),
    structuralMastery: Math.max(current.structuralMastery, Math.round(update.structuralMastery)),
    transferPassed: current.transferPassed || Boolean(update.transferPassed),
    confidence: update.confidence ?? current.confidence,
    illusionCaught: current.illusionCaught || Boolean(update.illusionCaught),
    diagnosedMisconceptions: Array.from(misconceptions),
    attempts: current.attempts + 1,
    verified: current.verified || update.verified,
  };

  // Propagate partial evidence upstream to foundations
  const node = KNOWLEDGE_NODE_MAP.get(microworldId);
  if (node) {
    for (const prereqId of node.prerequisites) {
      const pNode = KNOWLEDGE_NODES.find((n) => n.id === prereqId);
      if (!pNode || pNode.tier !== "foundation") continue;
      const children = KNOWLEDGE_NODES.filter((n) => n.prerequisites.includes(prereqId) && n.tier === "microworld");
      if (children.length === 0) continue;
      const avg =
        children.reduce((sum, child) => sum + (next[child.id]?.structuralMastery ?? 0), 0) / children.length;
      const anyIllusion = children.some((child) => next[child.id]?.illusionCaught && !next[child.id]?.verified);
      next[prereqId] = {
        ...next[prereqId],
        structuralMastery: Math.round(avg),
        verified: avg >= 90,
        illusionCaught: anyIllusion,
      };
    }
  }

  // Recompute capstone readiness nodes from incoming microworlds
  for (const capstone of KNOWLEDGE_NODES.filter((n) => n.tier === "capstone")) {
    const prereqs = capstone.prerequisites;
    const avg =
      prereqs.reduce((sum, pid) => sum + (next[pid]?.structuralMastery ?? 0), 0) / Math.max(prereqs.length, 1);
    const allVerified = prereqs.every((pid) => next[pid]?.verified);
    const anyTransfer = prereqs.some((pid) => next[pid]?.transferPassed);
    next[capstone.id] = {
      ...next[capstone.id],
      structuralMastery: Math.round(avg),
      verified: allVerified,
      transferPassed: anyTransfer && allVerified,
    };
  }

  return next;
}

/**
 * Traverses prerequisite edges backwards to highlight the earliest unverified root-cause invariant.
 */
export function findRootCausePath(
  startNodeId: string,
  state: KnowledgeGraphState
): { pathIds: string[]; rootCauseId: string } {
  const visited = new Set<string>();
  const pathIds: string[] = [];

  function dfs(nodeId: string): string | null {
    if (visited.has(nodeId)) return null;
    visited.add(nodeId);
    pathIds.push(nodeId);

    const node = KNOWLEDGE_NODE_MAP.get(nodeId);
    if (!node) return nodeId;

    const unverifiedPrereqs = node.prerequisites
      .filter((pid) => !(state[pid]?.verified))
      .sort((a, b) => (state[a]?.structuralMastery ?? 0) - (state[b]?.structuralMastery ?? 0));

    if (unverifiedPrereqs.length === 0) {
      return nodeId;
    }
    return dfs(unverifiedPrereqs[0]) ?? nodeId;
  }

  const rootCauseId = dfs(startNodeId) ?? startNodeId;
  return { pathIds, rootCauseId };
}
