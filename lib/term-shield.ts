import type { AppliedOverride, TargetLanguageCode } from "./types";

export interface TermShieldRule {
  id: string;
  languages: TargetLanguageCode[];
  pattern: string;
  flags: string;
  replacement: string;
  reason: string;
}

/**
 * QA transliteration and domain-term override rules verified against live
 * Sarvam `/translate` output on Indian real estate copy. Prevents literal
 * machine translations such as "carpet area" -> "कालीन क्षेत्र" (rug area).
 */
export const TERM_SHIELD_RULES: TermShieldRule[] = [
  {
    id: "hi-carpet-area-literal",
    languages: ["hi-IN"],
    pattern: "कालीन\\s*(?:क्षेत्रफल|क्षेत्र|एरिया)",
    flags: "gu",
    replacement: "कारपेट एरिया",
    reason: "Fixes literal translation of 'carpet area' (floor rug) to standard brokerage term",
  },
  {
    id: "mr-carpet-area-literal",
    languages: ["mr-IN"],
    pattern: "(?:कालीन|गालिचा)\\s*(?:क्षेत्रफळ|क्षेत्र|एरिया)",
    flags: "gu",
    replacement: "कार्पेट एरिया",
    reason: "Fixes literal translation of 'carpet area' in Marathi listings",
  },
  {
    id: "gu-carpet-area-literal",
    languages: ["gu-IN"],
    pattern: "(?:કાર્પેટ|ગાલીચા)\\s*વિસ્તાર",
    flags: "gu",
    replacement: "કાર્પેટ એરિયા",
    reason: "Normalizes Gujarati real estate phrasing for carpet area",
  },
  {
    id: "hi-bhk-token",
    languages: ["hi-IN"],
    pattern: "बी\\.?\\s*एच\\.?\\s*के\\.?",
    flags: "gu",
    replacement: "BHK",
    reason: "Keeps BHK as a clean portal-searchable token in Hindi copy",
  },
  {
    id: "mr-bhk-token",
    languages: ["mr-IN"],
    pattern: "बी\\.?\\s*एच\\.?\\s*के\\.?",
    flags: "gu",
    replacement: "BHK",
    reason: "Keeps BHK as a clean portal-searchable token in Marathi copy",
  },
  {
    id: "gu-bhk-token",
    languages: ["gu-IN"],
    pattern: "બી\\.?\\s*એચ\\.?\\s*કે\\.?",
    flags: "gu",
    replacement: "BHK",
    reason: "Keeps BHK as a clean portal-searchable token in Gujarati copy",
  },
  {
    id: "ta-bhk-token",
    languages: ["ta-IN"],
    pattern: "பி\\.?\\s*எச்\\.?\\s*கே\\.?",
    flags: "gu",
    replacement: "BHK",
    reason: "Keeps BHK as a clean token in Tamil copy",
  },
  {
    id: "te-bhk-token",
    languages: ["te-IN"],
    pattern: "బీ\\.?\\s*హెచ్\\.?\\s*\u200c?కే\\.?",
    flags: "gu",
    replacement: "BHK",
    reason: "Keeps BHK as a clean token in Telugu copy",
  },
  {
    id: "indic-rera-token",
    languages: ["hi-IN", "mr-IN"],
    pattern: "(?<![\\p{L}])रेरा(?![\\p{L}])",
    flags: "gu",
    replacement: "RERA",
    reason: "Preserves RERA regulatory compliance badge consistently",
  },
  {
    id: "gu-rera-token",
    languages: ["gu-IN"],
    pattern: "(?<![\\p{L}])રેરા(?![\\p{L}])",
    flags: "gu",
    replacement: "RERA",
    reason: "Preserves RERA regulatory compliance badge consistently in Gujarati",
  },
  {
    id: "te-rera-token",
    languages: ["te-IN"],
    pattern: "(?<![\\p{L}])రేరా(?![\\p{L}])",
    flags: "gu",
    replacement: "RERA",
    reason: "Preserves RERA regulatory compliance badge consistently in Telugu",
  },
  {
    id: "hi-semi-furnished",
    languages: ["hi-IN"],
    pattern: "अर्ध[- ]?तैयार|आंशिक रूप से सुसज्जित",
    flags: "gu",
    replacement: "सेमी-फर्निश्ड",
    reason: "Replaces awkward literal 'half-ready' with standard broker term",
  },
  {
    id: "hi-society-maintenance",
    languages: ["hi-IN"],
    pattern: "समाज\\s*रखरखाव",
    flags: "gu",
    replacement: "सोसायटी मेंटेनेंस",
    reason: "Fixes 'society' translated as 'social community' instead of housing society",
  },
  {
    id: "hi-private-viewing",
    languages: ["hi-IN"],
    pattern: "निजी\\s*दृश्य",
    flags: "gu",
    replacement: "साइट विज़िट",
    reason: "Fixes literal 'private scene' to 'site visit'",
  },
  {
    id: "hi-sqft-awkward",
    languages: ["hi-IN"],
    pattern: "एसक्यू\\.?\\s*एफटी\\.?",
    flags: "gu",
    replacement: "sq.ft",
    reason: "Normalizes phonetic sq.ft spelling",
  },
  {
    id: "hi-ready-to-move",
    languages: ["hi-IN"],
    pattern: "स्थानांतरित होने के लिए तैयार|जाने के लिए तैयार",
    flags: "gu",
    replacement: "रेडी-टू-मूव",
    reason: "Replaces literal 'ready to relocate' with standard broker term",
  },
  {
    id: "gu-ready-to-move",
    languages: ["gu-IN"],
    pattern: "સ્થળાંતર કરવા માટે તૈયાર|ખસેડવા માટે તૈયાર",
    flags: "gu",
    replacement: "રેડી-ટુ-મૂવ",
    reason: "Replaces literal 'ready to migrate/shift' with standard broker term",
  },
];

export function applyRealEstateTermShield(
  text: string,
  languageCode: TargetLanguageCode,
  field: "headline" | "short_description" | "long_description"
): { text: string; overrides: AppliedOverride[] } {
  let output = text;
  const overrides: AppliedOverride[] = [];

  for (const rule of TERM_SHIELD_RULES) {
    if (!rule.languages.includes(languageCode)) continue;
    const regex = new RegExp(rule.pattern, rule.flags);
    output = output.replace(regex, (matched) => {
      if (matched !== rule.replacement) {
        overrides.push({
          field,
          matched,
          replacedWith: rule.replacement,
          ruleId: rule.id,
        });
      }
      return rule.replacement;
    });
  }

  return { text: output, overrides };
}
