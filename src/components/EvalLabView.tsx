"use client";

import React, { useState } from "react";
import { Check, Copy, Play, RefreshCw, Target, Zap } from "lucide-react";
import { runBenchmark, type BenchmarkReport } from "@/lib/eval/benchmark";

export function EvalLabView() {
  const [trials, setTrials] = useState(500);
  const [seed, setSeed] = useState(20261228);
  const [report, setReport] = useState<BenchmarkReport>(() =>
    runBenchmark({ trials: 500, seed: 20261228, maxSteps: 6 })
  );
  const [copied, setCopied] = useState(false);

  const handleRun = (nextTrials = trials, nextSeed = seed) => {
    setReport(runBenchmark({ trials: nextTrials, seed: nextSeed, maxSteps: 6 }));
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const falsify = report.strategies.find((s) => s.strategy === "falsify")!;
  const random = report.strategies.find((s) => s.strategy === "random_probe")!;
  const textbook = report.strategies.find((s) => s.strategy === "textbook_only")!;

  const barColors: Record<string, string> = {
    falsify: "#0F8A65",
    random_probe: "#D95D24",
    textbook_only: "#9CA3AF",
  };

  return (
    <div className="space-y-5">
      {/* Top control bar */}
      <div className="panel-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#E9F7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F8A65]">
              Reproducible In-Browser Benchmark
            </span>
            <span className="font-mono-num text-xs text-[#70707C]">
              15 synthetic misconception personas · DINA slip/guess noise · {report.durationMs}ms
            </span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-bold text-[#16161A]">
            Live Diagnostic Benchmarks
          </h2>
          <p className="mt-1 max-w-xl text-sm text-[#4A4A55]">
            Runs {report.totalTrials} simulated students locally to compare Falsify against random quizzes and textbook checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="eval-trials-select" className="flex items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] px-2.5 py-1.5 text-xs">
            <span className="text-[#70707C]">Trials</span>
            <select
              id="eval-trials-select"
              name="trials"
              value={trials}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTrials(v);
                handleRun(v, seed);
              }}
              className="bg-transparent font-mono-num font-semibold text-[#16161A] outline-none"
            >
              <option value={150}>150</option>
              <option value={300}>300</option>
              <option value={500}>500</option>
              <option value={1000}>1000</option>
            </select>
          </label>

          <label htmlFor="eval-seed-input" className="flex items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] px-2.5 py-1.5 text-xs">
            <span className="text-[#70707C]">Seed</span>
            <input
              id="eval-seed-input"
              name="seed"
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="w-24 bg-transparent font-mono-num font-semibold text-[#16161A] outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => handleRun(trials, seed)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16161A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2a2a32]"
          >
            <Play className="h-3.5 w-3.5" />
            Run Benchmark
          </button>

          <button
            type="button"
            onClick={() => {
              const nextSeed = Math.floor(Math.random() * 900000) + 100000;
              setSeed(nextSeed);
              handleRun(trials, nextSeed);
            }}
            className="rounded-lg border border-[#E4E0D8] bg-white p-2 text-[#4A4A55] hover:bg-[#F1EDE5]"
            title="Randomize seed"
            aria-label="Randomize seed"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-medium text-[#4A4A55] hover:bg-[#F1EDE5]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#0F8A65]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "JSON"}
          </button>
        </div>
      </div>

      {/* Headline KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel-card p-4">
          <div className="flex items-center justify-between text-xs text-[#70707C]">
            <span>Exact Bug Accuracy</span>
            <Target className="h-4 w-4 text-[#0F8A65]" />
          </div>
          <p className="mt-1 font-mono-num text-3xl font-bold text-[#0F8A65]">
            {(falsify.precision * 100).toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-[#4A4A55]">
            vs {(random.precision * 100).toFixed(1)}% random · {(textbook.precision * 100).toFixed(1)}% textbook
          </p>
        </div>

        <div className="panel-card p-4">
          <div className="flex items-center justify-between text-xs text-[#70707C]">
            <span>Diagnostic F1 Score</span>
            <Zap className="h-4 w-4 text-[#0E7490]" />
          </div>
          <p className="mt-1 font-mono-num text-3xl font-bold text-[#0E7490]">
            {falsify.f1.toFixed(3)}
          </p>
          <p className="mt-1 text-xs text-[#4A4A55]">
            vs {random.f1.toFixed(3)} random · {textbook.f1.toFixed(3)} textbook
          </p>
        </div>

        <div className="panel-card p-4">
          <div className="flex items-center justify-between text-xs text-[#70707C]">
            <span>Mean Probes to Isolate</span>
            <span className="rounded bg-[#E9F7F2] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#0F8A65]">
              {(random.meanStepsToIsolate / Math.max(falsify.meanStepsToIsolate, 0.1)).toFixed(1)}× faster
            </span>
          </div>
          <p className="mt-1 font-mono-num text-3xl font-bold text-[#16161A]">
            {falsify.meanStepsToIsolate.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#4A4A55]">
            vs {random.meanStepsToIsolate.toFixed(2)} random · {textbook.meanStepsToIsolate.toFixed(2)} textbook
          </p>
        </div>

        <div className="panel-card p-4">
          <div className="flex items-center justify-between text-xs text-[#70707C]">
            <span>False-Mastery Catch Rate</span>
            <span className="rounded bg-[#FFF2EA] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#D95D24]">
              Illusion Defense
            </span>
          </div>
          <p className="mt-1 font-mono-num text-3xl font-bold text-[#D95D24]">
            {falsify.falseMasteryCatchRate.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-[#4A4A55]">
            Textbook drills miss {(100 - textbook.falseMasteryCatchRate).toFixed(1)}% of bugs
          </p>
        </div>
      </div>

      {/* Comparative chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="panel-card p-5">
          <h3 className="font-display text-base font-bold text-[#16161A]">
            Strategy Comparison: Exact Misconception Accuracy &amp; Catch Rate
          </h3>
          <div className="mt-4 space-y-4">
            {report.strategies.map((s) => (
              <div key={s.strategy} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#16161A]">{s.label}</span>
                  <span className="font-mono-num text-[#4A4A55]">
                    {(s.precision * 100).toFixed(1)}% exact · {s.falseMasteryCatchRate.toFixed(1)}% caught
                  </span>
                </div>
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#EFEBE3]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(2, s.precision * 100)}%`,
                      backgroundColor: barColors[s.strategy],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-lg border border-[#E4E0D8] bg-[#FCFBF8] p-3 text-xs text-[#4A4A55]">
            <strong>Why the gap is so stark:</strong> Binary right/wrong probing detects <em>that</em> a student failed, but cannot distinguish competing generative rules. Observing the student&apos;s rule prediction at the maximum-disagreement input splits the hypothesis space in ~1.4 probes.
          </p>
        </div>

        <div className="panel-card p-5">
          <h3 className="font-display text-base font-bold text-[#16161A]">
            Per-Domain Surface Trap Exposure
          </h3>
          <p className="mt-0.5 text-xs text-[#70707C]">
            How often textbook-style checks catch the bug vs Falsify&apos;s exact diagnostic accuracy.
          </p>
          <div className="mt-4 space-y-3">
            {report.perDomain.map((d) => (
              <div key={d.domainId} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#16161A]">{d.title}</span>
                  <span className="font-mono-num text-[11px] text-[#4A4A55]">
                    Textbook {d.textbookCatchRate.toFixed(0)}% · Falsify {(d.falsifyF1 * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="grid h-2.5 grid-cols-1 overflow-hidden rounded-full bg-[#EFEBE3] relative">
                  <div
                    className="h-full rounded-full bg-[#0F8A65]"
                    style={{ width: `${Math.max(2, d.falsifyF1 * 100)}%` }}
                  />
                  <div
                    className="absolute left-0 top-0 h-full rounded-full bg-[#9CA3AF]/70"
                    style={{ width: `${Math.max(0, d.textbookCatchRate)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-4 text-[11px] text-[#4A4A55]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#9CA3AF]/80" /> Textbook Catch Rate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0F8A65]" /> Falsify Exact Isolation
            </span>
          </div>
        </div>
      </div>

      {/* Detailed Persona Table */}
      <div className="panel-card overflow-hidden">
        <div className="border-b border-[#E4E0D8] px-5 py-3.5">
          <h3 className="font-display text-base font-bold text-[#16161A]">
            Per-Persona Breakdown (15 Synthetic Misconceptions)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="bg-[#FCFBF8] text-[10px] font-semibold uppercase tracking-wide text-[#70707C]">
              <tr>
                <th className="px-5 py-2.5">Synthetic Learner</th>
                <th className="px-4 py-2.5">Domain</th>
                <th className="px-4 py-2.5">Faulty Mental Model</th>
                <th className="px-4 py-2.5 text-right">Falsify Acc</th>
                <th className="px-4 py-2.5 text-right">Random Acc</th>
                <th className="px-4 py-2.5 text-right">Textbook Catch</th>
                <th className="px-5 py-2.5 text-right">Falsify Steps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBE3]">
              {report.perPersona.map((row) => (
                <tr key={row.personaId} className="hover:bg-[#FCFBF8]">
                  <td className="px-5 py-2.5 font-medium text-[#16161A]">{row.personaName}</td>
                  <td className="px-4 py-2.5 capitalize text-[#4A4A55]">{row.domainId}</td>
                  <td className="px-4 py-2.5 font-mono-num text-[#D95D24]">{row.misconceptionLabel}</td>
                  <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-[#0F8A65]">
                    {row.falsifyAccuracy.toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#4A4A55]">
                    {row.randomAccuracy.toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-num text-[#70707C]">
                    {row.textbookCatchRate.toFixed(1)}%
                  </td>
                  <td className="px-5 py-2.5 text-right font-mono-num text-[#16161A]">
                    {row.falsifyMeanSteps.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
