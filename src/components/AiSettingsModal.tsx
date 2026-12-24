"use client";

import React, { useState } from "react";
import { Cpu, Lock, Sparkles, X } from "lucide-react";

export interface ClientAiSettings {
  enabled: boolean;
  provider: "openai" | "google";
  apiKey: string;
  model: string;
}

interface AiSettingsModalProps {
  open: boolean;
  settings: ClientAiSettings;
  onClose: () => void;
  onSave: (settings: ClientAiSettings) => void;
}

export function AiSettingsModal({ open, settings, onClose, onSave }: AiSettingsModalProps) {
  const [draft, setDraft] = useState<ClientAiSettings>(settings);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-settings-title"
    >
      <div className="panel-card w-full max-w-lg p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="ai-settings-title" className="font-display text-lg font-bold text-[#16161A]">
              Neuro-Symbolic Engine Settings
            </h2>
            <p className="mt-1 text-xs text-[#4A4A55]">
              Falsify runs 100% locally with zero API keys. Optionally connect an LLM to parse arbitrary English rules into the formal hypothesis engine.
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

        <div className="mt-5 space-y-4">
          {/* Mode selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, enabled: false }))}
              className={`rounded-xl border p-3 text-left transition ${
                !draft.enabled
                  ? "border-[#0F8A65] bg-[#E9F7F2]"
                  : "border-[#E4E0D8] bg-[#FFFFFF] hover:bg-[#F8F6F1]"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#16161A]">
                <Cpu className="h-4 w-4 text-[#0F8A65]" />
                Deterministic Engine
              </div>
              <p className="mt-1 text-[11px] text-[#4A4A55]">
                Zero API key, &lt;10ms latency. Safe math parser + formal synthesizer.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDraft((d) => ({ ...d, enabled: true }))}
              className={`rounded-xl border p-3 text-left transition ${
                draft.enabled
                  ? "border-[#0E7490] bg-[#ECFEFF]"
                  : "border-[#E4E0D8] bg-[#FFFFFF] hover:bg-[#F8F6F1]"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#16161A]">
                <Sparkles className="h-4 w-4 text-[#0E7490]" />
                Hybrid AI (BYOK)
              </div>
              <p className="mt-1 text-[11px] text-[#4A4A55]">
                AI SDK v6 maps free-form prose; symbolic engine still verifies truth.
              </p>
            </button>
          </div>

          {draft.enabled && (
            <div className="space-y-3 rounded-xl border border-[#E4E0D8] bg-[#FCFBF8] p-4">
              <div className="grid grid-cols-2 gap-3">
                <label htmlFor="ai-provider-select" className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A4A55]">
                    Provider
                  </span>
                  <select
                    id="ai-provider-select"
                    name="provider"
                    value={draft.provider}
                    onChange={(e) => {
                      const provider = e.target.value as "openai" | "google";
                      setDraft((d) => ({
                        ...d,
                        provider,
                        model: provider === "openai" ? "gpt-4.1-mini" : "gemini-2.5-flash",
                      }));
                    }}
                    className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs text-[#16161A]"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="google">Google Gemini</option>
                  </select>
                </label>

                <label htmlFor="ai-model-input" className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A4A55]">
                    Model ID
                  </span>
                  <input
                    id="ai-model-input"
                    name="model"
                    type="text"
                    value={draft.model}
                    onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
                    placeholder={draft.provider === "openai" ? "gpt-4.1-mini" : "gemini-2.5-flash"}
                    className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-2.5 py-1.5 font-mono-num text-xs text-[#16161A]"
                  />
                </label>
              </div>

              <label htmlFor="ai-key-input" className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A4A55]">
                  API Key (kept only in memory)
                </span>
                <input
                  id="ai-key-input"
                  name="apiKey"
                  type="password"
                  value={draft.apiKey}
                  onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                  placeholder={draft.provider === "openai" ? "sk-..." : "AIza..."}
                  className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-white px-2.5 py-1.5 font-mono-num text-xs text-[#16161A]"
                />
              </label>

              <p className="flex items-start gap-1.5 text-[11px] text-[#70707C]">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F8A65]" />
                Your key is never logged, stored in localStorage, or persisted server-side. Counterexample verification always executes deterministically in code.
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E4E0D8] px-3.5 py-1.5 text-xs font-medium text-[#4A4A55] hover:bg-[#F1EDE5]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="rounded-lg bg-[#16161A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a2a32]"
          >
            Apply Settings
          </button>
        </div>
      </div>
    </div>
  );
}
