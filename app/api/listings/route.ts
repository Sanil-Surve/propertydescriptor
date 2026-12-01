import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getListingsWithDetails, listBrokers } from "@/lib/db";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  const limitParam = request.nextUrl.searchParams.get("limit");
  const limit = limitParam ? Number(limitParam) : 50;

  try {
    const [listings, brokers] = await Promise.all([
      getListingsWithDetails({
        search,
        limit: Number.isFinite(limit) ? limit : 50,
      }),
      listBrokers(),
    ]);

    return NextResponse.json({ listings, brokers });
  } catch (err) {
    console.error("GET /api/listings failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load saved listings",
      },
      { status: 500 }
    );
  }
}
