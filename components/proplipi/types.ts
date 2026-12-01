import type {
  BrokerRecord,
  EnglishCopy,
  PipelineComparisonRecord,
  PropertyInput,
  SavedListingRecord,
  TargetLanguageCode,
  TranslatedVariant,
} from "@/lib/types";

export type WorkspaceModule =
  | "generator"
  | "inventory"
  | "syndication"
  | "quality";

export interface ActiveDraftOutput {
  listingId?: number;
  propertyId?: number;
  version?: number;
  shortlinkSlug?: string;
  english: EnglishCopy;
  translations: Partial<Record<TargetLanguageCode, TranslatedVariant>>;
  inputSnapshot: PropertyInput;
  updatedAt?: string;
}

export interface HealthSnapshot {
  status: "operational" | "degraded";
  checkedAt: string;
  database: {
    connected: boolean;
    database: string;
    listingCount: number;
    brokerCount: number;
    comparisonCount: number;
    error?: string;
  };
  sarvam: {
    configured: boolean;
    glmReachable: boolean;
    modelsDetected: string[];
    latencyMs: number;
    error?: string;
  };
  termShieldRuleCount: number;
}

export interface WorkspaceInitialData {
  listings: SavedListingRecord[];
  brokers: BrokerRecord[];
  comparisons: PipelineComparisonRecord[];
  health: HealthSnapshot;
}

export function computePricePerSqft(
  askingPrice: string,
  carpetAreaSqft: number
): string | null {
  if (!carpetAreaSqft || carpetAreaSqft <= 0) return null;
  const clean = askingPrice.trim().toLowerCase().replace(/,/g, "");
  const numMatch = clean.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  const base = Number(numMatch[1]);
  if (!Number.isFinite(base) || base <= 0) return null;

  let rupees = base;
  if (clean.includes("cr")) {
    rupees = base * 10_000_000;
  } else if (
    clean.includes("lakh") ||
    clean.includes("lac") ||
    clean.endsWith("l")
  ) {
    rupees = base * 100_000;
  } else if (clean.includes("month") || clean.includes("rent")) {
    return null;
  } else if (base < 500) {
    return null;
  }

  const perSqft = Math.round(rupees / carpetAreaSqft);
  return `₹${perSqft.toLocaleString("en-IN")} / sq.ft`;
}
