"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  Languages,
  Menu,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { listingToPropertyInput } from "@/lib/channel-formatters";
import {
  SAMPLE_PRESETS,
  TARGET_LANGUAGES,
  type ChannelId,
  type PipelineComparisonRecord,
  type PropertyInput,
  type SavedListingRecord,
  type TargetLanguageCode,
} from "@/lib/types";
import { PreviewStudio } from "./preview-studio";
import { PropertyForm } from "./property-form";
import { QaLabView } from "./qa-lab-view";
import { SavedListingsView } from "./saved-listings-view";
import { SyndicationHubView } from "./syndication-hub-view";
import type {
  ActiveDraftOutput,
  WorkspaceInitialData,
  WorkspaceModule,
} from "./types";

function makeInitialDraft(
  listings: SavedListingRecord[],
  presetInput: PropertyInput
): ActiveDraftOutput {
  if (listings[0]) {
    const latest = listings[0];
    return {
      listingId: latest.id,
      propertyId: latest.property_id,
      version: latest.version,
      shortlinkSlug: latest.shortlink_slug,
      english: {
        headline: latest.english_headline,
        short_description: latest.english_short_description,
        long_description: latest.english_long_description,
      },
      translations: latest.translations ?? {},
      inputSnapshot: listingToPropertyInput(latest),
      updatedAt: latest.updated_at,
    };
  }

  return {
    english: {
      headline:
        "Ready-to-Move 2 BHK (785 sq.ft carpet area) in Kalpataru Vistas, Kandivali East — Near Metro Line 7",
      short_description:
        "2 BHK with 785 sq.ft carpet area on the 14th floor in Kalpataru Vistas, Kandivali East, Mumbai. Near Metro Line 7 & Western Express Highway. Semi-furnished with lift, covered parking, and gym at ₹1.85 Cr. Book a site visit today!",
      long_description:
        "Discover a spacious 2 BHK apartment in Kandivali East, Mumbai, offering 785 sq.ft RERA carpet area (1,050 sq.ft built-up) on the 14th floor of Kalpataru Vistas (Wing C). Thoughtfully East facing with an unblocked National Park and garden balcony view, this ready to move semi-furnished residence blends natural light with everyday convenience.\n\nPositioned near Metro Line 7 Station (350m) and just 5 minutes from Western Express Highway, the home offers quick access to Growel's 101 Mall and Cambridge School. Society amenities include high-speed lift access, 1 covered car parking space, clubhouse & gym, swimming pool, podium garden, EV charging station, 100% power backup, and 24/7 CCTV security.\n\nPriced at ₹1.85 Cr (All-Inclusive) with ₹5,200/month maintenance. Contact Rajesh Sharma (Sharma Realty, Mumbai) at +91 98201 44510 | RERA ID: A51800012894 to schedule a site visit.",
    },
    translations: {},
    inputSnapshot: presetInput,
  };
}

export function PropLipiWorkspace({
  initialData,
}: {
  initialData: WorkspaceInitialData;
}) {
  const [activeModule, setActiveModule] =
    useState<WorkspaceModule>("generator");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [listings, setListings] = useState<SavedListingRecord[]>(
    initialData.listings
  );
  const [comparisons, setComparisons] = useState<PipelineComparisonRecord[]>(
    initialData.comparisons
  );

  const defaultInput = initialData.listings[0]
    ? listingToPropertyInput(initialData.listings[0])
    : SAMPLE_PRESETS[0].input;

  const [formInput, setFormInput] = useState<PropertyInput>(defaultInput);
  const [draft, setDraft] = useState<ActiveDraftOutput>(() =>
    makeInitialDraft(initialData.listings, defaultInput)
  );

  const [activeLanguage, setActiveLanguage] = useState<
    "en" | TargetLanguageCode
  >("en");
  const [activeChannel, setActiveChannel] = useState<ChannelId | "structured">(
    "portal"
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingEdits, setIsSavingEdits] = useState(false);
  const [busyListingId, setBusyListingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const copyToClipboard = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        showToast("Clipboard unavailable — select text to copy.");
      }
    },
    [showToast]
  );

  const applySavedListingToStudio = useCallback(
    (saved: SavedListingRecord) => {
      const nextInput = listingToPropertyInput(saved);
      setFormInput(nextInput);
      setDraft({
        listingId: saved.id,
        propertyId: saved.property_id,
        version: saved.version,
        shortlinkSlug: saved.shortlink_slug,
        english: {
          headline: saved.english_headline,
          short_description: saved.english_short_description,
          long_description: saved.english_long_description,
        },
        translations: saved.translations ?? {},
        inputSnapshot: nextInput,
        updatedAt: saved.updated_at,
      });
    },
    []
  );

  const handleGenerate = useCallback(async () => {
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      const res = await fetch("/api/generate-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formInput,
          existingListingId: draft.listingId,
        }),
      });

      const data = (await res.json()) as {
        listing?: SavedListingRecord;
        error?: string;
      };

      if (!res.ok || !data.listing) {
        throw new Error(data.error || "Unable to generate listing copy");
      }

      const saved = data.listing;
      applySavedListingToStudio(saved);
      setListings((prev) => [
        saved,
        ...prev.filter((item) => item.id !== saved.id),
      ]);
      showToast(
        `Listing ready in English + ${Object.keys(saved.translations).length} regional languages`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to generate listing"
      );
    } finally {
      setIsGenerating(false);
    }
  }, [
    applySavedListingToStudio,
    draft.listingId,
    formInput,
    isGenerating,
    showToast,
  ]);

  // Keyboard shortcut Cmd+Enter / Ctrl+Enter on Create Listing
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        if (activeModule === "generator") {
          e.preventDefault();
          void handleGenerate();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModule, handleGenerate]);

  async function handleTranslateMissing(lang: TargetLanguageCode) {
    if (!draft.listingId) {
      await handleGenerate();
      return;
    }
    setIsGenerating(true);
    try {
      const res = await fetch(`/api/listings/${draft.listingId}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "translate_only",
          targetLanguages: [lang],
          applyTermShield: formInput.applyTermShield,
        }),
      });
      const data = (await res.json()) as {
        listing?: SavedListingRecord;
        error?: string;
      };
      if (!res.ok || !data.listing) {
        throw new Error(data.error || "Translation failed");
      }
      applySavedListingToStudio(data.listing);
      setListings((prev) =>
        prev.map((item) =>
          item.id === data.listing!.id ? data.listing! : item
        )
      );
      const langName =
        TARGET_LANGUAGES.find((l) => l.code === lang)?.name ?? lang;
      showToast(`${langName} copy added`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Translation failed");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSaveEdits(patch: {
    language: "en" | TargetLanguageCode;
    headline: string;
    short_description: string;
    long_description: string;
  }) {
    if (!draft.listingId) return;
    setIsSavingEdits(true);
    try {
      const payload =
        patch.language === "en"
          ? {
              english_headline: patch.headline,
              english_short_description: patch.short_description,
              english_long_description: patch.long_description,
            }
          : {
              translations: {
                [patch.language]: {
                  ...(draft.translations[patch.language] ?? {
                    languageCode: patch.language,
                    label:
                      TARGET_LANGUAGES.find((l) => l.code === patch.language)
                        ?.name ?? patch.language,
                    nativeName:
                      TARGET_LANGUAGES.find((l) => l.code === patch.language)
                        ?.nativeName ?? patch.language,
                    raw_headline: patch.headline,
                    raw_short_description: patch.short_description,
                    raw_long_description: patch.long_description,
                    applied_overrides: [],
                    model: "manual-edit",
                    latency_ms: 0,
                  }),
                  headline: patch.headline,
                  short_description: patch.short_description,
                  long_description: patch.long_description,
                },
              },
            };

      const res = await fetch(`/api/listings/${draft.listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        listing?: SavedListingRecord;
        error?: string;
      };
      if (!res.ok || !data.listing) {
        throw new Error(data.error || "Could not save edits");
      }
      applySavedListingToStudio(data.listing);
      setListings((prev) =>
        prev.map((item) =>
          item.id === data.listing!.id ? data.listing! : item
        )
      );
      showToast("Changes saved");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setIsSavingEdits(false);
    }
  }

  async function handleRegenerateFromCatalog(listingId: number) {
    setBusyListingId(listingId);
    try {
      const res = await fetch(`/api/listings/${listingId}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "full" }),
      });
      const data = (await res.json()) as {
        listing?: SavedListingRecord;
        error?: string;
      };
      if (!res.ok || !data.listing) {
        throw new Error(data.error || "Refresh failed");
      }
      setListings((prev) =>
        prev.map((item) =>
          item.id === data.listing!.id ? data.listing! : item
        )
      );
      if (draft.listingId === listingId) {
        applySavedListingToStudio(data.listing);
      }
      showToast("Listing copy refreshed");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Refresh failed");
    } finally {
      setBusyListingId(null);
    }
  }

  async function handleDeleteListing(listingId: number) {
    setBusyListingId(listingId);
    try {
      const res = await fetch(`/api/listings/${listingId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Delete failed");
      }
      setListings((prev) => prev.filter((item) => item.id !== listingId));
      if (draft.listingId === listingId) {
        setDraft((prev) => ({
          ...prev,
          listingId: undefined,
          version: undefined,
        }));
      }
      showToast("Property removed from saved list");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyListingId(null);
    }
  }

  function handleLoadPreset(presetId: string) {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setFormInput(preset.input);
    setDraft({
      english: makeInitialDraft([], preset.input).english,
      translations: {},
      inputSnapshot: preset.input,
    });
    setActiveLanguage("en");
    showToast(`Loaded "${preset.title}"`);
  }

  function handleExportDocument() {
    const sections = [
      `ENGLISH\n${draft.english.headline}\n\n${draft.english.short_description}\n\n${draft.english.long_description}`,
    ];
    for (const [, variant] of Object.entries(draft.translations)) {
      if (!variant) continue;
      sections.push(
        `${variant.label.toUpperCase()} (${variant.nativeName})\n${variant.headline}\n\n${variant.short_description}\n\n${variant.long_description}`
      );
    }
    const blob = new Blob([sections.join("\n\n---\n\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${draft.inputSnapshot.bhk.replace(/\s+/g, "-")}-${
      draft.inputSnapshot.locality.split(",")[0].replace(/\s+/g, "-") ||
      "listing"
    }.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded multilingual copy");
  }

  function handleCopyBundle() {
    const sections = [
      `=== ENGLISH ===\n${draft.english.headline}\n\n${draft.english.short_description}\n\n${draft.english.long_description}`,
    ];
    for (const [, variant] of Object.entries(draft.translations)) {
      if (!variant) continue;
      sections.push(
        `=== ${variant.label.toUpperCase()} ===\n${variant.headline}\n\n${variant.short_description}\n\n${variant.long_description}`
      );
    }
    void copyToClipboard(
      sections.join("\n\n----------------------------------------\n\n"),
      "Copied all languages to clipboard"
    );
  }

  const navItems: Array<{
    id: WorkspaceModule;
    label: string;
    icon: typeof Sparkles;
    badge?: string;
  }> = [
    { id: "generator", label: "Create Listing", icon: Sparkles },
    {
      id: "inventory",
      label: "Saved Listings",
      icon: Archive,
      badge: String(listings.length),
    },
    { id: "syndication", label: "Channels", icon: Share2 },
    { id: "quality", label: "Language Quality", icon: Languages },
  ];

  const isHealthy = initialData.health.status === "operational";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Clean Top Navigation Header */}
      <header className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A] text-white shadow-xs">
                <Building2 className="h-4.5 w-4.5" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base font-bold tracking-tight text-[#0F172A]">
                  PropLipi
                </span>
                <span className="text-[11px] text-[#64748B]">
                  Multilingual Property Studio
                </span>
              </div>
            </div>

            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => {
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveModule(item.id)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
                      active
                        ? "bg-[#0F172A] font-semibold text-white"
                        : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                    )}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span
                        className={cn(
                          "tnum rounded-full px-1.5 py-0.5 text-[10px]",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#F1F5F9] text-[#334155]"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden w-56 xl:block">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setActiveModule("inventory");
                }}
                placeholder="Search saved listings..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F172A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="hidden items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 sm:flex">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  isHealthy ? "bg-[#10B981]" : "bg-[#F59E0B]"
                )}
              />
              <span className="text-[11px] font-medium text-[#065F46]">
                {isHealthy ? "Studio Ready" : "Limited Mode"}
              </span>
            </div>

            <div className="hidden text-right lg:block">
              <div className="text-xs font-semibold text-[#0F172A]">
                {formInput.brokerName}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {formInput.agencyName}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle menu"
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#334155] hover:bg-[#F8FAFC] md:hidden"
            >
              {mobileNavOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileNavOpen && (
          <div className="border-t border-[#E2E8F0] bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium",
                      active
                        ? "bg-[#0F172A] font-semibold text-white"
                        : "text-[#475569] hover:bg-[#F8FAFC]"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge && <span>{item.badge}</span>}
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Clean Page Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              Property Description Generator
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Turn property details into ready-to-paste English, Hindi, Marathi,
              and regional listings.
            </p>
          </div>

          {activeModule === "generator" && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Load Sample Property"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    handleLoadPreset(e.target.value);
                    e.target.value = "";
                  }
                }}
                className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0F172A] shadow-xs focus:border-[#0F172A] focus:outline-none"
              >
                <option value="" disabled>
                  Try a Sample Property...
                </option>
                {SAMPLE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.cityBadge}: {preset.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportDocument}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0F172A] shadow-xs hover:bg-[#F8FAFC]"
              >
                <Download className="h-3.5 w-3.5 text-[#64748B]" />
                Download
              </button>

              <button
                type="button"
                onClick={() => {
                  setFormInput(SAMPLE_PRESETS[0].input);
                  setDraft(makeInitialDraft([], SAMPLE_PRESETS[0].input));
                  showToast("Started a fresh draft");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#475569] shadow-xs hover:text-[#0F172A]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          )}
        </div>

        {activeModule === "generator" && (
          <>
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
              <div className="xl:col-span-6">
                <PropertyForm
                  value={formInput}
                  onChange={setFormInput}
                  onSubmit={handleGenerate}
                  isGenerating={isGenerating}
                />
              </div>
              <div className="xl:col-span-6">
                <PreviewStudio
                  draft={draft}
                  activeLanguage={activeLanguage}
                  onSelectLanguage={setActiveLanguage}
                  activeChannel={activeChannel}
                  onSelectChannel={setActiveChannel}
                  onCopyText={copyToClipboard}
                  onRegenerate={handleGenerate}
                  onTranslateMissing={handleTranslateMissing}
                  onSaveEdits={handleSaveEdits}
                  isGenerating={isGenerating}
                  isSavingEdits={isSavingEdits}
                />
              </div>
            </div>

            {/* Clean Sticky Bottom Bar */}
            <div className="sticky bottom-3 z-30 mt-8">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white/95 px-5 py-3 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-2 text-xs text-[#475569]">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      draft.listingId ? "bg-[#10B981]" : "bg-[#94A3B8]"
                    )}
                  />
                  <span>
                    {draft.listingId
                      ? "Saved to your property catalog"
                      : "Click Generate Listing Copy to create and save all language variants"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportDocument}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Text
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyBundle}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#059669] px-4 text-xs font-semibold text-white hover:bg-[#047857]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy All Languages
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {activeModule === "inventory" && (
          <SavedListingsView
            listings={listings}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onLoadInStudio={(saved) => {
              applySavedListingToStudio(saved);
              setActiveModule("generator");
              showToast("Loaded property into editor");
            }}
            onRegenerateListing={handleRegenerateFromCatalog}
            onDeleteListing={handleDeleteListing}
            onCopyText={copyToClipboard}
            busyListingId={busyListingId}
          />
        )}

        {activeModule === "syndication" && (
          <SyndicationHubView draft={draft} onCopyText={copyToClipboard} />
        )}

        {activeModule === "quality" && (
          <QaLabView
            currentInput={formInput}
            comparisons={comparisons}
            onComparisonCreated={(record) =>
              setComparisons((prev) => [record, ...prev])
            }
            onComparisonVoted={(record) =>
              setComparisons((prev) =>
                prev.map((c) => (c.id === record.id ? record : c))
              )
            }
            onNotify={showToast}
          />
        )}
      </main>

      {/* Clean Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
