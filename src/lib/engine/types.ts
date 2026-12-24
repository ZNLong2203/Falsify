export type MicroworldId = "scaling" | "linear" | "kinematics" | "circuits" | "bayes";

export interface ParameterDef {
  key: string;
  label: string;
  symbol: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface DomainInput {
  id: string;
  params: Record<string, number>;
  label: string;
  complexity: number;
  isTextbookStyle?: boolean;
}

export type DomainIconKey = "activity" | "scaling" | "gauge" | "zap" | "trending";

export interface Hypothesis {
  id: string;
  label: string;
  studentLabel: string;
  shortFormula: string;
  plainEnglish: string;
  isCanonical: boolean;
  misconceptionTag?: string;
  rootCausePrereqId?: string;
  evaluate: (params: Record<string, number>) => number;
  explanationOnClash: string;
  socraticHint: string;
}

export interface CounterexampleWitness {
  input: DomainInput;
  studentOutput: number;
  truthOutput: number;
  absError: number;
  relErrorPercent: number;
  isDirectionalReversal: boolean;
  clashSummary: string;
}

export interface CounterexampleResult {
  domainId: MicroworldId;
  ruleLabel: string;
  ruleFormula: string;
  isUnfalsified: boolean;
  testedCount: number;
  failedCount: number;
  passRate: number;
  structuralSurvivalScore: number;
  textbookPassCase?: {
    input: DomainInput;
    studentOutput: number;
    truthOutput: number;
    note: string;
  };
  counterexample?: CounterexampleWitness;
  matchedHypothesisId: string | null;
  diagnosis: string;
  socraticPrompt: string;
  confidence?: number;
  confidenceGap?: number;
  illusionOfCompetence: boolean;
}

export interface TransferChallenge {
  id: string;
  contextBadge: string;
  prompt: string;
  params: Record<string, number>;
  unit: string;
  expectedValue: number;
  tolerance: number;
  hint: string;
  explanation: string;
  options?: Array<{ label: string; value: number; note: string }>;
}

export interface NaturalLanguagePattern {
  hypothesisId: string;
  keywords: string[][];
  samplePrompt: string;
}

export interface DomainDefinition {
  id: MicroworldId;
  title: string;
  studentTitle: string;
  hookQuestion: string;
  iconKey: DomainIconKey;
  shortTitle: string;
  subtitle: string;
  subject: string;
  gradeBand: string;
  invariantName: string;
  invariantFormula: string;
  outputLabel: string;
  outputUnit: string;
  outputDecimals: number;
  tolerance: number;
  scaleForError: number;
  textbookTrapSummary: string;
  parameterDefs: ParameterDef[];
  customFormulaVars: Array<{ name: string; description: string }>;
  defaultMisconceptionId: string;
  hypotheses: Hypothesis[];
  candidateGrid: DomainInput[];
  verificationGrid: DomainInput[];
  transferChallenge: TransferChallenge;
  naturalLanguagePatterns: NaturalLanguagePattern[];
  formatOutput: (value: number) => string;
  describeClash: (
    input: DomainInput,
    studentOutput: number,
    truthOutput: number,
    hypothesis: Hypothesis | null
  ) => string;
  getTextbookNote: (input: DomainInput, truthOutput: number) => string;
}

export interface MatchedRule {
  source: "hypothesis_select" | "formula" | "keyword_match" | "ai" | "fallback";
  hypothesisId: string | null;
  label: string;
  formula: string;
  expression?: string;
  confidenceNote: string;
  evaluate: (params: Record<string, number>) => number;
}
