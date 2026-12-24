# System Architecture

Falsify uses a **hybrid neuro-symbolic architecture**: probabilistic language models may *only* translate messy human prose into candidate structured rules or Socratic follow-ups, while **all mathematical evaluation, counterexample synthesis, knowledge-graph updates, and benchmark metrics execute deterministically in TypeScript**.

## High-Level Data Flow

```mermaid
flowchart LR
    Learner["Learner Input\n(Hypothesis / English / Formula\n+ Confidence 0-100%)"]
    Parser["Rule Interpreter\n1. Safe Recursive-Descent Parser\n2. Keyword Pattern Matcher\n3. Optional AI SDK v6 (Output.object)"]
    Synth["Formal Counterexample Synthesizer\n- Exhaustive Verification Grid\n- Minimal Witness Scoring\n- Textbook Trap Detector"]
    Canvas["Split-Reality Microworld Canvas\n(Amber Ghost vs Emerald Reality)"]
    KG["12-Node Causal Knowledge Graph\n(Backwards Root-Cause Trace)"]
    Transfer["Transfer Stress-Test\n(Novel Context Verification)"]

    Learner --> Parser
    Parser -->|"Compiled safe fn(params)"| Synth
    Synth -->|"Counterexample + Calibration Gap"| Canvas
    Synth -->|"Diagnostic Telemetry"| KG
    Synth -->|"If Unfalsified (100%)"| Transfer
    Transfer -->|"Mastery Verified"| KG
```

## Module Layout

| Path | Responsibility |
| :--- | :--- |
| `src/lib/engine/types.ts` | Shared strict TypeScript contracts for domains, hypotheses, counterexamples, and transfer items. |
| `src/lib/engine/safe-expr.ts` | Sandboxed recursive-descent arithmetic parser (`+`, `-`, `*`, `/`, `^`, `abs`, `sqrt`, `min`, `max`, `pi`). Blocks `eval`, `Function`, `__proto__`, `constructor`, and arbitrary globals. |
| `src/lib/engine/synthesizer.ts` | Exhaustive grid verifier, minimal adversarial counterexample selector, textbook-trap finder, and deterministic natural-language matcher. |
| `src/lib/engine/domains/*.ts` | 5 curated domains (`scaling`, `linear`, `kinematics`, `circuits`, `bayes`), each with 4–5 hypotheses, candidate grid, 100–192-point verification grid, and transfer challenge. |
| `src/lib/engine/knowledge-graph.ts` | 12-node Prerequisite & Invariant DAG with upstream/downstream mastery propagation and backwards root-cause DFS tracing. |
| `src/lib/eval/personas.ts` | 15 synthetic learner personas with documented misconception rules, DINA-inspired slip rates, and initial overconfidence scores. |
| `src/lib/eval/benchmark.ts` | Seeded PRNG (`mulberry32`) comparative benchmark evaluating `falsify`, `random_probe`, and `textbook_only`. |
| `src/lib/ai/rule-interpreter.ts` | Optional AI SDK v6 structured extraction (`generateText` + `Output.object`) with strict schema + `compileSafeExpr` validation and automatic deterministic fallback. |
| `src/app/api/analyze-rule/route.ts` | Next.js App Router POST endpoint validating payloads with Zod and never logging or persisting BYOK keys. |
| `src/components/canvases/*.tsx` | 5 custom interactive SVG Split-Reality visualizations (no heavy charting dependency required). |

## Minimal Counterexample Objective

Given a candidate rule `h(x)` that fails on at least one point of the verification grid, `synthesizeCounterexample` searches clean, human-readable candidate inputs `x ∈ G_cand` to maximize:

```text
score(x) = (min(|h(x) - T(x)| / scale, 4) × reversalBonus) / (1 + 0.35 × complexity(x))
```

where:
- `T(x)` is the canonical invariant output,
- `reversalBonus = 1.5` when the student's rule flips the sign or misses by >80% of truth magnitude (strongest cognitive conflict),
- `complexity(x)` penalizes messy decimals or large numbers so the witness is immediately memorable (e.g., `k = 2` instead of `k = 3.7`, `1%` base rate instead of `0.37%`).

## Security & Privacy Guarantees

- **Zero code injection:** Expressions entered by users *or* emitted by an optional LLM pass through `compileSafeExpr` — never `eval()` or `new Function()`.
- **Zero-key default:** No user data leaves the browser during deterministic studio use, knowledge-graph inspection, or benchmarking.
- **Ephemeral BYOK:** Optional API keys are kept purely in React component state (never saved to `localStorage`, cookies, or server logs).
- **Hydration-safe persistence:** Learner mastery state persists locally under `falsify_knowledge_graph_v1` inside `localStorage` with SSR guard checks.
