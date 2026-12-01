import { z } from "zod";

export const TARGET_LANGUAGES = [
  { code: "hi-IN", short: "HI", name: "Hindi", nativeName: "हिंदी", scriptNote: "Devanagari" },
  { code: "mr-IN", short: "MR", name: "Marathi", nativeName: "मराठी", scriptNote: "Devanagari" },
  { code: "gu-IN", short: "GU", name: "Gujarati", nativeName: "ગુજરાતી", scriptNote: "Gujarati" },
  { code: "ta-IN", short: "TA", name: "Tamil", nativeName: "தமிழ்", scriptNote: "Tamil" },
  { code: "te-IN", short: "TE", name: "Telugu", nativeName: "తెలుగు", scriptNote: "Telugu" },
] as const;

export type TargetLanguageCode = (typeof TARGET_LANGUAGES)[number]["code"];

export const TONE_OPTIONS = [
  {
    id: "premium",
    label: "Premium Luxury",
    hint: "Aspirational, architectural refinement, exclusive amenities",
  },
  {
    id: "urgent",
    label: "Urgent Deal",
    hint: "Direct mandate, immediate closure, high urgency",
  },
  {
    id: "budget",
    label: "Budget Value",
    hint: "High ROI, practical family value, transparent pricing",
  },
  {
    id: "rental",
    label: "High Rental Yield",
    hint: "Corporate tenant appeal, transit proximity, ready occupancy",
  },
  {
    id: "family",
    label: "Family Friendly",
    hint: "Schools, parks, security, community living",
  },
] as const;

export type ToneOption = (typeof TONE_OPTIONS)[number]["id"];

export const CHANNEL_OPTIONS = [
  { id: "portal", label: "99acres & MagicBricks" },
  { id: "whatsapp", label: "WhatsApp Broadcast" },
  { id: "instagram", label: "Instagram Captions" },
] as const;

export type ChannelId = (typeof CHANNEL_OPTIONS)[number]["id"];

export const BHK_OPTIONS = ["1 RK", "1 BHK", "2 BHK", "3 BHK", "4+ BHK", "Duplex"] as const;
export const PROPERTY_TYPES = ["Apartment / Flat", "Villa House", "Penthouse", "Studio Flat"] as const;
export const POSSESSION_OPTIONS = [
  "Ready to Move",
  "Possession in 6 Months",
  "Under Construction",
  "Immediate Resale",
] as const;
export const BUILDING_AGE_OPTIONS = [
  "New Launch",
  "0 - 2 Years Old",
  "2 - 5 Years Old",
  "5+ Years Resale",
] as const;
export const FURNISHING_OPTIONS = [
  "Unfurnished",
  "Semi-Furnished",
  "Fully Furnished",
] as const;

export const DEFAULT_AMENITIES = [
  "High-speed Lift",
  "Covered Car Parking",
  "Clubhouse & Gym",
  "24/7 Security CCTV",
  "Swimming Pool",
  "100% Power Backup",
  "EV Charging Station",
  "Podium Garden",
] as const;

export const PropertyInputSchema = z.object({
  brokerId: z.number().int().positive().optional(),
  brokerName: z.string().trim().min(1).default("Rajesh Sharma"),
  agencyName: z.string().trim().default("Sharma Realty, Mumbai"),
  brokerPhone: z.string().trim().default("+91 98201 44510"),
  brokerReraId: z.string().trim().default("A51800012894"),
  refCode: z.string().trim().default("PROP-MUM-2025"),
  propertyId: z.number().int().positive().optional(),
  bhk: z.string().trim().min(1),
  propertyType: z.string().trim().min(1).default("Apartment / Flat"),
  carpetAreaSqft: z.coerce.number().int().min(100).max(50000),
  builtupAreaSqft: z.coerce.number().int().min(100).max(60000).nullable().optional(),
  locality: z.string().trim().min(2),
  societyName: z.string().trim().default(""),
  landmarks: z.array(z.string().trim().min(1)).default([]),
  floorLevel: z.string().trim().default("Mid Floor"),
  facing: z.string().trim().default("East Facing"),
  balconyView: z.string().trim().default(""),
  buildingAge: z.string().trim().default("0 - 2 Years Old"),
  possessionStatus: z.string().trim().default("Ready to Move"),
  askingPrice: z.string().trim().min(1),
  pricingModality: z.string().trim().default("All-Inclusive (Tax + Reg)"),
  maintenanceMonthly: z.string().trim().default(""),
  furnishingStatus: z.string().trim().default("Semi-Furnished"),
  amenities: z.array(z.string().trim().min(1)).default([]),
  tone: z.enum(["premium", "budget", "rental", "urgent", "family"]).default("premium"),
  targetLanguages: z
    .array(z.enum(["hi-IN", "mr-IN", "gu-IN", "ta-IN", "te-IN"]))
    .min(1)
    .default(["hi-IN", "mr-IN", "gu-IN"]),
  targetChannels: z
    .array(z.enum(["portal", "whatsapp", "instagram"]))
    .default(["portal", "whatsapp", "instagram"]),
  applyTermShield: z.boolean().default(true),
  reasoningEffort: z.enum(["low", "high"]).default("low"),
});

export type PropertyInput = z.infer<typeof PropertyInputSchema>;

export interface EnglishCopy {
  headline: string;
  short_description: string;
  long_description: string;
}

export interface AppliedOverride {
  field: "headline" | "short_description" | "long_description";
  matched: string;
  replacedWith: string;
  ruleId: string;
}

export interface TranslatedVariant {
  languageCode: TargetLanguageCode;
  label: string;
  nativeName: string;
  headline: string;
  short_description: string;
  long_description: string;
  raw_headline: string;
  raw_short_description: string;
  raw_long_description: string;
  applied_overrides: AppliedOverride[];
  model: string;
  latency_ms: number;
}

export interface BrokerRecord {
  id: number;
  name: string;
  agency_name: string;
  phone: string;
  rera_id: string;
  city: string;
  created_at: string;
}

export interface SavedListingRecord {
  id: number;
  property_id: number;
  broker_id: number;
  broker_name: string;
  agency_name: string;
  broker_phone: string;
  broker_rera_id: string;
  ref_code: string;
  bhk: string;
  property_type: string;
  carpet_area_sqft: number;
  builtup_area_sqft: number | null;
  locality: string;
  society_name: string;
  landmarks: string[];
  floor_level: string;
  facing: string;
  balcony_view: string;
  building_age: string;
  possession_status: string;
  asking_price: string;
  pricing_modality: string;
  maintenance_monthly: string;
  furnishing_status: string;
  amenities: string[];
  tone: ToneOption;
  target_channels: ChannelId[];
  status: string;
  english_headline: string;
  english_short_description: string;
  english_long_description: string;
  translations: Partial<Record<TargetLanguageCode, TranslatedVariant>>;
  glm_model: string;
  translate_model: string;
  glm_latency_ms: number;
  translate_latency_ms: number;
  total_latency_ms: number;
  shortlink_slug: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface PipelineComparisonRecord {
  id: number;
  property_summary: string;
  target_language: TargetLanguageCode;
  english_source: EnglishCopy;
  glm_direct_output: EnglishCopy;
  sarvam_pipeline_output: EnglishCopy & { applied_overrides?: AppliedOverride[] };
  glm_direct_ms: number;
  sarvam_pipeline_ms: number;
  preferred_winner: "glm_direct" | "sarvam_pipeline" | null;
  notes: string;
  created_at: string;
}

export interface SamplePreset {
  id: string;
  title: string;
  cityBadge: string;
  input: PropertyInput;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "mumbai-kandivali-2bhk",
    title: "2 BHK Kalpataru Vistas, Kandivali East",
    cityBadge: "Mumbai",
    input: {
      brokerName: "Rajesh Sharma",
      agencyName: "Sharma Realty, Mumbai",
      brokerPhone: "+91 98201 44510",
      brokerReraId: "A51800012894",
      refCode: "MUM-KD-2025-88",
      bhk: "2 BHK",
      propertyType: "Apartment / Flat",
      carpetAreaSqft: 785,
      builtupAreaSqft: 1050,
      locality: "Kandivali East, Lokhandwala Complex, Mumbai",
      societyName: "Kalpataru Vistas (Wing C)",
      landmarks: [
        "Western Express Highway (5 mins)",
        "Metro Line 7 Station (350m)",
        "Growel's 101 Mall",
        "Cambridge School",
      ],
      floorLevel: "14th of 28 Floors",
      facing: "East Facing",
      balconyView: "Unblocked National Park & Garden View",
      buildingAge: "0 - 2 Years Old",
      possessionStatus: "Ready to Move",
      askingPrice: "1.85 Cr",
      pricingModality: "All-Inclusive (Tax + Reg)",
      maintenanceMonthly: "5,200 / month",
      furnishingStatus: "Semi-Furnished",
      amenities: [
        "High-speed Lift",
        "Covered Car Parking",
        "Clubhouse & Gym",
        "24/7 Security CCTV",
        "Swimming Pool",
        "100% Power Backup",
        "EV Charging Station",
        "Podium Garden",
      ],
      tone: "urgent",
      targetLanguages: ["hi-IN", "mr-IN", "gu-IN"],
      targetChannels: ["portal", "whatsapp", "instagram"],
      applyTermShield: true,
      reasoningEffort: "low",
    },
  },
  {
    id: "pune-baner-3bhk",
    title: "3 BHK Luxury Residence, Baner",
    cityBadge: "Pune",
    input: {
      brokerName: "Sneha Kulkarni",
      agencyName: "Deccan Prime Estates, Pune",
      brokerPhone: "+91 98904 77120",
      brokerReraId: "A52100029410",
      refCode: "PUN-BN-2025-19",
      bhk: "3 BHK",
      propertyType: "Apartment / Flat",
      carpetAreaSqft: 1180,
      builtupAreaSqft: 1560,
      locality: "Baner High Street, Pune",
      societyName: "Lodha Massimo",
      landmarks: [
        "Balewadi High Street (3 mins)",
        "Mumbai-Pune Expressway (8 mins)",
        "Jupiter Hospital",
        "Orchid International School",
      ],
      floorLevel: "9th of 22 Floors",
      facing: "North-East Facing",
      balconyView: "Baner Hill Green Reserve",
      buildingAge: "New Launch",
      possessionStatus: "Ready to Move",
      askingPrice: "1.92 Cr",
      pricingModality: "Basic Cost + Extras",
      maintenanceMonthly: "6,500 / month",
      furnishingStatus: "Unfurnished",
      amenities: [
        "High-speed Lift",
        "Covered Car Parking",
        "Clubhouse & Gym",
        "24/7 Security CCTV",
        "Swimming Pool",
        "100% Power Backup",
        "Podium Garden",
      ],
      tone: "premium",
      targetLanguages: ["hi-IN", "mr-IN"],
      targetChannels: ["portal", "whatsapp", "instagram"],
      applyTermShield: true,
      reasoningEffort: "low",
    },
  },
  {
    id: "ahmedabad-bopal-3bhk",
    title: "3 BHK Spacious Home, South Bopal",
    cityBadge: "Ahmedabad",
    input: {
      brokerName: "Krunal Patel",
      agencyName: "Amdavad Horizon Realty",
      brokerPhone: "+91 98250 33190",
      brokerReraId: "PR/GJ/AHMEDABAD/004812",
      refCode: "AMD-SB-2025-42",
      bhk: "3 BHK",
      propertyType: "Apartment / Flat",
      carpetAreaSqft: 1090,
      builtupAreaSqft: 1680,
      locality: "South Bopal, Ahmedabad",
      societyName: "Gala Celestia",
      landmarks: [
        "S.P. Ring Road (4 mins)",
        "Bopal BRTS Stop (400m)",
        "DPS Bopal",
        "Sterling Hospital",
      ],
      floorLevel: "7th of 14 Floors",
      facing: "East Facing",
      balconyView: "Central Landscaped Courtyard",
      buildingAge: "2 - 5 Years Old",
      possessionStatus: "Ready to Move",
      askingPrice: "88 Lakhs",
      pricingModality: "Slightly Negotiable",
      maintenanceMonthly: "3,200 / month",
      furnishingStatus: "Semi-Furnished",
      amenities: [
        "High-speed Lift",
        "Covered Car Parking",
        "Clubhouse & Gym",
        "24/7 Security CCTV",
        "100% Power Backup",
        "Podium Garden",
      ],
      tone: "family",
      targetLanguages: ["gu-IN", "hi-IN"],
      targetChannels: ["portal", "whatsapp", "instagram"],
      applyTermShield: true,
      reasoningEffort: "low",
    },
  },
  {
    id: "thane-rental-1bhk",
    title: "1 BHK Smart Rental, Ghodbunder Road",
    cityBadge: "Thane",
    input: {
      brokerName: "Rajesh Sharma",
      agencyName: "Sharma Realty, Mumbai",
      brokerPhone: "+91 98201 44510",
      brokerReraId: "A51800012894",
      refCode: "THN-GB-2025-07",
      bhk: "1 BHK",
      propertyType: "Apartment / Flat",
      carpetAreaSqft: 465,
      builtupAreaSqft: 640,
      locality: "Kasarvadavali, Ghodbunder Road, Thane West",
      societyName: "Hiranandani Estate Solitaire",
      landmarks: [
        "Upcoming Metro Line 4 (5 mins)",
        "TCS Olympus IT Park",
        "Viviana Mall",
        "Hiranandani Foundation School",
      ],
      floorLevel: "11th of 24 Floors",
      facing: "North Facing",
      balconyView: "Yeoor Hills View",
      buildingAge: "2 - 5 Years Old",
      possessionStatus: "Ready to Move",
      askingPrice: "28,000 / month",
      pricingModality: "Monthly Rent (1 Lakh Deposit)",
      maintenanceMonthly: "Included",
      furnishingStatus: "Fully Furnished",
      amenities: [
        "High-speed Lift",
        "Covered Car Parking",
        "Clubhouse & Gym",
        "24/7 Security CCTV",
        "100% Power Backup",
      ],
      tone: "rental",
      targetLanguages: ["hi-IN", "mr-IN"],
      targetChannels: ["portal", "whatsapp", "instagram"],
      applyTermShield: true,
      reasoningEffort: "low",
    },
  },
];
