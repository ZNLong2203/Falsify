"use client";

import React from "react";
import {
  FlaskConical,
  Network,
  BarChart3,
  PlayCircle,
  Settings2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ActiveTab = "studio" | "graph" | "eval";

interface HeaderBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  verifiedCount: number;
  totalMicroworlds: number;
  illusionsCaught: number;
  aiEnabled: boolean;
  onLaunchDemo: () => void;
  onOpenSettings: () => void;
  onResetProgress: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "studio", label: "Microworld Studio", shortLabel: "Studio", icon: FlaskConical },
  { id: "graph", label: "Causal Knowledge Graph", shortLabel: "Graph", icon: Network },
  { id: "eval", label: "Evaluation Lab", shortLabel: "Eval Lab", icon: BarChart3 },
];

export function HeaderBar({
  activeTab,
  onTabChange,
  verifiedCount,
  totalMicroworlds,
  illusionsCaught,
  aiEnabled,
  onLaunchDemo,
  onOpenSettings,
  onResetProgress,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E0D8] bg-[#F8F6F1]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16161A] text-[#F8F6F1] shadow-sm">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 17L10 11L14 14L20 6" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 17L20 13" stroke="#F59E0B" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
              <circle cx="20" cy="6" r="2.2" fill="#DC2626" />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-[#16161A]">
                Falsify
              </span>
              <span className="hidden rounded-full border border-[#E4E0D8] bg-[#FFFFFF] px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wide text-[#4A4A55] sm:inline-flex">
                ConstructEd 2026
              </span>
            </div>
            <p className="hidden text-xs text-[#70707C] md:block">
              Don&apos;t tell me I&apos;m wrong. Break my mental model.
            </p>
          </div>
        </div>

        {/* Navigation tabs */}
        <nav className="flex items-center rounded-xl border border-[#E4E0D8] bg-[#EFEBE3] p-1" aria-label="Workspace views">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-[13px]",
                  active
                    ? "bg-[#FFFFFF] text-[#16161A] shadow-sm"
                    : "text-[#4A4A55] hover:text-[#16161A]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Right telemetry + actions */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-lg border border-[#E4E0D8] bg-[#FFFFFF] px-2.5 py-1.5 text-xs xl:flex">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F8A65]" />
            <span className="font-mono-num font-semibold text-[#16161A]">
              {verifiedCount}/{totalMicroworlds}
            </span>
            <span className="text-[#70707C]">verified</span>
            <span className="h-3 w-px bg-[#E4E0D8]" />
            <span className="font-mono-num font-semibold text-[#D95D24]">
              {illusionsCaught}
            </span>
            <span className="text-[#70707C]">
              {illusionsCaught === 1 ? "trap caught" : "traps caught"}
            </span>
          </div>

          <button
            type="button"
            onClick={onLaunchDemo}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D95D24] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c04f1c]"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            <span>30s Judge Demo</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
              aiEnabled
                ? "border-[#0E7490] bg-[#ECFEFF] text-[#0E7490]"
                : "border-[#E4E0D8] bg-[#FFFFFF] text-[#4A4A55] hover:bg-[#F1EDE5]"
            )}
            title="AI Rule Interpreter Settings"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{aiEnabled ? "AI BYOK" : "0-Key Engine"}</span>
          </button>

          <button
            type="button"
            onClick={onResetProgress}
            className="rounded-lg border border-[#E4E0D8] bg-[#FFFFFF] p-1.5 text-[#70707C] transition hover:bg-[#F1EDE5] hover:text-[#16161A]"
            title="Reset workspace progress"
            aria-label="Reset workspace progress"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
