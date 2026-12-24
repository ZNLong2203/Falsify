# Falsify

> **Don't tell me I'm wrong. Break my mental model.**

**Falsify** is a neuro-symbolic learning diagnostic built for **ConstructEd 2026**. Instead of grading multiple-choice answers or wrapping an LLM chatbot that leaks solutions, Falsify asks learners to commit to a causal rule + confidence level, then **synthesizes the minimal adversarial counterexample** where their mental model visibly collapses against ground truth inside an interactive **Split-Reality Microworld**.

---

## Why Falsify?

While U.S. high school GPAs have risen steadily (~3.17 in 2010 to ~3.38 in recent cohorts), real preparedness has dropped sharply:
- **ACT 2025:** Only **20%** of students met all four college-readiness benchmarks; **43–45%** met none.
- **NAEP 2024 (Nation's Report Card, released 2025):** **45%** of 12th graders scored *below Basic* in math — the lowest average since 2005.
- **The AI Homework Crutch (Wharton / UPenn, *PNAS* 2025):** Students practicing with unguarded GPT-4 scored **+48%** higher during practice, then **17% worse** on exams without AI.

Multiple-choice misconception quizzes miss *how* students actually think, and easy textbook exercises create **Illusions of Competence** (e.g., ignoring base rates still gets the exact right answer when base rate = 50%; missing `½t²` still passes at `t = 2s`).

---

## Core Architecture

1. **5 Interactive Split-Reality Microworlds** — Side-by-side **Your Rule (Amber dashed ghost)** vs **Reality (Emerald solid ground truth)** with **Textbook Trap ✓ / Counterexample ✗ / Free Explore** modes:
   - **Bayesian Base-Rate Reasoning** (1,000-person natural-frequency matrix)
   - **Area & Dimensional Scaling** (geometric unit-square tiling vs ghost prediction)
   - **Newtonian Force & Motion** (playable dual-track Force Concept Inventory puck simulation)
   - **Parallel DC Circuits** (animated conductance flow + live ammeter comparison)
   - **Slope-Intercept Invariance** (interactive coordinate plane with divergence bars)
2. **Formal Minimal Counterexample Synthesizer** (`src/lib/engine/synthesizer.ts`) — Scores failing inputs by `divergence × reversalBonus / (1 + 0.35 × complexity)` to find the simplest, most memorable breaking case while also exposing the **Right-Answer Trap** where flawed rules pass textbook checks.
3. **Zero-Key Safe Math Parser + Optional AI SDK v6 Layer** — Recursive-descent expression parser (`src/lib/engine/safe-expr.ts`, zero `eval()` / `Function()`) runs locally with zero API keys. Optionally connects to OpenAI / Google Gemini / Vercel AI Gateway via AI SDK v6 (`Output.object`) to parse arbitrary English rules — while **counterexample truth is always computed deterministically in code**.
4. **12-Node Causal Knowledge Graph** (`src/lib/engine/knowledge-graph.ts`) — Maps foundational invariants → microworlds → college-readiness capstones, with **Backwards Root-Cause Path** highlighting.
5. **Reproducible Quantitative Evaluation Lab** (`src/lib/eval/benchmark.ts` + live UI tab) — Evaluates 15 synthetic misconception personas under realistic DINA-like slip (9–12%) and lucky-guess (8%) noise.

---

## Reproducible Benchmark Results

Command: `npm run eval` (Seed `20261228`, 500 trials, 15 synthetic personas, max 6 probes, 10ms)

| Strategy | Exact Bug Acc | Bug Recall | F1 | Catch Rate | Mean Steps | Calibration Gap Drop |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Falsify (Adversarial Counterexample)** | **91.0%** | **99.8%** | **0.952** | **99.8%** | **1.41** | **50.7 pts** |
| Random Probe (Binary Right/Wrong) | 13.8% | 99.0% | 0.242 | 99.0% | 3.12 | 27.0 pts |
| Textbook-Only Drills (Surface Check) | 6.0% | 39.6% | 0.104 | 39.6% | 6.00 | 6.0 pts |

**Key takeaway:** Falsify achieves **6.6× higher exact misconception accuracy** than binary right/wrong probing in **2.2× fewer probes**, while textbook-style surface checks miss **60.4%** of latent bugs (**100%** missed in Scaling and Kinematics).

---

## Quickstart

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and click **30s Judge Demo** in the top bar.

### Verification Commands

```bash
npm run typecheck   # Strict TypeScript check
npm test            # Vitest suite (safe-expr, synthesizer, reproducible benchmark)
npm run eval        # CLI synthetic learner benchmark (append -- --json for raw JSON)
npm run build       # Production Next.js build
```

### Optional AI Mode

By default, Falsify requires **zero API keys**. To enable optional LLM parsing for free-form English rules:
- Set `AI_GATEWAY_API_KEY` on the server, **or**
- Click **0-Key Engine** in the app header to supply an in-memory BYOK OpenAI or Google Gemini key (never logged or saved to `localStorage`).

---

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Neuro-symbolic pipeline, safety sandboxing, module layout
- [docs/LEARNING_SCIENCE.md](docs/LEARNING_SCIENCE.md) — Research grounding, data citations, ConstructEd rubric mapping
- [docs/EVALUATION.md](docs/EVALUATION.md) — Benchmark methodology, per-domain results, threats to validity, classroom validation roadmap
- [docs/DEVPOST_WRITEUP.md](docs/DEVPOST_WRITEUP.md) — ConstructEd 2026 Devpost submission write-up & AI usage disclosure

---

## License & Notes

Built with Next.js 15, React 19, TypeScript, Tailwind CSS v4, Zod, Vitest, and Vercel AI SDK v6.
