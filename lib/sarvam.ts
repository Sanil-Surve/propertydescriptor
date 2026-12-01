import { z } from "zod";
import { applyRealEstateTermShield } from "./term-shield";
import {
  TARGET_LANGUAGES,
  type AppliedOverride,
  type EnglishCopy,
  type PropertyInput,
  type TargetLanguageCode,
  type TranslatedVariant,
} from "./types";

const SARVAM_BASE_URL =
  process.env.SARVAM_BASE_URL?.replace(/\/$/, "") || "https://api.sarvam.ai";

const GLM_MODEL = "glm5.3";
const TRANSLATE_MODEL = "sarvam-translate:v1";

const EnglishCopySchema = z.object({
  headline: z.string().trim().min(5),
  short_description: z.string().trim().min(10),
  long_description: z.string().trim().min(30),
});

function getSarvamApiKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "SARVAM_API_KEY is not configured. Set it in .env.local to use GLM 5.3 and Sarvam Translate."
    );
  }
  return key;
}

function getToneGuidance(tone: PropertyInput["tone"]): string {
  switch (tone) {
    case "premium":
      return "Tone: PREMIUM LUXURY — refined, aspirational, architectural sophistication, exclusive lifestyle appeal without cheesy hype.";
    case "urgent":
      return "Tone: URGENT DIRECT MANDATE — high-velocity broker tone emphasizing immediate availability, rare deal value, and prompt site visit.";
    case "budget":
      return "Tone: BUDGET VALUE — practical, high value-for-money, transparent all-in economics, smart investment.";
    case "rental":
      return "Tone: RENTAL YIELD — highlights ready move-in convenience, corporate/IT commute, deposit clarity, and low-hassle lifestyle.";
    case "family":
      return "Tone: FAMILY FRIENDLY — warm, safe gated community, proximity to top schools, parks, hospitals, and Vastu harmony.";
  }
}

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("GLM 5.3 did not return a valid JSON object.");
  }
}

async function callGlmChat(params: {
  systemPrompt: string;
  userPrompt: string;
  reasoningEffort?: "low" | "high";
  maxTokens?: number;
  temperature?: number;
}): Promise<{ content: string; latencyMs: number }> {
  const apiKey = getSarvamApiKey();
  const startedAt = Date.now();

  const res = await fetch(`${SARVAM_BASE_URL}/v2/chat/completions`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GLM_MODEL,
      reasoning_effort: params.reasoningEffort ?? "low",
      temperature: params.temperature ?? 0.7,
      top_p: 0.95,
      max_tokens: params.maxTokens ?? 1200,
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
  });

  const latencyMs = Date.now() - startedAt;

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Sarvam GLM 5.3 API error (${res.status}): ${errBody}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Sarvam GLM 5.3 returned an empty completion.");
  }

  return { content, latencyMs };
}

function buildPropertyFactSheet(input: PropertyInput): string {
  const primaryArea = input.locality.split(",")[0]?.trim() || input.locality;
  const primaryLandmark = input.landmarks[0] || "key transit and schools";
  const builtupLine = input.builtupAreaSqft
    ? `${input.builtupAreaSqft} sq.ft built-up area`
    : "efficient layout";

  return [
    `Configuration: ${input.bhk} ${input.propertyType}`,
    `Area: ${input.carpetAreaSqft} sq.ft RERA carpet area (${builtupLine})`,
    `Location: ${input.locality}`,
    input.societyName ? `Project / Society: ${input.societyName}` : null,
    `Nearby Landmarks: ${
      input.landmarks.length > 0 ? input.landmarks.join(", ") : "well-connected hub"
    }`,
    `Floor & Facing: ${input.floorLevel}, ${input.facing}${
      input.balconyView ? `, View: ${input.balconyView}` : ""
    }`,
    `Building Age & Possession: ${input.buildingAge}, ${input.possessionStatus}`,
    `Furnishing Status: ${input.furnishingStatus}`,
    `Price: ₹${input.askingPrice} (${input.pricingModality})${
      input.maintenanceMonthly ? `, Maintenance: ₹${input.maintenanceMonthly}` : ""
    }`,
    `Amenities: ${
      input.amenities.length > 0 ? input.amenities.join(", ") : "Essential utilities"
    }`,
    `Broker Signature: ${input.brokerName}${
      input.agencyName ? ` | ${input.agencyName}` : ""
    }${input.brokerPhone ? ` | ${input.brokerPhone}` : ""}${
      input.brokerReraId ? ` | RERA ID: ${input.brokerReraId}` : ""
    }`,
    `Mandatory SEO Phrases to weave naturally: "${input.bhk} in ${primaryArea}", "near ${primaryLandmark}", "${input.carpetAreaSqft} sq.ft carpet area"`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateEnglishListing(
  input: PropertyInput
): Promise<{ copy: EnglishCopy; latencyMs: number; model: string }> {
  const systemPrompt = `You are a senior Indian real estate copywriter creating high-converting listings for 99acres, MagicBricks, WhatsApp, and Instagram.

CRITICAL OUTPUT CONTRACT:
- Return ONLY raw valid JSON with exactly three string fields: "headline", "short_description", "long_description".
- Do NOT wrap the JSON in markdown fences (\`\`\`) or add any commentary before or after the JSON object.

LANGUAGE & TRANSLATION SURVIVAL RULES:
- Keep real-estate domain tokens clean and standalone: "BHK", "RK", "RERA", "carpet area", "sq.ft". Do not bury them inside hyphenated or complex nested idioms.
- Use "site visit" instead of "private viewing" so downstream Indic translation stays natural.
- ${getToneGuidance(input.tone)}

FIELD SPECIFICATIONS:
1. "headline": One crisp, high-CTR listing headline (70-115 chars) featuring BHK, carpet area in sq.ft, project/locality, and status/price hook.
2. "short_description": 2-3 punchy lines (~220-340 chars) optimized for WhatsApp & Instagram, featuring price, key landmark, amenities, and a clear site visit CTA.
3. "long_description": 150-200 words for property portals (99acres / MagicBricks), clearly covering location & landmarks, configuration & carpet area, floor/age/possession, amenities, pricing/furnishing, and broker RERA contact details. Naturally include the exact SEO phrases provided.`;

  const userPrompt = `Generate the structured JSON listing copy for this property:\n\n${buildPropertyFactSheet(
    input
  )}`;

  const firstAttempt = await callGlmChat({
    systemPrompt,
    userPrompt,
    reasoningEffort: input.reasoningEffort,
    maxTokens: 1200,
    temperature: 0.65,
  });

  try {
    const parsed = EnglishCopySchema.parse(extractJsonObject(firstAttempt.content));
    return {
      copy: parsed,
      latencyMs: firstAttempt.latencyMs,
      model: GLM_MODEL,
    };
  } catch {
    // Single strict JSON repair attempt if GLM emitted malformed JSON
    const repairAttempt = await callGlmChat({
      systemPrompt:
        'Convert the input into strict valid JSON with keys "headline", "short_description", "long_description". Output JSON only, no markdown fences.',
      userPrompt: firstAttempt.content,
      reasoningEffort: "low",
      maxTokens: 1000,
      temperature: 0.2,
    });
    const parsed = EnglishCopySchema.parse(extractJsonObject(repairAttempt.content));
    return {
      copy: parsed,
      latencyMs: firstAttempt.latencyMs + repairAttempt.latencyMs,
      model: GLM_MODEL,
    };
  }
}

function splitTextForTranslation(text: string, maxChunkLen = 1750): string[] {
  if (text.length <= maxChunkLen) return [text];

  const paragraphs = text.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    if ((current + (current ? "\n\n" : "") + para).length <= maxChunkLen) {
      current = current ? `${current}\n\n${para}` : para;
      continue;
    }

    if (current) {
      chunks.push(current);
      current = "";
    }

    if (para.length <= maxChunkLen) {
      current = para;
      continue;
    }

    // Split oversized paragraph by sentence boundaries
    const sentences = para.split(/(?<=[.!?])\s+/);
    for (const sentence of sentences) {
      if ((current + (current ? " " : "") + sentence).length <= maxChunkLen) {
        current = current ? `${current} ${sentence}` : sentence;
      } else {
        if (current) chunks.push(current);
        current = sentence.slice(0, maxChunkLen);
      }
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

async function callSarvamTranslateSingle(
  text: string,
  targetLanguageCode: TargetLanguageCode
): Promise<string> {
  const apiKey = getSarvamApiKey();
  const chunks = splitTextForTranslation(text, 1750);
  const translatedChunks: string[] = [];

  for (const chunk of chunks) {
    const res = await fetch(`${SARVAM_BASE_URL}/translate`, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: chunk,
        source_language_code: "en-IN",
        target_language_code: targetLanguageCode,
        model: TRANSLATE_MODEL,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(
        `Sarvam Translate API error (${res.status}) for ${targetLanguageCode}: ${errBody}`
      );
    }

    const data = (await res.json()) as { translated_text?: string };
    translatedChunks.push(data.translated_text ?? chunk);
  }

  return translatedChunks.join("\n\n");
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runWorker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker())
  );
  return results;
}

export async function translateListingFields(params: {
  english: EnglishCopy;
  targetLanguages: TargetLanguageCode[];
  applyTermShield: boolean;
}): Promise<{
  translations: Partial<Record<TargetLanguageCode, TranslatedVariant>>;
  latencyMs: number;
  model: string;
}> {
  const startedAt = Date.now();

  type TranslationJob = {
    languageCode: TargetLanguageCode;
    field: "headline" | "short_description" | "long_description";
    text: string;
  };

  const jobs: TranslationJob[] = [];
  for (const lang of params.targetLanguages) {
    jobs.push({
      languageCode: lang,
      field: "headline",
      text: params.english.headline,
    });
    jobs.push({
      languageCode: lang,
      field: "short_description",
      text: params.english.short_description,
    });
    jobs.push({
      languageCode: lang,
      field: "long_description",
      text: params.english.long_description,
    });
  }

  const jobResults = await mapWithConcurrency(jobs, 6, async (job) => {
    const t0 = Date.now();
    const raw = await callSarvamTranslateSingle(job.text, job.languageCode);
    const shielded = params.applyTermShield
      ? applyRealEstateTermShield(raw, job.languageCode, job.field)
      : { text: raw, overrides: [] as AppliedOverride[] };
    return {
      ...job,
      raw,
      polished: shielded.text,
      overrides: shielded.overrides,
      ms: Date.now() - t0,
    };
  });

  const translations: Partial<Record<TargetLanguageCode, TranslatedVariant>> = {};

  for (const langCode of params.targetLanguages) {
    const meta = TARGET_LANGUAGES.find((l) => l.code === langCode)!;
    const forLang = jobResults.filter((r) => r.languageCode === langCode);
    const headlineRes = forLang.find((r) => r.field === "headline")!;
    const shortRes = forLang.find((r) => r.field === "short_description")!;
    const longRes = forLang.find((r) => r.field === "long_description")!;

    translations[langCode] = {
      languageCode: langCode,
      label: meta.name,
      nativeName: meta.nativeName,
      headline: headlineRes.polished,
      short_description: shortRes.polished,
      long_description: longRes.polished,
      raw_headline: headlineRes.raw,
      raw_short_description: shortRes.raw,
      raw_long_description: longRes.raw,
      applied_overrides: [
        ...headlineRes.overrides,
        ...shortRes.overrides,
        ...longRes.overrides,
      ],
      model: TRANSLATE_MODEL,
      latency_ms: Math.max(headlineRes.ms, shortRes.ms, longRes.ms),
    };
  }

  return {
    translations,
    latencyMs: Date.now() - startedAt,
    model: TRANSLATE_MODEL,
  };
}

export async function generateFullListingPipeline(input: PropertyInput): Promise<{
  english: EnglishCopy;
  translations: Partial<Record<TargetLanguageCode, TranslatedVariant>>;
  glmModel: string;
  translateModel: string;
  glmLatencyMs: number;
  translateLatencyMs: number;
  totalLatencyMs: number;
}> {
  const totalStart = Date.now();
  const englishRes = await generateEnglishListing(input);
  const translateRes = await translateListingFields({
    english: englishRes.copy,
    targetLanguages: input.targetLanguages,
    applyTermShield: input.applyTermShield,
  });

  return {
    english: englishRes.copy,
    translations: translateRes.translations,
    glmModel: englishRes.model,
    translateModel: translateRes.model,
    glmLatencyMs: englishRes.latencyMs,
    translateLatencyMs: translateRes.latencyMs,
    totalLatencyMs: Date.now() - totalStart,
  };
}

/**
 * Validation Step from Spec:
 * Pipeline A: GLM 5.3 generates & translates directly into target Indic language.
 * Pipeline B: GLM 5.3 generates English -> Sarvam `/translate` + Real Estate Term Shield.
 */
export async function runPipelineComparison(params: {
  input: PropertyInput;
  targetLanguage: TargetLanguageCode;
  existingEnglish?: EnglishCopy;
}): Promise<{
  englishSource: EnglishCopy;
  glmDirect: EnglishCopy;
  sarvamPipeline: EnglishCopy & { applied_overrides: AppliedOverride[] };
  glmDirectMs: number;
  sarvamPipelineMs: number;
}> {
  const langMeta =
    TARGET_LANGUAGES.find((l) => l.code === params.targetLanguage) ??
    TARGET_LANGUAGES[0];

  const englishSource =
    params.existingEnglish ?? (await generateEnglishListing(params.input)).copy;

  const [glmDirectRes, sarvamRes] = await Promise.all([
    (async () => {
      const systemPrompt = `You are an Indian real estate copywriter fluent in ${langMeta.name} (${langMeta.nativeName}, ${langMeta.scriptNote} script).
Translate and adapt the provided English real estate listing directly into natural, persuasive ${langMeta.name}.
Return ONLY valid JSON with keys "headline", "short_description", "long_description" (no markdown fences).`;
      const userPrompt = `Source English Listing JSON:\n${JSON.stringify(
        englishSource
      )}`;
      const res = await callGlmChat({
        systemPrompt,
        userPrompt,
        reasoningEffort: "low",
        maxTokens: 1400,
        temperature: 0.6,
      });
      const parsed = EnglishCopySchema.parse(extractJsonObject(res.content));
      return { parsed, latencyMs: res.latencyMs };
    })(),
    (async () => {
      const res = await translateListingFields({
        english: englishSource,
        targetLanguages: [params.targetLanguage],
        applyTermShield: true,
      });
      const variant = res.translations[params.targetLanguage]!;
      return {
        parsed: {
          headline: variant.headline,
          short_description: variant.short_description,
          long_description: variant.long_description,
          applied_overrides: variant.applied_overrides,
        },
        latencyMs: res.latencyMs,
      };
    })(),
  ]);

  return {
    englishSource,
    glmDirect: glmDirectRes.parsed,
    sarvamPipeline: sarvamRes.parsed,
    glmDirectMs: glmDirectRes.latencyMs,
    sarvamPipelineMs: sarvamRes.latencyMs,
  };
}

export async function checkSarvamHealth(): Promise<{
  configured: boolean;
  glmReachable: boolean;
  modelsDetected: string[];
  latencyMs: number;
  error?: string;
}> {
  const startedAt = Date.now();
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    return {
      configured: false,
      glmReachable: false,
      modelsDetected: [],
      latencyMs: 0,
      error: "SARVAM_API_KEY missing",
    };
  }

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/v2/models`, {
      headers: { "api-subscription-key": key },
      cache: "no-store",
    });
    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      return {
        configured: true,
        glmReachable: false,
        modelsDetected: [],
        latencyMs,
        error: `HTTP ${res.status}`,
      };
    }
    const json = (await res.json()) as { data?: Array<{ id: string }> };
    const ids = (json.data ?? []).map((m) => m.id);
    return {
      configured: true,
      glmReachable: ids.includes("glm5.3"),
      modelsDetected: ids.filter((id) =>
        ["glm5.3", "glm5.3-flash", "sarvam-105b"].includes(id)
      ),
      latencyMs,
    };
  } catch (err) {
    return {
      configured: true,
      glmReachable: false,
      modelsDetected: [],
      latencyMs: Date.now() - startedAt,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
