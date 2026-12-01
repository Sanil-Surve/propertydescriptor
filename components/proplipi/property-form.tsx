"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BHK_OPTIONS,
  BUILDING_AGE_OPTIONS,
  CHANNEL_OPTIONS,
  DEFAULT_AMENITIES,
  FURNISHING_OPTIONS,
  POSSESSION_OPTIONS,
  PROPERTY_TYPES,
  TARGET_LANGUAGES,
  TONE_OPTIONS,
  type ChannelId,
  type PropertyInput,
  type TargetLanguageCode,
} from "@/lib/types";
import { computePricePerSqft } from "./types";

interface PropertyFormProps {
  value: PropertyInput;
  onChange: (next: PropertyInput) => void;
  onSubmit: () => void;
  isGenerating: boolean;
}

function FormSection({
  step,
  title,
  subtitle,
  badge,
  children,
}: {
  step: string;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F1F5F9] font-mono text-[11px] font-semibold text-[#475569]">
              {step}
            </span>
            <h2 className="font-display text-sm font-semibold text-[#0F172A]">
              {title}
            </h2>
          </div>
          {subtitle && (
            <p className="mt-1 pl-7 text-xs text-[#64748B]">{subtitle}</p>
          )}
        </div>
        {badge}
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

export function PropertyForm({
  value,
  onChange,
  onSubmit,
  isGenerating,
}: PropertyFormProps) {
  const [landmarkDraft, setLandmarkDraft] = useState("");
  const [amenityDraft, setAmenityDraft] = useState("");
  const [showBrokerDrawer, setShowBrokerDrawer] = useState(false);

  const perSqftLabel = computePricePerSqft(
    value.askingPrice,
    value.carpetAreaSqft
  );

  function updateField<K extends keyof PropertyInput>(
    field: K,
    nextVal: PropertyInput[K]
  ) {
    onChange({ ...value, [field]: nextVal });
  }

  function addLandmark() {
    const trimmed = landmarkDraft.trim();
    if (!trimmed) return;
    if (!value.landmarks.includes(trimmed)) {
      updateField("landmarks", [...value.landmarks, trimmed]);
    }
    setLandmarkDraft("");
  }

  function removeLandmark(tag: string) {
    updateField(
      "landmarks",
      value.landmarks.filter((item) => item !== tag)
    );
  }

  function toggleAmenity(item: string) {
    const exists = value.amenities.includes(item);
    updateField(
      "amenities",
      exists
        ? value.amenities.filter((a) => a !== item)
        : [...value.amenities, item]
    );
  }

  function addCustomAmenity() {
    const trimmed = amenityDraft.trim();
    if (!trimmed) return;
    if (!value.amenities.includes(trimmed)) {
      updateField("amenities", [...value.amenities, trimmed]);
    }
    setAmenityDraft("");
  }

  function toggleLanguage(code: TargetLanguageCode) {
    const exists = value.targetLanguages.includes(code);
    if (exists && value.targetLanguages.length === 1) return;
    updateField(
      "targetLanguages",
      exists
        ? value.targetLanguages.filter((l) => l !== code)
        : [...value.targetLanguages, code]
    );
  }

  function toggleChannel(channel: ChannelId) {
    const exists = value.targetChannels.includes(channel);
    if (exists && value.targetChannels.length === 1) return;
    updateField(
      "targetChannels",
      exists
        ? value.targetChannels.filter((c) => c !== channel)
        : [...value.targetChannels, channel]
    );
  }

  const allAmenityOptions = Array.from(
    new Set([...DEFAULT_AMENITIES, ...value.amenities])
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-5"
    >
      {/* 1. Property Overview */}
      <FormSection
        step="1"
        title="Property Overview"
        subtitle="Configuration, carpet area, and typology"
        badge={
          value.refCode ? (
            <span className="rounded-md bg-[#F8FAFC] px-2 py-1 font-mono text-[11px] text-[#64748B] border border-[#E2E8F0]">
              {value.refCode}
            </span>
          ) : null
        }
      >
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-[#475569]">
            Configuration (BHK)
          </label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {BHK_OPTIONS.map((bhk) => {
              const active = value.bhk === bhk;
              return (
                <button
                  key={bhk}
                  type="button"
                  onClick={() => updateField("bhk", bhk)}
                  className={cn(
                    "h-9 rounded-lg border text-xs font-medium transition-all",
                    active
                      ? "border-[#0F172A] bg-[#0F172A] font-semibold text-white shadow-xs"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#CBD5E1] hover:bg-white"
                  )}
                >
                  {bhk}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="carpet-area-input"
              className="flex items-center justify-between text-xs font-medium text-[#475569]"
            >
              <span>Carpet Area</span>
              <span className="text-[11px] font-medium text-[#059669]">
                RERA Certified
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                id="carpet-area-input"
                type="number"
                min={100}
                max={50000}
                required
                value={value.carpetAreaSqft || ""}
                onChange={(e) =>
                  updateField("carpetAreaSqft", Number(e.target.value) || 0)
                }
                className="tnum h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-3.5 pr-14 text-sm font-semibold text-[#0F172A] transition-colors focus:border-[#0F172A] focus:outline-none"
              />
              <span className="absolute right-3.5 text-xs font-medium text-[#64748B]">
                sq.ft
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="builtup-area-input"
              className="text-xs font-medium text-[#475569]"
            >
              Super Built-up Area{" "}
              <span className="font-normal text-[#94A3B8]">(Optional)</span>
            </label>
            <div className="relative flex items-center">
              <input
                id="builtup-area-input"
                type="number"
                min={100}
                max={60000}
                value={value.builtupAreaSqft ?? ""}
                onChange={(e) =>
                  updateField(
                    "builtupAreaSqft",
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                placeholder="e.g. 1050"
                className="tnum h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-3.5 pr-14 text-sm font-medium text-[#0F172A] transition-colors focus:border-[#0F172A] focus:outline-none"
              />
              <span className="absolute right-3.5 text-xs font-medium text-[#64748B]">
                sq.ft
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-[#475569]">
            Property Type
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PROPERTY_TYPES.map((type) => {
              const active = value.propertyType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => updateField("propertyType", type)}
                  className={cn(
                    "h-9 rounded-lg border px-2.5 text-xs font-medium transition-all",
                    active
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
                  )}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>
      </FormSection>

      {/* 2. Location & Landmarks */}
      <FormSection
        step="2"
        title="Location & Landmarks"
        subtitle="Locality, project name, and nearby transit or schools"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="locality-input"
              className="text-xs font-medium text-[#475569]"
            >
              Locality &amp; City
            </label>
            <input
              id="locality-input"
              type="text"
              required
              value={value.locality}
              onChange={(e) => updateField("locality", e.target.value)}
              placeholder="e.g. Kandivali East, Mumbai"
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#0F172A] transition-colors focus:border-[#0F172A] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="society-input"
              className="text-xs font-medium text-[#475569]"
            >
              Society / Project Name
            </label>
            <input
              id="society-input"
              type="text"
              value={value.societyName}
              onChange={(e) => updateField("societyName", e.target.value)}
              placeholder="e.g. Kalpataru Vistas (Wing C)"
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#0F172A] transition-colors focus:border-[#0F172A] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-[#475569]">
            Nearby Landmarks
          </label>
          <div className="flex flex-wrap gap-1.5">
            {value.landmarks.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#0F172A]"
              >
                <Check className="h-3 w-3 text-[#059669]" />
                {tag}
                <button
                  type="button"
                  onClick={() => removeLandmark(tag)}
                  aria-label={`Remove ${tag}`}
                  className="rounded-full p-0.5 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={landmarkDraft}
              onChange={(e) => setLandmarkDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLandmark();
                }
              }}
              placeholder="Add landmark (e.g. Metro Station 300m, City Mall)"
              className="h-9 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
            />
            <button
              type="button"
              onClick={addLandmark}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      </FormSection>

      {/* 3. Floor, Facing & Possession */}
      <FormSection
        step="3"
        title="Floor, Facing & Possession"
        badge={
          <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#065F46]">
            {value.facing || "Vastu Ready"}
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="floor-input"
              className="text-xs font-medium text-[#475569]"
            >
              Floor Level
            </label>
            <input
              id="floor-input"
              type="text"
              value={value.floorLevel}
              onChange={(e) => updateField("floorLevel", e.target.value)}
              placeholder="e.g. 14th of 28 Floors"
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="facing-select"
              className="text-xs font-medium text-[#475569]"
            >
              Facing / Direction
            </label>
            <select
              id="facing-select"
              value={value.facing}
              onChange={(e) => updateField("facing", e.target.value)}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
            >
              <option value="East Facing">East Facing (Vastu)</option>
              <option value="North Facing">North Facing</option>
              <option value="North-East Facing">North-East Facing</option>
              <option value="West Facing">West Facing</option>
              <option value="South-East Facing">South-East Facing</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="view-input"
              className="text-xs font-medium text-[#475569]"
            >
              Balcony / View
            </label>
            <input
              id="view-input"
              type="text"
              value={value.balconyView}
              onChange={(e) => updateField("balconyView", e.target.value)}
              placeholder="e.g. Open Garden View"
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-[#475569]">
              Building Age
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {BUILDING_AGE_OPTIONS.map((age) => {
                const active = value.buildingAge === age;
                return (
                  <button
                    key={age}
                    type="button"
                    onClick={() => updateField("buildingAge", age)}
                    className={cn(
                      "h-8 rounded-lg border px-2 text-xs font-medium transition-colors",
                      active
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
                    )}
                  >
                    {age}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-[#475569]">
              Possession Status
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {POSSESSION_OPTIONS.map((status) => {
                const active = value.possessionStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateField("possessionStatus", status)}
                    className={cn(
                      "h-8 rounded-lg border px-2 text-xs font-medium transition-colors",
                      active
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
                    )}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </FormSection>

      {/* 4. Pricing & Furnishing */}
      <FormSection
        step="4"
        title="Pricing & Furnishing"
        badge={
          perSqftLabel ? (
            <span className="tnum rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#059669]">
              {perSqftLabel}
            </span>
          ) : null
        }
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="asking-price-input"
              className="text-xs font-medium text-[#475569]"
            >
              Asking Price / Rent
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm font-semibold text-[#0F172A]">
                ₹
              </span>
              <input
                id="asking-price-input"
                type="text"
                required
                value={value.askingPrice}
                onChange={(e) => updateField("askingPrice", e.target.value)}
                placeholder="1.85 Cr or 45,000/mo"
                className="tnum h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-7 pr-3 text-sm font-bold text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pricing-modality-select"
              className="text-xs font-medium text-[#475569]"
            >
              Pricing Terms
            </label>
            <select
              id="pricing-modality-select"
              value={value.pricingModality}
              onChange={(e) => updateField("pricingModality", e.target.value)}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
            >
              <option value="All-Inclusive (Tax + Reg)">
                All-Inclusive (Tax + Reg)
              </option>
              <option value="Basic Cost + Extras">Basic Cost + Extras</option>
              <option value="Slightly Negotiable">Slightly Negotiable</option>
              <option value="Price on Request">Price on Request</option>
              <option value="Monthly Rent (1 Lakh Deposit)">
                Monthly Rent + Deposit
              </option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="maintenance-input"
              className="text-xs font-medium text-[#475569]"
            >
              Monthly Maintenance
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm text-[#64748B]">₹</span>
              <input
                id="maintenance-input"
                type="text"
                value={value.maintenanceMonthly}
                onChange={(e) =>
                  updateField("maintenanceMonthly", e.target.value)
                }
                placeholder="5,200 / month"
                className="tnum h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-7 pr-3 text-sm text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-[#475569]">
            Furnishing Status
          </label>
          <div className="grid grid-cols-3 gap-2">
            {FURNISHING_OPTIONS.map((furnish) => {
              const active = value.furnishingStatus === furnish;
              return (
                <button
                  key={furnish}
                  type="button"
                  onClick={() => updateField("furnishingStatus", furnish)}
                  className={cn(
                    "flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-all",
                    active
                      ? "border-[#0F172A] bg-[#0F172A] font-semibold text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
                  )}
                >
                  {active && <Check className="h-3.5 w-3.5 text-[#10B981]" />}
                  {furnish}
                </button>
              );
            })}
          </div>
        </div>
      </FormSection>

      {/* 5. Amenities */}
      <FormSection
        step="5"
        title="Amenities & Highlights"
        badge={
          <span className="text-xs font-medium text-[#64748B]">
            {value.amenities.length} selected
          </span>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {allAmenityOptions.map((item) => {
            const selected = value.amenities.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleAmenity(item)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-medium transition-all",
                  selected
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-white"
                )}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    selected
                      ? "border-[#059669] bg-[#059669] text-white"
                      : "border-[#CBD5E1] bg-white"
                  )}
                >
                  {selected && <Check className="h-3 w-3" />}
                </span>
                <span className="leading-tight">{item}</span>
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={amenityDraft}
            onChange={(e) => setAmenityDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomAmenity();
              }
            }}
            placeholder="Add custom amenity (e.g. Concierge Desk, Jogging Track)"
            className="h-9 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
          />
          <button
            type="button"
            onClick={addCustomAmenity}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </FormSection>

      {/* 6. Style, Languages & Broker Signature */}
      <FormSection
        step="6"
        title="Tone, Languages & Channels"
        subtitle="Select your writing style and regional languages"
      >
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-[#475569]">
            Listing Tone
          </label>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {TONE_OPTIONS.map((tone) => {
              const active = value.tone === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => updateField("tone", tone.id)}
                  title={tone.hint}
                  className={cn(
                    "h-9 rounded-lg border px-2 text-xs font-medium transition-all",
                    active
                      ? "border-[#0F172A] bg-[#0F172A] font-semibold text-white"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
                  )}
                >
                  {tone.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#475569]">
              Target Languages
            </label>
            <span className="text-[11px] font-medium text-[#B45309]">
              English + {value.targetLanguages.length} regional
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] px-3 py-2 text-xs font-semibold text-[#0F172A]">
              <span>English (Master)</span>
              <Check className="h-3.5 w-3.5 text-[#059669]" />
            </div>
            {TARGET_LANGUAGES.map((lang) => {
              const selected = value.targetLanguages.includes(lang.code);
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => toggleLanguage(lang.code)}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                    selected
                      ? "border-[#F59E0B] bg-[#FFFBEB] font-semibold text-[#78350F]"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                  )}
                >
                  <span>
                    {lang.nativeName} ({lang.name})
                  </span>
                  {selected ? (
                    <Check className="h-3.5 w-3.5 text-[#D97706]" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 text-[#94A3B8]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-[#475569]">
            Target Channels
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {CHANNEL_OPTIONS.map((ch) => {
              const checked = value.targetChannels.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => toggleChannel(ch.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-medium transition-all",
                    checked
                      ? "border-[#CBD5E1] bg-[#F1F5F9] text-[#0F172A]"
                      : "border-[#E2E8F0] bg-white text-[#64748B]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                      checked
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#CBD5E1] bg-white"
                    )}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <span>{ch.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferences & Broker Signature */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                updateField("applyTermShield", !value.applyTermShield)
              }
              className="flex items-center gap-2 text-xs font-medium text-[#0F172A]"
            >
              <ShieldCheck
                className={cn(
                  "h-4 w-4",
                  value.applyTermShield ? "text-[#059669]" : "text-[#94A3B8]"
                )}
              />
              <span>
                Preserve real estate terms (BHK, RERA, sq.ft):{" "}
                <strong className="font-semibold">
                  {value.applyTermShield ? "On" : "Off"}
                </strong>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowBrokerDrawer((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
            >
              Broker &amp; RERA Details
              {showBrokerDrawer ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {showBrokerDrawer && (
            <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#E2E8F0] pt-3 sm:grid-cols-2">
              <input
                type="text"
                value={value.brokerName}
                onChange={(e) => updateField("brokerName", e.target.value)}
                placeholder="Broker Name"
                className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A]"
              />
              <input
                type="text"
                value={value.agencyName}
                onChange={(e) => updateField("agencyName", e.target.value)}
                placeholder="Agency Name"
                className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A]"
              />
              <input
                type="text"
                value={value.brokerPhone}
                onChange={(e) => updateField("brokerPhone", e.target.value)}
                placeholder="Phone / WhatsApp"
                className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A]"
              />
              <input
                type="text"
                value={value.brokerReraId}
                onChange={(e) => updateField("brokerReraId", e.target.value)}
                placeholder="MahaRERA / RERA ID"
                className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 font-mono text-xs text-[#0F172A]"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isGenerating}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#1E293B] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          <Sparkles
            className={cn("h-4 w-4", isGenerating && "animate-spin")}
          />
          <span>
            {isGenerating
              ? "Writing English & Regional Copy..."
              : "Generate Listing Copy"}
          </span>
          <span className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] sm:inline">
            ⌘↵
          </span>
        </button>
      </FormSection>
    </form>
  );
}
