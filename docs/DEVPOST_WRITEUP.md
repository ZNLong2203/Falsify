# Falsify — Devpost Submission Write-Up (ConstructEd 2026)

**Tagline:** *Break your mental model before the exam does.*

**Suggested Tracks:** App/Software Development · Machine Learning / AI Workflow  
**Thematic Alignment:** Understand and Diagnose + Explain and Explore + Support and Empower

---

## Inspiration — The Problem (30%)

Every student has experienced getting an A on homework and then freezing on the exam. Nationally, that gap is becoming a crisis:
- In **ACT 2025**, only **20%** of students met all four college-readiness benchmarks (43–45% met none), even as average high-school GPAs climbed from **3.17 (2010)** to **~3.38** in recent cohorts.
- In **NAEP 2024** (released 2025), **45%** of U.S. 12th graders scored *below Basic* in math — the lowest average since 2005.
- A **Wharton/UPenn field study (*PNAS*, 2025)** showed that unguarded GPT-4 homework help boosted practice scores by **+48%** — then caused students to score **17% worse** on independent exams when AI was removed.

We asked: **Why do current diagnostic quizzes and AI tutors miss this?**
1. **The Right-Answer Trap:** Easy textbook checks hide broken mental models (e.g., ignoring base rates still gets the *exact* right answer when base rate is 50%; missing `½t²` still passes at `t = 2s`).
2. **Recognition ≠ Understanding:** Static multiple-choice misconception quizzes force students into pre-written distractors instead of testing the *actual causal rule* inside their head.
3. **Passive Explanations Don't Break Illusions:** Telling a student "actually it's `k²`" right after a wrong answer doesn't confront the cognitive conflict needed for lasting conceptual change.

---

## What It Does — The Solution (25% Originality + 25% Execution)

**Falsify** flips traditional tutoring on its head with a calm, Brilliant.org-inspired **4-Beat Interactive Lab (`1 Bet → 2 Clash → 3 Fix → 4 Prove`)** across **5 paradoxes** (*The 90% Test Paradox*, *Double-Size Pizza Paradox*, *Frictionless Ice Puck*, *The Extra-Bulb Paradox*, *The Crossing Lines Trap*):

1. **1 · Bet (No Spoilers):** Students answer a plain-English hook question (formulas hidden unless toggled on, plus a collapsible custom rule box with **1-click sample formula chips**) and set their **confidence slider (10–100%)**. A **`Reality Locked`** mystery curtain veils ground truth until they commit.
2. **2 · Clash (Watch It Break):** Falsify checks the rule against **100–192 verification cases**, flags any **Illusion of Competence** where confidence vastly outpaces survival rate, and computes the **simplest, highest-contrast counterexample** visually (Amber prediction vs Emerald reality). One click toggles **`See Why Homework Missed This ✓`** to reveal the textbook coincidence trap.
3. **3 · Fix (Repair & Stress-Test):** Previously broken beliefs are visibly crossed out as **`Busted ✗`**. Learners revise their rule (or enter a custom formula) and click **`Test My Fix`** until **0 counterexamples** remain.
4. **4 · Prove (Real-World Transfer):** Unlocks a novel-context **Transfer Challenge** (pizza pricing, deep-space coasting, home circuit breaker overload, AI fraud false-alarm rates). Passing marks **`Paradox Mastered ✓`** and advances cleanly to the next paradox.
5. **Concept Map & Exportable Diagnostic Report:** A **12-node prerequisite ontology** (`Foundations → Interactive Labs → College Readiness Capstones`) highlights backwards root-cause paths and lets students/teachers click **`Copy Summary`** or **`Export Report`** for a zero-PII Markdown diagnostic summary.
6. **Live Benchmarks (`Eval`):** Runs a reproducible, seeded 500-trial synthetic learner benchmark right inside the browser (or via `npm run eval`). Judges can also click **`Why?`** for the concise research brief or **`30s Demo`** to jump directly into the Bayes clash.

---

## How We Built It (Technical Architecture)

- **Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Zod, Vitest, Vercel AI SDK v6.
- **Zero-API-Key Deterministic Core:** Runs 100% instantaneously when judges open the app. A custom recursive-descent expression parser (`safe-expr.ts`) compiles learner formulas with **zero `eval()` / `Function()`**.
- **Optional Hybrid AI Layer (`/api/analyze-rule`):** Supports Vercel AI Gateway or in-memory BYOK (OpenAI / Google Gemini) using AI SDK v6 `generateText` + `Output.object()` to translate arbitrary English rules into structured formulas — **always validated by `compileSafeExpr` and verified deterministically in code**.
- **Custom Interactive SVG Canvases:** Zero heavy charting/physics bundle bloat; `52.3 kB` route bundle (`155 kB` First Load JS), smooth animated transitions, crisp vector rendering on desktop and mobile (`390×844`).

---

## Depth of Evaluation & Planning (20%)

We built a reproducible synthetic evaluation harness (`src/lib/eval/benchmark.ts`, `seed = 20261228`, 500 trials) simulating **15 named misconception personas** with realistic DINA-like slip noise (9–12%) and lucky-guess noise (8%):

| Strategy | Exact Bug Accuracy | F1 Score | False-Mastery Catch Rate | Mean Probes | Calibration Gap Drop |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Falsify (Adversarial Counterexample)** | **91.0%** | **0.952** | **99.8%** | **1.41** | **50.7 pts** |
| Random Probe (Binary Right/Wrong) | 13.8% | 0.242 | 99.0% | 3.12 | 27.0 pts |
| Textbook-Only Drills (Surface Check) | 6.0% | 0.104 | 39.6% | 6.00 | 6.0 pts |

- **6.6× higher exact misconception accuracy** than binary right/wrong probing.
- **2.2× faster isolation** (1.41 vs. 3.12 probes).
- Exposes **100%** of scaling and kinematics bugs that slip past textbook unit-scale/static-rest checks.
- **Next Steps:** Author a teacher-facing JSON paradox pack builder (so educators can add custom subjects like chemistry equilibrium or macroeconomics in <15 minutes), run a 3-phase human A/B transfer pilot (detailed in `docs/EVALUATION.md`), and expand freehand step-level rule capture.

---

## AI Usage Disclosure

In accordance with ConstructEd 2026 guidelines, we disclose that AI coding and research assistants (Antigravity / Gemini) were used to accelerate literature review, Devpost landscape research, code scaffolding, unit test authoring, documentation drafting, and promotional thumbnail artwork. All mathematical formulas, synthetic benchmark metrics, unit tests, production builds, and browser QA checks were executed and verified locally in this repository.
