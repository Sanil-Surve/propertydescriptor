import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";
import { checkSarvamHealth } from "@/lib/sarvam";
import { TERM_SHIELD_RULES } from "@/lib/term-shield";

export async function GET() {
  const [database, sarvam] = await Promise.all([
    checkDatabaseHealth(),
    checkSarvamHealth(),
  ]);

  return NextResponse.json({
    status: database.connected && sarvam.glmReachable ? "operational" : "degraded",
    checkedAt: new Date().toISOString(),
    database,
    sarvam,
    termShieldRuleCount: TERM_SHIELD_RULES.length,
  });
}
