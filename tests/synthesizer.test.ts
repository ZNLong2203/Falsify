import { describe, expect, it } from "vitest";
import { DOMAIN_LIST, DOMAINS } from "../src/lib/engine/domains";
import {
  getCanonicalHypothesis,
  matchNaturalLanguageRule,
  synthesizeCounterexample,
} from "../src/lib/engine/synthesizer";

describe("neuro-symbolic counterexample synthesizer", () => {
  it("passes every canonical invariant with zero counterexamples", () => {
    for (const domain of DOMAIN_LIST) {
      const canonical = getCanonicalHypothesis(domain);
      const res = synthesizeCounterexample(domain, canonical.evaluate, {
        matchedHypothesisId: canonical.id,
        confidence: 90,
      });
      expect(res.isUnfalsified, `${domain.id} canonical should be unfalsified`).toBe(true);
      expect(res.failedCount).toBe(0);
      expect(res.passRate).toBe(1);
      expect(res.counterexample).toBeUndefined();
      expect(res.illusionOfCompetence).toBe(false);
    }
  });

  it("falsifies every misconception across all 5 domains with a valid witness", () => {
    for (const domain of DOMAIN_LIST) {
      const canonical = getCanonicalHypothesis(domain);
      for (const hyp of domain.hypotheses.filter((h) => !h.isCanonical)) {
        const res = synthesizeCounterexample(domain, hyp.evaluate, {
          matchedHypothesisId: hyp.id,
          confidence: 85,
        });
        expect(res.isUnfalsified, `${domain.id}/${hyp.id} must be falsified`).toBe(false);
        expect(res.failedCount).toBeGreaterThan(0);
        expect(res.counterexample).toBeDefined();
        if (res.counterexample) {
          const truth = canonical.evaluate(res.counterexample.input.params);
          expect(Math.abs(res.counterexample.studentOutput - truth)).toBeGreaterThan(domain.tolerance);
        }
      }
    }
  });

  it("catches classic textbook right-answer traps for illusion of competence", () => {
    const scalingLinear = DOMAINS.scaling.hypotheses.find((h) => h.id === "linear_scaling")!;
    const sRes = synthesizeCounterexample(DOMAINS.scaling, scalingLinear.evaluate, {
      matchedHypothesisId: scalingLinear.id,
      confidence: 85,
    });
    expect(sRes.textbookPassCase).toBeDefined();
    expect(sRes.illusionOfCompetence).toBe(true);

    const bayesNeglect = DOMAINS.bayes.hypotheses.find((h) => h.id === "ignore_base_rate")!;
    const bRes = synthesizeCounterexample(DOMAINS.bayes, bayesNeglect.evaluate, {
      matchedHypothesisId: bayesNeglect.id,
      confidence: 90,
    });
    expect(bRes.textbookPassCase).toBeDefined();
    expect(bRes.counterexample?.truthOutput).toBeLessThan(15);
    expect(bRes.counterexample?.studentOutput).toBeGreaterThanOrEqual(85);
  });

  it("parses both formulas and plain-English mental models deterministically", () => {
    const formulaMatch = matchNaturalLanguageRule(DOMAINS.scaling, "k * A0");
    expect(formulaMatch.rule?.hypothesisId).toBe("linear_scaling");

    const nlMatch = matchNaturalLanguageRule(
      DOMAINS.bayes,
      "If the test is 90% accurate then a positive means 90% chance"
    );
    expect(nlMatch.rule?.hypothesisId).toBe("ignore_base_rate");

    const customMatch = matchNaturalLanguageRule(DOMAINS.circuits, "V / (R1 + 2*R2)");
    expect(customMatch.rule?.source).toBe("formula");
    expect(customMatch.rule?.hypothesisId).toBeNull();
  });
});
