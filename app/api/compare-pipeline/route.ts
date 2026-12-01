import { NextResponse } from "next/server";
import { z } from "zod";
import {
  listPipelineComparisons,
  savePipelineComparison,
  updateComparisonWinner,
} from "@/lib/db";
import { runPipelineComparison } from "@/lib/sarvam";
import { PropertyInputSchema } from "@/lib/types";

const CompareRequestSchema = z.object({
  input: PropertyInputSchema,
  targetLanguage: z
    .enum(["hi-IN", "mr-IN", "gu-IN", "ta-IN", "te-IN"])
    .default("hi-IN"),
  existingEnglish: z
    .object({
      headline: z.string().min(5),
      short_description: z.string().min(10),
      long_description: z.string().min(30),
    })
    .optional(),
});

const VoteSchema = z.object({
  id: z.number().int().positive(),
  winner: z.enum(["glm_direct", "sarvam_pipeline"]),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    const comparisons = await listPipelineComparisons(25);
    return NextResponse.json({ comparisons });
  } catch (err) {
    console.error("GET /api/compare-pipeline failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load comparisons" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CompareRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid comparison request", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = await runPipelineComparison({
      input: parsed.data.input,
      targetLanguage: parsed.data.targetLanguage,
      existingEnglish: parsed.data.existingEnglish,
    });

    const summary = `${parsed.data.input.bhk} • ${parsed.data.input.carpetAreaSqft} sq.ft • ${parsed.data.input.locality} (${parsed.data.input.askingPrice})`;

    const comparison = await savePipelineComparison({
      propertySummary: summary,
      targetLanguage: parsed.data.targetLanguage,
      englishSource: result.englishSource,
      glmDirectOutput: result.glmDirect,
      sarvamPipelineOutput: result.sarvamPipeline,
      glmDirectMs: result.glmDirectMs,
      sarvamPipelineMs: result.sarvamPipelineMs,
    });

    return NextResponse.json({ comparison });
  } catch (err) {
    console.error("POST /api/compare-pipeline failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to run pipeline A/B comparison",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const parsed = VoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid vote payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const comparison = await updateComparisonWinner(
      parsed.data.id,
      parsed.data.winner,
      parsed.data.notes
    );
    if (!comparison) {
      return NextResponse.json(
        { error: "Comparison record not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ comparison });
  } catch (err) {
    console.error("PATCH /api/compare-pipeline failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save vote" },
      { status: 500 }
    );
  }
}
