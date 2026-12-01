"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Copy,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  TARGET_LANGUAGES,
  type SavedListingRecord,
  type TargetLanguageCode,
} from "@/lib/types";

interface SavedListingsViewProps {
  listings: SavedListingRecord[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onLoadInStudio: (listing: SavedListingRecord) => void;
  onRegenerateListing: (listingId: number) => Promise<void>;
  onDeleteListing: (listingId: number) => Promise<void>;
  onCopyText: (text: string, label: string) => void;
  busyListingId: number | null;
}

export function SavedListingsView({
  listings,
  searchQuery,
  onSearchChange,
  onLoadInStudio,
  onRegenerateListing,
  onDeleteListing,
  onCopyText,
  busyListingId,
}: SavedListingsViewProps) {
  const [toneFilter, setToneFilter] = useState<string>("all");

  const filtered = listings.filter((item) => {
    if (toneFilter !== "all" && item.tone !== toneFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [
      item.locality,
      item.society_name,
      item.bhk,
      item.ref_code,
      item.broker_name,
      item.broker_rera_id,
      item.english_headline,
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Saved Properties
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Open any saved property in the editor to tweak copy, translate new
            languages, or refresh wording without re-entering details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search locality, BHK, RERA..."
              className="h-9 w-56 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#0F172A] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={toneFilter}
            onChange={(e) => setToneFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#334155]"
          >
            <option value="all">All Tones</option>
            <option value="premium">Premium Luxury</option>
            <option value="urgent">Urgent Deal</option>
            <option value="budget">Budget Value</option>
            <option value="rental">Rental Yield</option>
            <option value="family">Family Friendly</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-14 text-center">
          <p className="font-display text-sm font-semibold text-[#0F172A]">
            No saved properties found
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Generate a listing in Create Listing to automatically save English
            and regional copies here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => {
            const langCodes = Object.keys(
              item.translations ?? {}
            ) as TargetLanguageCode[];
            const isBusy = busyListingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#0F172A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                        {item.bhk}
                      </span>
                      <span className="tnum text-xs font-semibold text-[#059669]">
                        {item.carpet_area_sqft} sq.ft
                      </span>
                      <span className="tnum text-xs font-bold text-[#0F172A]">
                        ₹{item.asking_price}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#64748B]">
                      {item.possession_status}
                    </span>
                  </div>

                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    {item.english_headline}
                  </h3>

                  <p className="text-xs text-[#475569]">
                    {item.society_name ? `${item.society_name} · ` : ""}
                    {item.locality}
                  </p>

                  <p className="line-clamp-2 text-xs text-[#64748B]">
                    {item.english_short_description}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-0.5 text-[10px] font-semibold text-[#334155]">
                      English
                    </span>
                    {langCodes.map((code) => {
                      const meta = TARGET_LANGUAGES.find((l) => l.code === code);
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            const v = item.translations[code];
                            if (!v) return;
                            onCopyText(
                              `${v.headline}\n\n${v.long_description}`,
                              `Copied ${meta?.name ?? code} copy`
                            );
                          }}
                          title={`Click to copy ${meta?.name ?? code}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[10px] font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
                        >
                          <Copy className="h-2.5 w-2.5" />
                          {meta?.nativeName ?? code}
                        </button>
                      );
                    })}
                    <span className="ml-auto text-[11px] text-[#64748B]">
                      {item.broker_name}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3.5">
                  <button
                    type="button"
                    onClick={() => onLoadInStudio(item)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0F172A] px-3.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Open in Editor
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onCopyText(
                          `${item.english_headline}\n\n${item.english_long_description}`,
                          "Copied English copy"
                        )
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy English
                    </button>

                    <button
                      type="button"
                      onClick={() => onRegenerateListing(item.id)}
                      disabled={isBusy}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isBusy ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteListing(item.id)}
                      disabled={isBusy}
                      aria-label={`Delete listing ${item.id}`}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2 text-xs text-[#DC2626] hover:bg-[#FEE2E2] disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
