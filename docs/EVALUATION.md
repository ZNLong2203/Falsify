# Evaluation & Planning Report

ConstructEd 2026 allocates **20%** of judging weight to *Depth of Evaluation and Planning*. We built a **deterministic, reproducible synthetic learner benchmark** runnable both from the CLI (`npm run eval`) and interactively inside the app's **Evaluation Lab** tab.

## 1. Benchmark Setup

- **Command:** `npm run eval` (or `npm run eval -- --json`)
- **PRNG:** Seeded `mulberry32` (`seed = 20261228`) — bit-for-bit reproducible across runs and platforms.
- **Population:** `15` synthetic learner personas (`3` per domain), each assigned:
  - A latent flawed mental model (e.g., *Linear-for-Quadratic Scaling*, *Aristotelian Impetus*, *Base-Rate Neglect*),
  - A DINA-inspired execution **slip rate** (`9%–12%`), where the learner accidentally executes a competing hypothesis on a step,
  - An **8% lucky-guess / AI-hint rate**, where the learner outputs the canonical answer despite holding the flawed mental model,
  - A realistic initial overconfidence rating (`74%–93%`).
- **Strategies Compared** (budget: max `6` probes per student episode, `500` trials total):
  1. **`falsify`:** Selects the unasked candidate input that **maximizes Shannon entropy** of predicted outputs across active hypotheses (weighted inversely by input complexity), then updates a Bayesian posterior over the full generative hypothesis space using the learner's continuous numeric prediction.
  2. **`random_probe`:** Samples uniformly from the domain candidate grid and updates mastery using **binary right/wrong** evidence (representing traditional adaptive quiz / BKT platforms).
  3. **`textbook_only`:** Samples exclusively from textbook-style surface inputs (`isTextbookStyle: true`, or simplest default if none exists) to measure how many latent bugs evade standard homework checks.

## 2. Verified Benchmark Results (Seed `20261228`, 500 Trials, 10ms)

| Strategy | Exact Bug Accuracy | Bug Recall | F1 Score | False-Mastery Catch Rate | Mean Probes | Calibration Gap Drop |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Falsify (Adversarial Counterexample)** | **91.0%** | **99.8%** | **0.952** | **99.8%** | **1.41** | **50.7 pts** |
| Random Probe (Binary Right/Wrong) | 13.8% | 99.0% | 0.242 | 99.0% | 3.12 | 27.0 pts |
| Textbook-Only Drills (Surface Check) | 6.0% | 39.6% | 0.104 | 39.6% | 6.00 | 6.0 pts |

### Per-Domain Breakdown

| Domain | Falsify Exact Acc | Random Exact Acc | Textbook Catch Rate | Falsify Mean Steps | Random Mean Steps |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Area & Dimensional Scaling | **90.2%** | 6.9% | **0.0%** | 1.17 | 3.05 |
| Slope-Intercept Invariance | **86.2%** | 11.8% | **21.8%** | 1.63 | 3.32 |
| Newtonian Force & Motion | **91.9%** | 13.1% | **0.0%** | 1.54 | 3.21 |
| Parallel DC Circuits | **95.0%** | 19.2% | 100.0% | 1.35 | 3.00 |
| Bayesian Base-Rate Reasoning | **91.9%** | 18.2% | 77.8% | 1.35 | 3.00 |

### Why Some Domains Show High/Low Textbook Catch Rates
- **Scaling (0.0%) & Kinematics (0.0%):** Unit-scale (`k = 1`) and static-rest (`v₀ = 0, F = 0`) textbook problems cannot distinguish linear/cubic/additive scaling or impetus from true physics. Every single buggy persona slips past surface checks untouched.
- **Linear (21.8%):** Origin (`b = 0`) and `x = 1` checks hide dropped intercepts and swapped `m`/`b` coefficients for nearly 4 out of 5 flawed learners.
- **Circuits (100.0%):** In parallel topology with two positive branches, there is no trivial numerical coincidence where `V/(R₁+R₂) = V(1/R₁ + 1/R₂)` — demonstrating why topology changes expose latent confusion even earlier than algebra scaling.

## 3. Threats to Validity (Honest Limitations)

1. **Closed Hypothesis Library in Synthetic Eval:** Real students sometimes invent *hybrid* or partially remembered rules not represented by our 15 seeded personas. While our `safe-expr` custom formula parser handles novel algebraic expressions at runtime, the synthetic benchmark currently measures isolation over the discrete catalog.
2. **Continuous Output Assumption:** Falsify's accuracy jump (`91.0%` vs `13.8%`) comes from observing the *prediction value* (production), not just right/wrong (recognition). Free-form conceptual essays without mathematical structure require the optional AI semantic extraction layer, which introduces LLM parsing error not yet modeled in this CLI benchmark.
3. **Simulation ≠ Human Retention:** Synthetic trials verify *diagnostic engine efficiency*, not long-term human learning transfer.

## 4. Three-Phase Human Validation Roadmap

| Phase | Sample & Setting | Primary Outcome Metric |
| :--- | :--- | :--- |
| **Phase 1: Think-Aloud Usability (Weeks 1–2)** | 8–12 high school / early undergrad students | Time to first cognitive-conflict insight; comprehension of Split-Reality Amber vs Emerald overlays; parser failure rate on free-form English rules. |
| **Phase 2: Controlled A/B Pilot (Weeks 3–6)** | 60–90 students randomized to *Falsify* vs *Standard MCQ + Explanation* across Scaling & Bayes | 7-day delayed **Transfer Challenge** accuracy, **Metacognitive Calibration Error** (Brier score), and total practice items needed to reach verified mastery. |
| **Phase 3: Classroom & Curriculum Integration (Quarter 2)** | Partner AP Physics / Algebra / Stats teachers authoring custom JSON domain packs | Teacher-authored domain creation time (<15 min per concept), misconception prevalence heatmaps, and anonymous privacy-preserving mastery exports (zero student PII). |

## 5. Automated Test Coverage

Run `npm test` (Vitest):
- `tests/safe-expr.test.ts`: Verifies safe arithmetic evaluation, unicode operators, division-by-zero safety, and blocking of forbidden identifiers (`eval`, `constructor`, `__proto__`).
- `tests/synthesizer.test.ts`: Proves **every canonical hypothesis passes 100%** with zero counterexamples, **every misconception across all 5 domains is falsified** by a valid witness, textbook traps trigger Illusion-of-Competence flags, and NL/formula parsing maps cleanly.
- `tests/benchmark.test.ts`: Verifies bit-for-bit seed reproducibility and asserts Falsify beats both baselines on Precision, F1, Catch Rate, Steps, and Calibration Gap Reduction.
