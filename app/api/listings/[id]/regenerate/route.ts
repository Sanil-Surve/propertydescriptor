import { NextResponse } from "next/server";
import { z } from "zod";
import { listingToPropertyInput } from "@/lib/channel-formatters";
import {
  getListingById,
  saveGeneratedListing,
  updateListingCopy,
} from "@/lib/db";
import {
  generateFullListingPipeline,
  translateListingFields,
} from "@/lib/sarvam";

const RegenerateSchema = z.object({
  mode: z.enum(["full", "translate_only"]).default("full"),
  tone: z.enum(["premium", "budget", "rental", "urgent", "family"]).optional(),
  targetLanguages: z
    .array(z.enum(["hi-IN", "mr-IN", "gu-IN", "ta-IN", "te-IN"]))
    .min(1)
    .optional(),
  applyTermShield: z.boolean().optional(),
  reasoningEffort: z.enum(["low", "high"]).optional(),
});

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/listings/[id]/regenerate">
) {
  try {
    const { id } = await ctx.params;
    const listingId = Number(id);
    if (!Number.isInteger(listingId) || listingId <= 0) {
      return NextResponse.json({ error: "Invalid listing ID" }, { status: 400 });
    }

    const existing = await getListingById(listingId);
    if (!existing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = RegenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid regeneration options", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const opts = parsed.data;
    const baseInput = listingToPropertyInput(existing);
    const mergedInput = {
      ...baseInput,
      tone: opts.tone ?? baseInput.tone,
      targetLanguages: opts.targetLanguages ?? baseInput.targetLanguages,
      applyTermShield: opts.applyTermShield ?? baseInput.applyTermShield,
      reasoningEffort: opts.reasoningEffort ?? baseInput.reasoningEffort,
    };

    if (opts.mode === "translate_only") {
      const translateRes = await translateListingFields({
        english: {
          headline: existing.english_headline,
          short_description: existing.english_short_description,
          long_description: existing.english_long_description,
        },
        targetLanguages: mergedInput.targetLanguages,
        applyTermShield: mergedInput.applyTermShield,
      });

      const updated = await updateListingCopy(listingId, {
        translations: translateRes.translations,
      });

      return NextResponse.json({
        listing: updated,
        pipeline: {
          glmModel: existing.glm_model,
          translateModel: translateRes.model,
          glmLatencyMs: 0,
          translateLatencyMs: translateRes.latencyMs,
          totalLatencyMs: translateRes.latencyMs,
        },
      });
    }

    const pipeline = await generateFullListingPipeline(mergedInput);
    const listing = await saveGeneratedListing({
      input: mergedInput,
      english: pipeline.english,
      translations: pipeline.translations,
      glmModel: pipeline.glmModel,
      translateModel: pipeline.translateModel,
      glmLatencyMs: pipeline.glmLatencyMs,
      translateLatencyMs: pipeline.translateLatencyMs,
      totalLatencyMs: pipeline.totalLatencyMs,
      existingListingId: listingId,
    });

    return NextResponse.json({
      listing,
      pipeline: {
        glmModel: pipeline.glmModel,
        translateModel: pipeline.translateModel,
        glmLatencyMs: pipeline.glmLatencyMs,
        translateLatencyMs: pipeline.translateLatencyMs,
        totalLatencyMs: pipeline.totalLatencyMs,
      },
    });
  } catch (err) {
    console.error("POST /api/listings/[id]/regenerate failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to regenerate listing",
      },
      { status: 500 }
    );
  }
}
