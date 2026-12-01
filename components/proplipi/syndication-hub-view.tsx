"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Info } from "lucide-react";
import { formatForChannel } from "@/lib/channel-formatters";
import { TARGET_LANGUAGES, type TargetLanguageCode } from "@/lib/types";
import type { ActiveDraftOutput } from "./types";

interface SyndicationHubViewProps {
  draft: ActiveDraftOutput;
  onCopyText: (text: string, label: string) => void;
}

export function SyndicationHubView({
  draft,
  onCopyText,
}: SyndicationHubViewProps) {
  const [selectedLang, setSelectedLang] = useState<"en" | TargetLanguageCode>(
    "en"
  );

  const variant =
    selectedLang === "en" ? null : draft.translations[selectedLang] ?? null;

  const copySource =
    selectedLang === "en"
      ? draft.english
      : variant
        ? {
            headline: variant.headline,
            short_description: variant.short_description,
            long_description: variant.long_description,
          }
        : draft.english;

  const portal = formatForChannel({
    channel: "portal",
    headline: copySource.headline,
    shortDescription: copySource.short_description,
    longDescription: copySource.long_description,
    property: draft.inputSnapshot,
  });

  const whatsapp = formatForChannel({
    channel: "whatsapp",
    headline: copySource.headline,
    shortDescription: copySource.short_description,
    longDescription: copySource.long_description,
    property: draft.inputSnapshot,
  });

  const instagram = formatForChannel({
    channel: "instagram",
    headline: copySource.headline,
    shortDescription: copySource.short_description,
    longDescription: copySource.long_description,
    property: draft.inputSnapshot,
  });

  const cards = [
    {
      title: "99acres & MagicBricks",
      subtitle: "Detailed portal listing with RERA & amenity specifications",
      badge: "Paste Ready",
      output: portal,
    },
    {
      title: "WhatsApp Broadcast",
      subtitle: "Crisp mobile summary with bold pricing & direct inquiry",
      badge: "One-Click Send",
      output: whatsapp,
    },
    {
      title: "Instagram Caption",
      subtitle: "Lifestyle hook, property highlights & localized hashtags",
      badge: "Social Ready",
      output: instagram,
    },
  ];

  const availableLangs = Object.keys(
    draft.translations
  ) as TargetLanguageCode[];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Share &amp; Channel Previews
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Ready-to-paste copy tailored for{" "}
            <strong className="text-[#0F172A]">
              {draft.inputSnapshot.bhk} · {draft.inputSnapshot.locality}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedLang("en")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              selectedLang === "en"
                ? "border-[#0F172A] bg-[#0F172A] text-white"
                : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]"
            }`}
          >
            English
          </button>
          {availableLangs.map((code) => {
            const meta = TARGET_LANGUAGES.find((l) => l.code === code);
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedLang(code)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  selectedLang === code
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]"
                }`}
              >
                {meta?.nativeName ?? code}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs text-[#475569]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" />
        <span>
          Copy directly into 99acres or MagicBricks when publishing your listing,
          or launch WhatsApp Broadcast in one click.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.title}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    {card.title}
                  </h3>
                  <p className="text-[11px] text-[#64748B]">{card.subtitle}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-semibold text-[#065F46]">
                  {card.badge}
                </span>
              </div>

              <div className="indic-copy max-h-[340px] min-h-[240px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#0F172A] select-all">
                {card.output.text}
              </div>

              <div className="space-y-1">
                {card.output.checklist.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-1.5 text-[11px] text-[#475569]"
                  >
                    <Check className="h-3 w-3 text-[#059669]" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3.5">
              <span className="tnum text-[11px] text-[#64748B]">
                {card.output.charCount} / {card.output.charLimit} chars
              </span>

              <div className="flex items-center gap-2">
                {card.output.whatsappUrl && (
                  <a
                    href={card.output.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 text-xs font-semibold text-[#065F46] hover:bg-[#D1FAE5]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Send
                  </a>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(card.output.text, `Copied ${card.title}`)
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0F172A] px-3 text-xs font-semibold text-white hover:bg-[#1E293B]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
