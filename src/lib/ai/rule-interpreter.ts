import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { z } from "zod";
import { compileSafeExpr } from "../engine/safe-expr";
import {
  identifyClosestHypothesis,
  matchNaturalLanguageRule,
  synthesizeCounterexample,
} from "../engine/synthesizer";
import type { CounterexampleResult, DomainDefinition } from "../engine/types";

export const AiConfigSchema = z.object({
  provider: z.enum(["gateway", "openai", "google"]).optional(),
  apiKey: z.string().trim().min(8).max(256).optional(),
  model: z.string().trim().min(2).max(120).optional(),
});

export type AiConfig = z.infer<typeof AiConfigSchema>;

const RuleExtractionSchema = z.object({
  matchedHypothesisId: z
    .string()
    .nullable()
    .describe("ID of the closest domain hypothesis, or null if a novel formula is needed"),
  formula: z
    .string()
    .nullable()
    .describe("Safe arithmetic expression using only the allowed domain variables, or null"),
  ruleLabel: z.string().min(2).max(80),
  socraticFollowUp: z
    .string()
    .min(10)
    .max(320)
    .describe("Two concise Productive-Failure sentences prompting the learner to notice the clash without giving away the answer."),
});

export interface AnalyzeRuleResponse {
  mode: "ai" | "deterministic";
  providerUsed: string;
  matchedHypothesisId: string | null;
  ruleLabel: string;
  ruleFormula: string;
  compiledExpression?: string;
  confidenceNote: string;
  result: CounterexampleResult;
  socraticFollowUp?: string;
  fallbackReason?: string;
}

function resolveModel(config?: AiConfig): { model: Parameters<typeof generateText>[0]["model"]; label: string } | null {
  const provider = config?.provider;
  const userKey = config?.apiKey;

  if (provider === "openai" && userKey) {
    const client = createOpenAI({ apiKey: userKey });
    const modelId = config?.model || "gpt-4.1-mini";
    return { model: client(modelId), label: `openai/${modelId}` };
  }

  if (provider === "google" && userKey) {
    const client = createGoogleGenerativeAI({ apiKey: userKey });
    const modelId = config?.model || "gemini-2.5-flash";
    return { model: client(modelId), label: `google/${modelId}` };
  }

  if (process.env.AI_GATEWAY_API_KEY) {
    const modelId = config?.model || "openai/gpt-4.1-mini";
    return { model: modelId, label: `gateway/${modelId}` };
  }

  return null;
}

/**
 * Neuro-symbolic rule interpretation pipeline:
 * 1. Deterministic symbolic parser always runs first as a safe zero-latency baseline.
 * 2. When AI Gateway or BYOK credentials are provided, AI SDK v6 maps free-form prose
 *    into the formal hypothesis space or a safe arithmetic formula verified by compileSafeExpr().
 * 3. Formal counterexample synthesis ALWAYS runs deterministically in code (never hallucinated).
 */
export async function analyzeRuleWithOptionalAI(params: {
  domain: DomainDefinition;
  text: string;
  confidence?: number;
  aiConfig?: AiConfig;
}): Promise<AnalyzeRuleResponse> {
  const { domain, text, confidence, aiConfig } = params;
  const allowedVars = domain.customFormulaVars.map((v) => v.name);

  // Step 1: Deterministic baseline
  const det = matchNaturalLanguageRule(domain, text);
  const resolved = resolveModel(aiConfig);

  if (!resolved) {
    if (!det.rule) {
      throw new Error(det.error || "Could not interpret rule deterministically.");
    }
    const result = synthesizeCounterexample(domain, det.rule.evaluate, {
      ruleLabel: det.rule.label,
      ruleFormula: det.rule.formula,
      matchedHypothesisId: det.rule.hypothesisId,
      confidence,
    });
    return {
      mode: "deterministic",
      providerUsed: "symbolic-parser",
      matchedHypothesisId: det.rule.hypothesisId,
      ruleLabel: det.rule.label,
      ruleFormula: det.rule.formula,
      compiledExpression: det.rule.expression,
      confidenceNote: det.rule.confidenceNote,
      result,
    };
  }

  // Step 2: Optional AI SDK v6 semantic mapping (key never logged or stored)
  try {
    const hypothesisCatalog = domain.hypotheses
      .map((h) => `- ${h.id}: "${h.label}" (${h.shortFormula}) — ${h.plainEnglish}`)
      .join("\n");

    const { output } = await generateText({
      model: resolved.model,
      output: Output.object({ schema: RuleExtractionSchema }),
      system: [
        "You are a neuro-symbolic rule extractor for an interactive learning diagnostic.",
        `Domain: ${domain.title} (${domain.subject}).`,
        `Canonical invariant: ${domain.invariantFormula}.`,
        `Allowed variables for safe formula output: ${domain.customFormulaVars.map((v) => `${v.name} (${v.description})`).join(", ")}.`,
        "Only use +, -, *, /, ^, parentheses, numeric literals, abs(), sqrt(), min(), max(). Never output variable names outside the allowed list.",
        "Catalog of known hypotheses:",
        hypothesisCatalog,
        "Your socraticFollowUp must ask the learner to reflect without revealing the canonical formula directly.",
      ].join("\n"),
      prompt: `Student mental model:\n"""${text.slice(0, 500)}"""\nMap this to the closest hypothesisId or a safe formula using only allowed variables.`,
    });

    let evalFn: ((p: Record<string, number>) => number) | null = null;
    let compiledExpression: string | undefined;
    let matchedHypothesisId: string | null = output.matchedHypothesisId;
    let ruleFormula = output.ruleLabel;

    if (output.formula) {
      try {
        const compiled = compileSafeExpr(output.formula, allowedVars);
        evalFn = compiled.evaluate;
        compiledExpression = compiled.normalized;
        ruleFormula = compiled.normalized;
        const closest = identifyClosestHypothesis(domain, compiled.evaluate);
        if (closest) matchedHypothesisId = closest.id;
      } catch {
        // Ignore invalid AI formula and fall back to hypothesis ID below
      }
    }

    if (!evalFn && matchedHypothesisId) {
      const hyp = domain.hypotheses.find((h) => h.id === matchedHypothesisId);
      if (hyp) {
        evalFn = hyp.evaluate;
        ruleFormula = hyp.shortFormula;
      }
    }

    if (!evalFn) {
      if (!det.rule) {
        throw new Error("AI could not compile a valid rule for this domain.");
      }
      evalFn = det.rule.evaluate;
      matchedHypothesisId = det.rule.hypothesisId;
      ruleFormula = det.rule.formula;
    }

    // Step 3: ALWAYS run deterministic formal counterexample synthesis
    const result = synthesizeCounterexample(domain, evalFn, {
      ruleLabel: output.ruleLabel,
      ruleFormula,
      matchedHypothesisId,
      confidence,
    });

    return {
      mode: "ai",
      providerUsed: resolved.label,
      matchedHypothesisId,
      ruleLabel: output.ruleLabel,
      ruleFormula,
      compiledExpression,
      confidenceNote: `Semantic parse via ${resolved.label}; counterexample formally synthesized in code.`,
      result,
      socraticFollowUp: output.socraticFollowUp,
    };
  } catch (err) {
    if (!det.rule) {
      throw new Error(
        det.error || (err instanceof Error ? err.message : "Failed to analyze rule.")
      );
    }
    const result = synthesizeCounterexample(domain, det.rule.evaluate, {
      ruleLabel: det.rule.label,
      ruleFormula: det.rule.formula,
      matchedHypothesisId: det.rule.hypothesisId,
      confidence,
    });
    return {
      mode: "deterministic",
      providerUsed: "symbolic-parser",
      matchedHypothesisId: det.rule.hypothesisId,
      ruleLabel: det.rule.label,
      ruleFormula: det.rule.formula,
      compiledExpression: det.rule.expression,
      confidenceNote: "Live AI unavailable — fell back seamlessly to deterministic symbolic parser.",
      result,
      fallbackReason: "upstream_ai_unavailable",
    };
  }
}
