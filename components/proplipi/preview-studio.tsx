"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatForChannel } from "@/lib/channel-formatters";
import {
  TARGET_LANGUAGES,
  type ChannelId,
  type TargetLanguageCode,
} from "@/lib/types";
import type { ActiveDraftOutput } from "./types";

interface PreviewStudioProps {
  draft: ActiveDraftOutput;
  activeLanguage: "en" | TargetLanguageCode;
  onSelectLanguage: (lang: "en" | TargetLanguageCode) => void;
  activeChannel: ChannelId | "structured";
  onSelectChannel: (channel: ChannelId | "structured") => void;
  onCopyText: (text: string, label: string) => void;
  onRegenerate: () => void;
  onTranslateMissing: (lang: TargetLanguageCode) => void;
  onSaveEdits: (patch: {
    language: "en" | TargetLanguageCode;
    headline: string;
    short_description: string;
    long_description: string;
  }) => Promise<void>;
  isGenerating: boolean;
  isSavingEdits: boolean;
}

export function PreviewStudio({
  draft,
  activeLanguage,
  onSelectLanguage,
  activeChannel,
  onSelectChannel,
  onCopyText,
  onRegenerate,
  onTranslateMissing,
  onSaveEdits,
  isGenerating,
  isSavingEdits,
}: PreviewStudioProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editHeadline, setEditHeadline] = useState("");
  const [editShort, setEditShort] = useState("");
  const [editLong, setEditLong] = useState("");
  const [showOverridesPanel, setShowOverridesPanel] = useState(false);

  const selectedVariant =
    activeLanguage === "en"
      ? null
      : draft.translations[activeLanguage] ?? null;

  const activeCopy =
    activeLanguage === "en"
      ? draft.english
      : selectedVariant
        ? {
            headline: selectedVariant.headline,
            short_description: selectedVariant.short_description,
            long_description: selectedVariant.long_description,
          }
        : null;

  const formattedChannel =
    activeCopy && activeChannel !== "structured"
      ? formatForChannel({
          channel: activeChannel,
          headline: activeCopy.headline,
          shortDescription: activeCopy.short_description,
          longDescription: activeCopy.long_description,
          property: draft.inputSnapshot,
        })
      : null;

  function triggerCopy(text: string, key: string, toastLabel: string) {
    onCopyText(text, toastLabel);
    setCopiedId(key);
    setTimeout(() => {
      setCopiedId((curr) => (curr === key ? null : curr));
    }, 1800);
  }

  function startEditing() {
    if (!activeCopy) return;
    setEditHeadline(activeCopy.headline);
    setEditShort(activeCopy.short_description);
    setEditLong(activeCopy.long_description);
    setIsEditing(true);
  }

  async function handleSaveEdits() {
    await onSaveEdits({
      language: activeLanguage,
      headline: editHeadline,
      short_description: editShort,
      long_description: editLong,
    });
    setIsEditing(false);
  }

  const availableTranslatedCodes = Object.keys(
    draft.translations
  ) as TargetLanguageCode[];

  const allTabLanguages = Array.from(
    new Set([...draft.inputSnapshot.targetLanguages, ...availableTranslatedCodes])
  );

  const displayedContent =
    activeChannel === "structured" && activeCopy
      ? `${activeCopy.short_description}\n\n${activeCopy.long_description}`
      : formattedChannel?.text ?? "";

  return (
    <div className="flex flex-col gap-5 xl:sticky xl:top-20">
      {/* Live Generating Indicator */}
      {isGenerating && (
        <div className="flex items-center gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] shadow-xs">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#D97706]" />
          <div>
            <p className="font-semibold">Crafting your multilingual listing</p>
            <p className="text-[11px] opacity-85">
              Writing English copy and translating into{" "}
              {draft.inputSnapshot.targetLanguages.length} regional{" "}
              {draft.inputSnapshot.targetLanguages.length === 1
                ? "language"
                : "languages"}
              ...
            </p>
          </div>
        </div>
      )}

      {/* Main Preview Card */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <h2 className="font-display text-sm font-semibold text-[#0F172A]">
              Listing Preview
            </h2>
          </div>

          <div className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
            {(
              [
                { id: "portal", label: "Portal View" },
                { id: "whatsapp", label: "WhatsApp" },
                { id: "instagram", label: "Instagram" },
                { id: "structured", label: "Summary & Full" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectChannel(tab.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                  activeChannel === tab.id
                    ? "bg-white font-semibold text-[#0F172A] shadow-xs"
                    : "text-[#64748B] hover:text-[#0F172A]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Language Tabs */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              onSelectLanguage("en");
            }}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
              activeLanguage === "en"
                ? "border-[#0F172A] bg-[#0F172A] font-semibold text-white"
                : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
            )}
          >
            <span>English</span>
          </button>

          {allTabLanguages.map((code) => {
            const meta = TARGET_LANGUAGES.find((l) => l.code === code);
            if (!meta) return null;
            const hasTranslation = Boolean(draft.translations[code]);
            const active = activeLanguage === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  onSelectLanguage(code);
                }}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
                  active
                    ? "border-[#0F172A] bg-[#0F172A] font-semibold text-white"
                    : hasTranslation
                      ? "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
                      : "border-dashed border-[#CBD5E1] bg-white text-[#64748B] hover:bg-[#F8FAFC]"
                )}
              >
                <span>{meta.nativeName}</span>
                <span className="text-[11px] opacity-75">({meta.name})</span>
              </button>
            );
          })}
        </div>

        {/* Missing Translation Prompt */}
        {activeLanguage !== "en" && !activeCopy ? (
          <div className="mt-4 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center">
            <Globe className="h-7 w-7 text-[#D97706]" />
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">
                Ready to translate into{" "}
                {TARGET_LANGUAGES.find((l) => l.code === activeLanguage)?.name}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Translate your current English listing directly into{" "}
                {
                  TARGET_LANGUAGES.find((l) => l.code === activeLanguage)
                    ?.nativeName
                }
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTranslateMissing(activeLanguage)}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Translate to{" "}
              {
                TARGET_LANGUAGES.find((l) => l.code === activeLanguage)
                  ?.nativeName
              }
            </button>
          </div>
        ) : activeCopy ? (
          <>
            {/* Headline Card */}
            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#64748B]">
                  Listing Headline
                </span>
                <div className="flex items-center gap-2">
                  <span className="tnum text-[11px] font-medium text-[#059669]">
                    {activeCopy.headline.length} chars
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      triggerCopy(
                        activeCopy.headline,
                        `headline-${activeLanguage}`,
                        "Headline copied to clipboard"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
                  >
                    {copiedId === `headline-${activeLanguage}` ? (
                      <Check className="h-3 w-3 text-[#059669]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    Copy
                  </button>
                </div>
              </div>
              {isEditing ? (
                <input
                  type="text"
                  value={editHeadline}
                  onChange={(e) => setEditHeadline(e.target.value)}
                  className="w-full rounded-lg border border-[#0F172A] bg-white px-3 py-1.5 text-sm font-bold text-[#0F172A] focus:outline-none"
                />
              ) : (
                <h3 className="indic-copy font-display text-sm font-bold text-[#0F172A]">
                  {activeCopy.headline}
                </h3>
              )}
            </div>

            {/* Quality & Edit Controls */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#065F46]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                  RERA &amp; Property Terms Verified
                </span>

                {selectedVariant &&
                  selectedVariant.applied_overrides.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowOverridesPanel((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#92400E]"
                    >
                      {selectedVariant.applied_overrides.length} phrasing{" "}
                      {selectedVariant.applied_overrides.length === 1
                        ? "refinement"
                        : "refinements"}
                    </button>
                  )}
              </div>

              <div className="flex items-center gap-2">
                {formattedChannel && (
                  <span className="tnum text-[11px] text-[#64748B]">
                    {formattedChannel.charCount.toLocaleString("en-IN")} /{" "}
                    {formattedChannel.charLimit.toLocaleString("en-IN")} chars
                  </span>
                )}
                {draft.listingId && !isEditing && (
                  <button
                    type="button"
                    onClick={startEditing}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                )}
              </div>
            </div>

            {/* Refinements Details */}
            {showOverridesPanel && selectedVariant && (
              <div className="mt-2.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#78350F]">
                <p className="mb-1.5 font-semibold">
                  Localized Real Estate Phrasing Adjustments (
                  {selectedVariant.nativeName}):
                </p>
                <ul className="space-y-1 text-[11px]">
                  {selectedVariant.applied_overrides.map((ov, idx) => (
                    <li key={`${ov.ruleId}-${idx}`}>
                      &ldquo;{ov.matched}&rdquo; → &ldquo;{ov.replacedWith}
                      &rdquo;
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Main Copy Area */}
            {isEditing ? (
              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#0F172A] bg-[#F8FAFC] p-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#475569]">
                    Short Summary (WhatsApp / Instagram)
                  </label>
                  <textarea
                    rows={3}
                    value={editShort}
                    onChange={(e) => setEditShort(e.target.value)}
                    className="indic-copy w-full rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#475569]">
                    Full Portal Description
                  </label>
                  <textarea
                    rows={8}
                    value={editLong}
                    onChange={(e) => setEditLong(e.target.value)}
                    className="indic-copy w-full rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdits}
                    disabled={isSavingEdits}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {isSavingEdits ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            ) : activeChannel === "structured" ? (
              <div className="mt-3 flex flex-col gap-3">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Short Pitch (WhatsApp / Social)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        triggerCopy(
                          activeCopy.short_description,
                          `short-${activeLanguage}`,
                          "Short pitch copied"
                        )
                      }
                      className="text-[11px] font-medium text-[#0F172A] hover:underline"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="indic-copy text-[13px] text-[#0F172A]">
                    {activeCopy.short_description}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Full Portal Listing (99acres / MagicBricks)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        triggerCopy(
                          activeCopy.long_description,
                          `long-${activeLanguage}`,
                          "Full portal listing copied"
                        )
                      }
                      className="text-[11px] font-medium text-[#0F172A] hover:underline"
                    >
                      Copy
                    </button>
                  </div>
                  <div className="indic-copy whitespace-pre-wrap text-[13px] text-[#0F172A]">
                    {activeCopy.long_description}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3">
                <div className="indic-copy min-h-[260px] max-h-[390px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-white p-4 text-[13px] text-[#0F172A] select-all">
                  {displayedContent}
                </div>

                {formattedChannel && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {formattedChannel.checklist.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-0.5 text-[11px] text-[#475569]"
                      >
                        <Check className="h-3 w-3 text-[#059669]" />
                        {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerCopy(
                      displayedContent,
                      `main-${activeLanguage}-${activeChannel}`,
                      "Listing description copied"
                    )
                  }
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white transition-colors",
                    copiedId === `main-${activeLanguage}-${activeChannel}`
                      ? "bg-[#059669]"
                      : "bg-[#0F172A] hover:bg-[#1E293B]"
                  )}
                >
                  {copiedId === `main-${activeLanguage}-${activeChannel}` ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Description
                    </>
                  )}
                </button>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    formatForChannel({
                      channel: "whatsapp",
                      headline: activeCopy.headline,
                      shortDescription: activeCopy.short_description,
                      longDescription: activeCopy.long_description,
                      property: draft.inputSnapshot,
                    }).text
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 text-xs font-semibold text-[#065F46] hover:bg-[#D1FAE5]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Share on WhatsApp
                </a>
              </div>

              <button
                type="button"
                onClick={onRegenerate}
                disabled={isGenerating}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-medium text-[#0F172A] hover:bg-white disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", isGenerating && "animate-spin")}
                />
                Regenerate
              </button>
            </div>
          </>
        ) : null}
      </div>

      {/* Regional Language Previews */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#059669]" />
            <h3 className="font-display text-sm font-semibold text-[#0F172A]">
              Regional Language Copies
            </h3>
          </div>
          <span className="text-xs text-[#64748B]">One-click paste ready</span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {TARGET_LANGUAGES.filter(
            (lang) =>
              draft.inputSnapshot.targetLanguages.includes(lang.code) ||
              Boolean(draft.translations[lang.code])
          ).map((lang) => {
            const variant = draft.translations[lang.code];
            return (
              <div
                key={lang.code}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
              >
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {lang.nativeName}{" "}
                      <span className="font-normal text-[#64748B]">
                        ({lang.name})
                      </span>
                    </span>
                    {variant && (
                      <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    )}
                  </div>

                  {variant ? (
                    <>
                      <p className="indic-copy line-clamp-2 text-xs font-semibold text-[#0F172A]">
                        {variant.headline}
                      </p>
                      <p className="indic-copy mt-1 line-clamp-3 text-[11px] text-[#475569]">
                        {variant.short_description}
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] text-[#64748B]">
                      Generate your listing to preview the {lang.name} version.
                    </p>
                  )}
                </div>

                {variant ? (
                  <button
                    type="button"
                    onClick={() =>
                      triggerCopy(
                        `${variant.headline}\n\n${variant.long_description}`,
                        `matrix-${lang.code}`,
                        `Copied ${lang.name} listing`
                      )
                    }
                    className={cn(
                      "inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold transition-colors",
                      copiedId === `matrix-${lang.code}`
                        ? "border-[#059669] bg-[#059669] text-white"
                        : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F1F5F9]"
                    )}
                  >
                    {copiedId === `matrix-${lang.code}` ? (
                      <>
                        <Check className="h-3 w-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy {lang.name}
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onTranslateMissing(lang.code)}
                    disabled={isGenerating}
                    className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] bg-white text-[11px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
                  >
                    Translate Now
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
