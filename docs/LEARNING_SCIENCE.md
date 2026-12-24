# Learning Science Foundations

Falsify was designed directly around the ConstructEd 2026 prompt: *"Build beyond the right answer to construct a new educational future."*

## 1. Quantifying the Problem: Rising Grades, Falling Readiness

1. **ACT *Condition of College and Career Readiness* (2023–2025):**
   - Average composite score fell to **19.4** (Classes of 2024 & 2025).
   - Only **20%** of tested seniors met all four college-readiness benchmarks; **~43–45%** met none.
   - Across the preceding decade (ACT Research), average high-school GPA climbed from **3.17 (2010)** to **~3.38 (pandemic-era cohorts)** — eroding GPA's validity as a signal of real understanding.
2. **NAEP ("The Nation's Report Card", 2024 assessments released 2025):**
   - **12th Grade Math:** Dropped 3 points vs. 2019 to the lowest average since the 2005 framework; **45%** of seniors scored *below NAEP Basic* and only **22%** reached *Proficient*.
   - **12th Grade Reading:** Dropped 10 points below the 1992 baseline; **32%** scored *below Basic*.
3. **AI Offloading & Cognitive Debt (2025 Evidence):**
   - **Bastani, Bastani, & Sungu (Wharton/UPenn, *PNAS* 2025):** High-school math students using unguarded GPT-4 scored **+48%** higher during practice, yet scored **17% worse** on independent exams once AI was removed. Guardrailed Socratic interaction eliminated this harm.
   - **Kosmyna et al. (MIT Media Lab, 2025):** EEG tracking during ChatGPT-assisted writing showed up to **55% lower neural connectivity**, with **83%** unable to recall arguments from essays they had just produced.

## 2. Five Cognitive Principles Powering Falsify

### A. Illusions of Competence & Metacognitive Calibration (Koriat & Bjork, 2005)
Learners confuse familiarity with fluency and overestimate readiness whenever textbook cues stay easy. Falsify requires a **pre-feedback Judgment of Learning (JOL) confidence slider** *before* stress-testing and reports the learner's **Overconfidence Gap** (`confidence − structuralSurvivalScore`). When a flawed model passes a textbook coincidence case while failing elsewhere, Falsify raises an explicit **Illusion of Competence** alert.

### B. Systematic "Buggy Rules" (Brown & Burton, 1978) & Conceptual Change (Chi)
Errors are rarely random noise — they are coherent, deterministic *flawed rules* (e.g., applying series addition `R₁ + R₂` to parallel circuits, or Aristotelian impetus `v = F/m` from the Force Concept Inventory). Rather than grading `right/wrong`, Falsify models a **hypothesis space of competing mental models** and distinguishes *which* bug generated the learner's prediction.

### C. Productive Failure & Cognitive Conflict (Sinha & Kapur, 2021)
A meta-analysis of 53 studies (166 comparisons) found **Problem-Solving before Instruction** yields positive transfer gains (**Hedges' *g* = 0.36**, up to **0.58** under high fidelity). Falsify enforces productive dissonance: learners *see their own prediction collide with reality* on a minimal counterexample **before** viewing the canonical repair.

### D. Knowledge Space Theory & Backwards Prerequisite Tracing (Doignon & Falmagne)
Falsify structures invariants inside a **12-node Prerequisite DAG** (`Foundations → Interactive Microworlds → College Readiness`). Clicking a capstone node like *Derivatives & Calculus* traces backwards to highlight the earliest unverified upstream invariant.

### E. DINA Slip/Guess Robustness (Junker & Sijtsma, 2001)
Diagnostic Classification Models separate true mastery from **slip** (knowing the rule but executing carelessly) and **guess** (getting the right answer by luck or AI hints). Our evaluation suite explicitly injects both slip (9–12%) and lucky-guess (8%) noise so the engine must stay accurate under real classroom noise.

## 3. Why Not Another MCQ Misconception Mapper?

Multiple submissions in ConstructEd 2026 already map 6–10 static multiple-choice distractors onto a prerequisite map. Falsify advances past that paradigm in three concrete ways:
1. **Production over Recognition:** Learners commit to an executable rule/formula (or plain-English mental model), not just a canned MCQ distractor.
2. **Dynamic Adversarial Synthesis:** The witness case is *computed* against a dense verification grid to maximize divergence per unit complexity — not hardcoded per question.
3. **Interactive Split-Reality Repair:** Visual conflict happens live inside manipulative simulations (pucks, circuits, coordinate planes, area grids, 1,000-person matrices), followed by a novel-context **Transfer Challenge**.
