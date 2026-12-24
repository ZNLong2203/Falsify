"use client";

import React from "react";
import { ArrowRight, BookOpen, Brain, Sparkles, X } from "lucide-react";

interface ResearchBriefModalProps {
  open: boolean;
  onClose: () => void;
  onOpenBenchmarks: () => void;
}

export function ResearchBriefModal({
  open,
  onClose,
  onOpenBenchmarks,
}: ResearchBriefModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="research-brief-title"
    >
      <div className="panel-card animate-fade-up max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2EA] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#D95D24]">
              <BookOpen className="h-3 w-3" /> ConstructEd 2026 Brief
            </span>
            <h2 id="research-brief-title" className="mt-2 font-display text-xl font-bold text-[#16161A]">
              Why &ldquo;Right Answers&rdquo; Hide Broken Understanding
            </h2>
            <p className="mt-1 text-sm text-[#4A4A55]">
              Falsify keeps the student interface calm and visual while anchoring every interaction in cognitive science and real readiness data.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#70707C] hover:bg-[#F1EDE5] hover:text-[#16161A]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Readiness stats */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-3.5">
            <p className="font-mono-num text-2xl font-bold text-[#D95D24]">20%</p>
            <p className="mt-1 text-xs font-semibold text-[#16161A]">ACT 2025 Readiness</p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#70707C]">
              Met all 4 college benchmarks even as GPAs rose to ~3.38.
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-3.5">
            <p className="font-mono-num text-2xl font-bold text-[#DC2626]">45%</p>
            <p className="mt-1 text-xs font-semibold text-[#16161A]">NAEP 12th Grade Math</p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#70707C]">
              Scored below Basic in 2024 (released 2025), worst since 2005.
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-3.5">
            <p className="font-mono-num text-2xl font-bold text-[#0E7490]">−17%</p>
            <p className="mt-1 text-xs font-semibold text-[#16161A]">AI Homework Crutch</p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#70707C]">
              Exam drop after unguarded GPT-4 practice (Wharton, <em>PNAS</em> 2025).
            </p>
          </div>
        </div>

        {/* Learning science pillars */}
        <div className="mt-5 space-y-2.5">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A4A55]">
            <Brain className="h-3.5 w-3.5 text-[#0F8A65]" />
            4 Cognitive Principles Inside Every 4-Beat Lab
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E4E0D8] bg-white p-3">
              <p className="text-xs font-bold text-[#16161A]">1. Bet → Illusion of Competence</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#4A4A55]">
                Pre-test confidence ratings (Koriat &amp; Bjork) expose overconfidence before reality is revealed.
              </p>
            </div>
            <div className="rounded-xl border border-[#E4E0D8] bg-white p-3">
              <p className="text-xs font-bold text-[#16161A]">2. Clash → Productive Failure</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#4A4A55]">
                Minimal adversarial counterexamples let learners watch their rule break before reading the fix (Sinha &amp; Kapur, 2021).
              </p>
            </div>
            <div className="rounded-xl border border-[#E4E0D8] bg-white p-3">
              <p className="text-xs font-bold text-[#16161A]">3. Fix → Buggy Rules Diagnosis</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#4A4A55]">
                Models executable faulty rules (Brown &amp; Burton), not binary right/wrong MCQs, using a safe recursive-descent parser.
              </p>
            </div>
            <div className="rounded-xl border border-[#E4E0D8] bg-white p-3">
              <p className="text-xs font-bold text-[#16161A]">4. Prove → KST &amp; Transfer</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#4A4A55]">
                Verifies mastery on real-world transfer challenges and traces prerequisites backwards on a 12-node concept map.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom benchmark highlight */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A7DEC9] bg-[#E9F7F2] px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-[#065F46]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              <strong>91.0% exact bug accuracy in 1.41 probes</strong> vs 13.8% for binary right/wrong probing (500 seeded trials).
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBenchmarks();
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0F8A65] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0c7455]"
          >
            Open Benchmarks <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
