import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteListing, getListingById, updateListingCopy } from "@/lib/db";

const PatchListingSchema = z.object({
  english_headline: z.string().trim().min(1).optional(),
  english_short_description: z.string().trim().min(1).optional(),
  english_long_description: z.string().trim().min(1).optional(),
  translations: z.record(z.string(), z.any()).optional(),
  status: z.enum(["published", "draft"]).optional(),
});

function parseId(rawId: string): number | null {
  const num = Number(rawId);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/listings/[id]">
) {
  const { id } = await ctx.params;
  const listingId = parseId(id);
  if (!listingId) {
    return NextResponse.json({ error: "Invalid listing ID" }, { status: 400 });
  }

  const listing = await getListingById(listingId);
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  return NextResponse.json({ listing });
}

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/listings/[id]">
) {
  try {
    const { id } = await ctx.params;
    const listingId = parseId(id);
    if (!listingId) {
      return NextResponse.json({ error: "Invalid listing ID" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = PatchListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const updated = await updateListingCopy(listingId, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    return NextResponse.json({ listing: updated });
  } catch (err) {
    console.error("PATCH /api/listings/[id] failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update listing" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  ctx: RouteContext<"/api/listings/[id]">
) {
  try {
    const { id } = await ctx.params;
    const listingId = parseId(id);
    if (!listingId) {
      return NextResponse.json({ error: "Invalid listing ID" }, { status: 400 });
    }

    const deleted = await deleteListing(listingId);
    if (!deleted) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id: listingId });
  } catch (err) {
    console.error("DELETE /api/listings/[id] failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete listing" },
      { status: 500 }
    );
  }
}
