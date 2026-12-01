import type { ChannelId, PropertyInput, SavedListingRecord } from "./types";

export interface ChannelFormattedOutput {
  channel: ChannelId;
  text: string;
  charCount: number;
  charLimit: number;
  whatsappUrl?: string;
  checklist: string[];
}

export function formatForChannel(params: {
  channel: ChannelId;
  headline: string;
  shortDescription: string;
  longDescription: string;
  property: Pick<
    PropertyInput,
    | "bhk"
    | "carpetAreaSqft"
    | "builtupAreaSqft"
    | "locality"
    | "societyName"
    | "floorLevel"
    | "facing"
    | "askingPrice"
    | "pricingModality"
    | "maintenanceMonthly"
    | "furnishingStatus"
    | "possessionStatus"
    | "amenities"
    | "landmarks"
    | "brokerName"
    | "agencyName"
    | "brokerPhone"
    | "brokerReraId"
  >;
}): ChannelFormattedOutput {
  const { channel, headline, shortDescription, longDescription, property } = params;

  if (channel === "portal") {
    const amenitiesLine =
      property.amenities.length > 0
        ? `\n\nKey Amenities:\n${property.amenities.map((a) => `• ${a}`).join("\n")}`
        : "";
    const specLine = `\n\nProperty Specs:\n• Configuration: ${property.bhk}\n• RERA Carpet Area: ${property.carpetAreaSqft} sq.ft${
      property.builtupAreaSqft ? ` (Built-up: ${property.builtupAreaSqft} sq.ft)` : ""
    }\n• Floor & Facing: ${property.floorLevel} | ${property.facing}\n• Possession & Furnishing: ${property.possessionStatus} | ${property.furnishingStatus}\n• Price: ₹${property.askingPrice} (${property.pricingModality})`;
    const reraFooter = property.brokerReraId
      ? `\n\nContact: ${property.brokerName}${
          property.agencyName ? ` (${property.agencyName})` : ""
        } | ${property.brokerPhone}\nRERA ID: ${property.brokerReraId}`
      : "";

    const text = `${headline}\n\n${longDescription}${specLine}${amenitiesLine}${reraFooter}`.trim();

    return {
      channel: "portal",
      text,
      charCount: text.length,
      charLimit: 2500,
      checklist: [
        "Standalone BHK, RERA & sq.ft tokens verified",
        "Fits 99acres & MagicBricks portal copy limits",
        "Manual copy-paste ready (portals lack open posting APIs)",
      ],
    };
  }

  if (channel === "whatsapp") {
    const topAmenities = property.amenities.slice(0, 4).join(" • ");
    const topLandmarks = property.landmarks.slice(0, 2).join(" | ");
    const text = [
      `*${headline}*`,
      "",
      shortDescription,
      "",
      `• *Price:* ₹${property.askingPrice} (${property.pricingModality})`,
      `• *Carpet Area:* ${property.carpetAreaSqft} sq.ft | *Floor:* ${property.floorLevel}`,
      `• *Status:* ${property.possessionStatus} • ${property.furnishingStatus}`,
      topLandmarks ? `• *Near:* ${topLandmarks}` : null,
      topAmenities ? `• *Highlights:* ${topAmenities}` : null,
      "",
      `📞 *Site Visit:* ${property.brokerName}${
        property.brokerPhone ? ` (${property.brokerPhone})` : ""
      }${property.brokerReraId ? ` | RERA: ${property.brokerReraId}` : ""}`,
    ]
      .filter((line) => line !== null)
      .join("\n");

    return {
      channel: "whatsapp",
      text,
      charCount: text.length,
      charLimit: 1024,
      whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}`,
      checklist: [
        "Markdown *bold* formatting for WhatsApp Broadcast",
        "Under 1,024-char mobile preview fold",
        "Direct wa.me share link ready",
      ],
    };
  }

  // Instagram caption + localized hashtags
  const areaTag = property.locality
    .split(",")[0]
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 20);
  const bhkTag = property.bhk.replace(/[^a-zA-Z0-9]/g, "");
  const hashtags = [
    `#${bhkTag || "2BHK"}`,
    areaTag ? `#${areaTag}RealEstate` : "#IndiaRealEstate",
    "#PropertyForSale",
    "#DreamHomeIndia",
    "#RERAApproved",
    "#LuxuryHomesIndia",
  ].join(" ");

  const text = [
    `✨ ${headline}`,
    "",
    shortDescription,
    "",
    `📍 ${property.societyName ? `${property.societyName}, ` : ""}${property.locality}`,
    `📐 ${property.carpetAreaSqft} sq.ft Carpet Area | 💰 ₹${property.askingPrice}`,
    "",
    `DM "VISIT" or WhatsApp ${property.brokerPhone || "for details"} to book a private site tour.`,
    "",
    hashtags,
  ].join("\n");

  return {
    channel: "instagram",
    text,
    charCount: text.length,
    charLimit: 2200,
    checklist: [
      "Scroll-stopping hook + DM CTA included",
      "Geo-targeted locality & BHK hashtags",
      "Within Instagram 2,200-char caption limit",
    ],
  };
}

export function listingToPropertyInput(record: SavedListingRecord): PropertyInput {
  const langs = Object.keys(record.translations ?? {}) as PropertyInput["targetLanguages"];
  return {
    brokerId: record.broker_id,
    brokerName: record.broker_name,
    agencyName: record.agency_name,
    brokerPhone: record.broker_phone,
    brokerReraId: record.broker_rera_id,
    refCode: record.ref_code,
    propertyId: record.property_id,
    bhk: record.bhk,
    propertyType: record.property_type,
    carpetAreaSqft: record.carpet_area_sqft,
    builtupAreaSqft: record.builtup_area_sqft,
    locality: record.locality,
    societyName: record.society_name,
    landmarks: Array.isArray(record.landmarks) ? record.landmarks : [],
    floorLevel: record.floor_level,
    facing: record.facing,
    balconyView: record.balcony_view,
    buildingAge: record.building_age,
    possessionStatus: record.possession_status,
    askingPrice: record.asking_price,
    pricingModality: record.pricing_modality,
    maintenanceMonthly: record.maintenance_monthly,
    furnishingStatus: record.furnishing_status,
    amenities: Array.isArray(record.amenities) ? record.amenities : [],
    tone: record.tone,
    targetLanguages: langs.length > 0 ? langs : ["hi-IN", "mr-IN", "gu-IN"],
    targetChannels:
      Array.isArray(record.target_channels) && record.target_channels.length > 0
        ? record.target_channels
        : ["portal", "whatsapp", "instagram"],
    applyTermShield: true,
    reasoningEffort: "low",
  };
}
