"use client";

import React, { useEffect, useState } from "react";
import {
  applyMicroworldUpdate,
  createInitialGraphState,
  type KnowledgeGraphState,
} from "@/lib/engine/knowledge-graph";
import { DOMAIN_LIST } from "@/lib/engine/domains";
import type { MicroworldId } from "@/lib/engine/types";
import { AiSettingsModal, type ClientAiSettings } from "./AiSettingsModal";
import { EvalLabView } from "./EvalLabView";
import { HeaderBar, type ActiveTab } from "./HeaderBar";
import { KnowledgeGraphView } from "./KnowledgeGraphView";
import { MicroworldStudio } from "./MicroworldStudio";

const STORAGE_KEY = "falsify_knowledge_graph_v1";

export function FalsifyApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("studio");
  const [domainId, setDomainId] = useState<MicroworldId>("bayes");
  const [graphState, setGraphState] = useState<KnowledgeGraphState>(() => createInitialGraphState());
  const [hydrated, setHydrated] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState<ClientAiSettings>({
    enabled: false,
    provider: "openai",
    apiKey: "",
    model: "gpt-4.1-mini",
  });
  const [demoBanner, setDemoBanner] = useState<string | null>(null);

  // Hydration-safe localStorage restore
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as KnowledgeGraphState;
        if (parsed && typeof parsed === "object" && parsed.scaling) {
          setGraphState(parsed);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(graphState));
    } catch {
      // Ignore quota errors
    }
  }, [graphState, hydrated]);

  const verifiedCount = DOMAIN_LIST.filter((d) => graphState[d.id]?.verified).length;
  const illusionsCaught = DOMAIN_LIST.filter((d) => graphState[d.id]?.illusionCaught).length;

  const handleRecordResult = (
    id: MicroworldId,
    update: {
      surfacePass?: boolean;
      structuralMastery: number;
      transferPassed?: boolean;
      confidence?: number;
      illusionCaught?: boolean;
      misconceptionTag?: string;
      verified: boolean;
    }
  ) => {
    setGraphState((prev) => applyMicroworldUpdate(prev, id, update));
  };

  const handleLaunchJudgeDemo = () => {
    setActiveTab("studio");
    setDomainId("bayes");
    setGraphState((prev) =>
      applyMicroworldUpdate(prev, "bayes", {
        surfacePass: true,
        structuralMastery: 35,
        confidence: 90,
        illusionCaught: true,
        misconceptionTag: "Inverse Probability / Base-Rate Fallacy",
        verified: false,
      })
    );
    setDemoBanner(
      "Toggle 'Textbook Trap ✓' (50% base rate hides the bug completely!) vs 'Counterexample ✗' (1% base rate exposes an 81.7-pt error). Then click 'Repair & Verify', check 'Causal Knowledge Graph', and run 'Evaluation Lab'."
    );
  };

  const handleReset = () => {
    setGraphState(createInitialGraphState());
    setDemoBanner(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] flex flex-col">
      <HeaderBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        verifiedCount={verifiedCount}
        totalMicroworlds={DOMAIN_LIST.length}
        illusionsCaught={illusionsCaught}
        aiEnabled={aiSettings.enabled && Boolean(aiSettings.apiKey)}
        onLaunchDemo={handleLaunchJudgeDemo}
        onOpenSettings={() => setSettingsOpen(true)}
        onResetProgress={handleReset}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
        {activeTab === "studio" && (
          <MicroworldStudio
            domainId={domainId}
            onSelectDomain={(id) => {
              setDomainId(id);
              setDemoBanner(null);
            }}
            graphState={graphState}
            aiSettings={aiSettings}
            onRecordResult={handleRecordResult}
            onGoToGraph={() => setActiveTab("graph")}
            demoBanner={demoBanner}
            onDismissDemoBanner={() => setDemoBanner(null)}
          />
        )}

        {activeTab === "graph" && (
          <KnowledgeGraphView
            graphState={graphState}
            onLaunchMicroworld={(id) => {
              setDomainId(id);
              setActiveTab("studio");
            }}
          />
        )}

        {activeTab === "eval" && <EvalLabView />}
      </main>

      <footer className="border-t border-[#E4E0D8] bg-[#FCFBF8] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-[11px] text-[#70707C]">
          <span>
            <strong className="text-[#16161A]">Falsify</strong> · Adversarial Counterexample Microworlds · Built for ConstructEd 2026
          </span>
          <span className="font-mono-num">
            Deterministic Neuro-Symbolic Engine · Safe Recursive-Descent Parser · 0 API Key Required
          </span>
        </div>
      </footer>

      <AiSettingsModal
        open={settingsOpen}
        settings={aiSettings}
        onClose={() => setSettingsOpen(false)}
        onSave={setAiSettings}
      />
    </div>
  );
}
