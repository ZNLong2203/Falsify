import { runBenchmark } from "./benchmark";

const report = runBenchmark({ trials: 500, seed: 20261228, maxSteps: 6 });

console.log("================================================================");
console.log("FALSIFY — Deterministic Synthetic Learner Benchmark (CLI)");
console.log(`Seed: ${report.seed} | Trials: ${report.totalTrials} | Personas: ${report.personaCount} | Max Steps: ${report.maxSteps} | ${report.durationMs}ms`);
console.log("================================================================\n");

console.table(
  report.strategies.map((s) => ({
    Strategy: s.label,
    "Exact Acc": `${(s.precision * 100).toFixed(1)}%`,
    "Bug Recall": `${(s.recall * 100).toFixed(1)}%`,
    F1: s.f1.toFixed(3),
    "Catch Rate": `${s.falseMasteryCatchRate.toFixed(1)}%`,
    "Mean Steps": s.meanStepsToIsolate.toFixed(2),
    "Gap Drop": `${s.calibrationGapReduction.toFixed(1)} pts`,
  }))
);

console.log("\nPer-Domain Breakdown:");
console.table(
  report.perDomain.map((d) => ({
    Domain: d.title,
    "Falsify Exact": `${(d.falsifyF1 * 100).toFixed(1)}%`,
    "Random Exact": `${(d.randomF1 * 100).toFixed(1)}%`,
    "Textbook Catch": `${d.textbookCatchRate.toFixed(1)}%`,
    "Falsify Steps": d.falsifyMeanSteps.toFixed(2),
    "Random Steps": d.randomMeanSteps.toFixed(2),
  }))
);

if (process.argv.includes("--json")) {
  console.log("\nJSON_REPORT_START");
  console.log(JSON.stringify(report, null, 2));
  console.log("JSON_REPORT_END");
}
