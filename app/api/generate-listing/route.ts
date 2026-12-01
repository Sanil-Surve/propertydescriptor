import { NextResponse } from "next/server";
import { z } from "zod";
import { saveGeneratedListing } from "@/lib/db";
import { generateFullListingPipeline } from "@/lib/sarvam";
import { PropertyInputSchema } from "@/lib/types";

const GenerateListingRequestSchema = PropertyInputSchema.extend({
  existingListingId: z.number().int().positive().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = GenerateListingRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid property fields",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const { existingListingId, ...input } = parsed.data;
    const pipeline = await generateFullListingPipeline(input);

    const listing = await saveGeneratedListing({
      input,
      english: pipeline.english,
      translations: pipeline.translations,
      glmModel: pipeline.glmModel,
      translateModel: pipeline.translateModel,
      glmLatencyMs: pipeline.glmLatencyMs,
      translateLatencyMs: pipeline.translateLatencyMs,
      totalLatencyMs: pipeline.totalLatencyMs,
      existingListingId,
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
    console.error("POST /api/generate-listing failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate multilingual listing",
      },
      { status: 500 }
    );
  }
}
