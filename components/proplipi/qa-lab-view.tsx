"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Languages,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { TERM_SHIELD_RULES } from "@/lib/term-shield";
import {
  SAMPLE_PRESETS,
  TARGET_LANGUAGES,
  type PipelineComparisonRecord,
  type PropertyInput,
  type TargetLanguageCode,
} from "@/lib/types";

interface QaLabViewProps {
  currentInput: PropertyInput;
  comparisons: PipelineComparisonRecord[];
  onComparisonCreated: (record: PipelineComparisonRecord) => void;
  onComparisonVoted: (record: PipelineComparisonRecord) => void;
  onNotify: (msg: string) => void;
}

export function QaLabView({
  currentInput,
  comparisons,
  onComparisonCreated,
  onComparisonVoted,
  onNotify,
}: QaLabViewProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("current");
  const [targetLang, setTargetLang] = useState<TargetLanguageCode>("hi-IN");
  const [isRunning, setIsRunning] = useState(false);
  const [showGlossary, setShowGlossary] = useState(false);
  const [activeComparison, setActiveComparison] =
    useState<PipelineComparisonRecord | null>(comparisons[0] ?? null);

  async function runComparison() {
    setIsRunning(true);
    try {
      const presetInput =
        selectedPresetId === "current"
          ? currentInput
          : SAMPLE_PRESETS.find((p) => p.id === selectedPresetId)?.input ??
            currentInput;

      const res = await fetch("/api/compare-pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: presetInput,
          targetLanguage: targetLang,
        }),
      });
      const data = (await res.json()) as {
        comparison?: PipelineComparisonRecord;
        error?: string;
      };
      if (!res.ok || !data.comparison) {
        throw new Error(data.error || "Comparison failed");
      }
      setActiveComparison(data.comparison);
      onComparisonCreated(data.comparison);
      onNotify("Translation comparison ready.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Failed to run quality check"
      );
    } finally {
      setIsRunning(false);
    }
  }

  async function voteWinner(
    id: number,
    winner: "glm_direct" | "sarvam_pipeline"
  ) {
    try {
      const res = await fetch("/api/compare-pipeline", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, winner }),
      });
      const data = (await res.json()) as {
        comparison?: PipelineComparisonRecord;
        error?: string;
      };
      if (!res.ok || !data.comparison) {
        throw new Error(data.error || "Could not save preference");
      }
      setActiveComparison(data.comparison);
      onComparisonVoted(data.comparison);
      onNotify("Saved your preferred phrasing style.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Failed to save preference"
      );
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Control Card */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-[#D97706]" />
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Language Quality Check
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              Compare standard translation against localized Indian real estate
              phrasing side by side to ensure natural regional copy.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedPresetId}
              onChange={(e) => setSelectedPresetId(e.target.value)}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A]"
            >
              <option value="current">
                Active Property ({currentInput.bhk} ·{" "}
                {currentInput.locality.split(",")[0]})
              </option>
              {SAMPLE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  Sample: {p.title}
                </option>
              ))}
            </select>

            <select
              value={targetLang}
              onChange={(e) =>
                setTargetLang(e.target.value as TargetLanguageCode)
              }
              className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#0F172A]"
            >
              {TARGET_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={runComparison}
              disabled={isRunning}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              <Sparkles
                className={`h-3.5 w-3.5 ${isRunning ? "animate-spin" : ""}`}
              />
              {isRunning ? "Comparing..." : "Compare Versions"}
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison */}
      {activeComparison ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs text-[#475569]">
            <span className="font-semibold text-[#0F172A]">Property:</span>{" "}
            {activeComparison.property_summary} ·{" "}
            <span className="font-medium text-[#B45309]">
              {TARGET_LANGUAGES.find(
                (l) => l.code === activeComparison.target_language
              )?.nativeName ?? activeComparison.target_language}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Option A */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
                  <div>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      Option A
                    </span>
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">
                      Direct Translation
                    </h3>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Headline
                  </span>
                  <p className="indic-copy mt-0.5 text-sm font-bold text-[#0F172A]">
                    {activeComparison.glm_direct_output.headline}
                  </p>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Short Pitch
                  </span>
                  <p className="indic-copy mt-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#0F172A]">
                    {activeComparison.glm_direct_output.short_description}
                  </p>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Portal Description
                  </span>
                  <p className="indic-copy mt-1 whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#0F172A]">
                    {activeComparison.glm_direct_output.long_description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => voteWinner(activeComparison.id, "glm_direct")}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  activeComparison.preferred_winner === "glm_direct"
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                }`}
              >
                {activeComparison.preferred_winner === "glm_direct" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ThumbsUp className="h-3.5 w-3.5" />
                )}
                {activeComparison.preferred_winner === "glm_direct"
                  ? "Selected as Preferred"
                  : "Prefer Option A"}
              </button>
            </div>

            {/* Option B */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#A7F3D0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
                  <div>
                    <span className="text-[11px] font-semibold text-[#059669]">
                      Option B · Recommended
                    </span>
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">
                      Localized Real Estate Edition
                    </h3>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Headline
                  </span>
                  <p className="indic-copy mt-0.5 text-sm font-bold text-[#0F172A]">
                    {activeComparison.sarvam_pipeline_output.headline}
                  </p>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Short Pitch
                  </span>
                  <p className="indic-copy mt-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#0F172A]">
                    {activeComparison.sarvam_pipeline_output.short_description}
                  </p>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Portal Description
                  </span>
                  <p className="indic-copy mt-1 whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#0F172A]">
                    {activeComparison.sarvam_pipeline_output.long_description}
                  </p>
                </div>

                {activeComparison.sarvam_pipeline_output.applied_overrides &&
                  activeComparison.sarvam_pipeline_output.applied_overrides
                    .length > 0 && (
                    <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-[11px] text-[#78350F]">
                      <div className="mb-1 flex items-center gap-1 font-semibold">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#D97706]" />
                        Automatic Property Term Refinements:
                      </div>
                      <ul className="space-y-0.5">
                        {activeComparison.sarvam_pipeline_output.applied_overrides.map(
                          (ov, i) => (
                            <li key={`${ov.ruleId}-${i}`}>
                              &ldquo;{ov.matched}&rdquo; → &ldquo;
                              {ov.replacedWith}&rdquo;
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
              </div>

              <button
                type="button"
                onClick={() =>
                  voteWinner(activeComparison.id, "sarvam_pipeline")
                }
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  activeComparison.preferred_winner === "sarvam_pipeline"
                    ? "border-[#059669] bg-[#059669] text-white"
                    : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5]"
                }`}
              >
                {activeComparison.preferred_winner === "sarvam_pipeline" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ThumbsUp className="h-3.5 w-3.5" />
                )}
                {activeComparison.preferred_winner === "sarvam_pipeline"
                  ? "Selected as Preferred"
                  : "Prefer Option B"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-14 text-center">
          <Languages className="mx-auto h-8 w-8 text-[#D97706]" />
          <p className="mt-2 font-display text-sm font-semibold text-[#0F172A]">
            No comparisons saved yet
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Click &ldquo;Compare Versions&rdquo; above to review regional
            phrasing side by side.
          </p>
        </div>
      )}

      {/* Terminology Glossary Drawer */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <button
          type="button"
          onClick={() => setShowGlossary((prev) => !prev)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#059669]" />
            <span className="font-display text-sm font-semibold text-[#0F172A]">
              Protected Real Estate Vocabulary ({TERM_SHIELD_RULES.length}{" "}
              rules)
            </span>
          </div>
          {showGlossary ? (
            <ChevronUp className="h-4 w-4 text-[#64748B]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#64748B]" />
          )}
        </button>

        {showGlossary && (
          <div className="mt-4 overflow-x-auto border-t border-[#F1F5F9] pt-3">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-2 pr-3">Languages</th>
                  <th className="py-2 pr-3">Standardized Term</th>
                  <th className="py-2">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {TERM_SHIELD_RULES.map((rule) => (
                  <tr
                    key={rule.id}
                    className="border-b border-[#F1F5F9] last:border-b-0"
                  >
                    <td className="py-2 pr-3 font-medium text-[#D97706]">
                      {rule.languages
                        .map(
                          (code) =>
                            TARGET_LANGUAGES.find((l) => l.code === code)
                              ?.name ?? code
                        )
                        .join(", ")}
                    </td>
                    <td className="py-2 pr-3 font-semibold text-[#059669]">
                      {rule.replacement}
                    </td>
                    <td className="py-2 text-[#475569]">{rule.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Past Comparison Runs */}
      {comparisons.length > 1 && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <h3 className="mb-3 font-display text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Previous Comparisons
          </h3>
          <div className="flex flex-col gap-2">
            {comparisons.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveComparison(c)}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                  activeComparison?.id === c.id
                    ? "border-[#0F172A] bg-[#F8FAFC]"
                    : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                }`}
              >
                <span className="font-medium text-[#0F172A]">
                  {c.property_summary}
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-medium text-[#D97706]">
                    {TARGET_LANGUAGES.find((l) => l.code === c.target_language)
                      ?.nativeName ?? c.target_language}
                  </span>
                  {c.preferred_winner && (
                    <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-medium text-[#065F46]">
                      {c.preferred_winner === "sarvam_pipeline"
                        ? "Preferred: Option B"
                        : "Preferred: Option A"}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
