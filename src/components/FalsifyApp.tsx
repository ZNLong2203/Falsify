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
import { MicroworldStudio, type StudioBeat } from "./MicroworldStudio";
import { ResearchBriefModal } from "./ResearchBriefModal";

const STORAGE_KEY = "falsify_knowledge_graph_v1";

export function FalsifyApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("studio");
  const [domainId, setDomainId] = useState<MicroworldId>("bayes");
  const [beat, setBeat] = useState<StudioBeat>("bet");
  const [graphState, setGraphState] = useState<KnowledgeGraphState>(() => createInitialGraphState());
  const [hydrated, setHydrated] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [researchOpen, setResearchOpen] = useState(false);
  const [aiSettings, setAiSettings] = useState<ClientAiSettings>({
    enabled: false,
    provider: "openai",
    apiKey: "",
    model: "gpt-4.1-mini",
  });
  const [demoBanner, setDemoBanner] = useState<string | null>(null);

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

  const handleSelectDomain = (id: MicroworldId, startBeat: StudioBeat = "bet") => {
    setDomainId(id);
    setBeat(startBeat);
    setDemoBanner(null);
  };

  const handleNextParadox = () => {
    const idx = DOMAIN_LIST.findIndex((d) => d.id === domainId);
    const ordered = [...DOMAIN_LIST.slice(idx + 1), ...DOMAIN_LIST.slice(0, idx)];
    const nextUnmastered = ordered.find((d) => !graphState[d.id]?.verified) ?? ordered[0];
    if (nextUnmastered) {
      handleSelectDomain(nextUnmastered.id, "bet");
    }
  };

  const handleLaunchJudgeDemo = () => {
    setActiveTab("studio");
    setDomainId("bayes");
    setBeat("clash");
    setGraphState((prev) =>
      applyMicroworldUpdate(prev, "bayes", {
        surfacePass: true,
        structuralMastery: 35,
        confidence: 85,
        illusionCaught: true,
        misconceptionTag: "Inverse Probability / Base-Rate Fallacy",
        verified: false,
      })
    );
    setDemoBanner(
      "A 90% accurate test just failed on a 1% rare disease (only 8.3% real chance!). Click 'See Why Homework Missed This ✓', then 'Fix My Mental Model'!"
    );
  };

  const handleReset = () => {
    setGraphState(createInitialGraphState());
    setBeat("bet");
    setDemoBanner(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F6F1]">
      <HeaderBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        verifiedCount={verifiedCount}
        totalMicroworlds={DOMAIN_LIST.length}
        illusionsCaught={illusionsCaught}
        aiEnabled={aiSettings.enabled && Boolean(aiSettings.apiKey)}
        onLaunchDemo={handleLaunchJudgeDemo}
        onOpenResearch={() => setResearchOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onResetProgress={handleReset}
      />

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-5 sm:px-6">
        {activeTab === "studio" && (
          <MicroworldStudio
            domainId={domainId}
            beat={beat}
            onBeatChange={setBeat}
            onSelectDomain={handleSelectDomain}
            onNextParadox={handleNextParadox}
            graphState={graphState}
            aiSettings={aiSettings}
            onRecordResult={handleRecordResult}
            onGoToGraph={() => setActiveTab("graph")}
            onLaunchDemo={handleLaunchJudgeDemo}
            demoBanner={demoBanner}
            onDismissDemoBanner={() => setDemoBanner(null)}
          />
        )}

        {activeTab === "graph" && (
          <KnowledgeGraphView
            graphState={graphState}
            onLaunchMicroworld={(id) => {
              setDomainId(id);
              setBeat(graphState[id]?.verified ? "transfer" : "bet");
              setActiveTab("studio");
            }}
          />
        )}

        {activeTab === "eval" && <EvalLabView />}
      </main>

      <footer className="border-t border-[#E4E0D8] bg-[#FCFBF8] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 text-[11px] text-[#70707C]">
          <span>
            <strong className="text-[#16161A]">Falsify</strong> · Interactive Counterexample Labs · ConstructEd 2026
          </span>
          <span className="font-mono-num">
            Zero-Key Deterministic Engine · Optional AI SDK v6
          </span>
        </div>
      </footer>

      <AiSettingsModal
        open={settingsOpen}
        settings={aiSettings}
        onClose={() => setSettingsOpen(false)}
        onSave={setAiSettings}
      />

      <ResearchBriefModal
        open={researchOpen}
        onClose={() => setResearchOpen(false)}
        onOpenBenchmarks={() => setActiveTab("eval")}
      />
    </div>
  );
}
