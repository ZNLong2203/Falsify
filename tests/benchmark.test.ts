import { describe, expect, it } from "vitest";
import { runBenchmark } from "../src/lib/eval/benchmark";

describe("synthetic learner benchmark", () => {
  it("is 100% reproducible given the same seed", () => {
    const a = runBenchmark({ trials: 150, seed: 42 });
    const b = runBenchmark({ trials: 150, seed: 42 });
    expect(a.strategies).toEqual(b.strategies);
    expect(a.perDomain).toEqual(b.perDomain);
  });

  it("demonstrates Falsify outperforms random and textbook-only baselines", () => {
    const report = runBenchmark({ trials: 300, seed: 20261228 });
    const falsify = report.strategies.find((s) => s.strategy === "falsify")!;
    const random = report.strategies.find((s) => s.strategy === "random_probe")!;
    const textbook = report.strategies.find((s) => s.strategy === "textbook_only")!;

    expect(falsify.precision).toBeGreaterThan(random.precision);
    expect(falsify.f1).toBeGreaterThan(random.f1);
    expect(falsify.falseMasteryCatchRate).toBeGreaterThan(textbook.falseMasteryCatchRate);
    expect(falsify.meanStepsToIsolate).toBeLessThan(random.meanStepsToIsolate);
    expect(falsify.calibrationGapReduction).toBeGreaterThan(textbook.calibrationGapReduction);
  });
});
