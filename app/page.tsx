import { Suspense } from "react";
import { connection } from "next/server";
import { PropLipiWorkspace } from "@/components/proplipi/proplipi-workspace";
import {
  checkDatabaseHealth,
  getListingsWithDetails,
  listBrokers,
  listPipelineComparisons,
} from "@/lib/db";
import { checkSarvamHealth } from "@/lib/sarvam";
import { TERM_SHIELD_RULES } from "@/lib/term-shield";

function StudioSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6">
      <div className="mx-auto max-w-[1440px] space-y-5">
        <div className="h-12 w-72 animate-pulse rounded-lg bg-[#E2E8F0]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-14 animate-pulse rounded-lg border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="h-[520px] animate-pulse rounded-xl border border-[#E2E8F0] bg-white xl:col-span-6" />
          <div className="h-[520px] animate-pulse rounded-xl border border-[#E2E8F0] bg-white xl:col-span-6" />
        </div>
      </div>
    </div>
  );
}

async function StudioDataLoader() {
  await connection();

  const [listings, brokers, comparisons, database, sarvam] = await Promise.all([
    getListingsWithDetails({ limit: 50 }).catch(() => []),
    listBrokers().catch(() => []),
    listPipelineComparisons(25).catch(() => []),
    checkDatabaseHealth(),
    checkSarvamHealth(),
  ]);

  return (
    <PropLipiWorkspace
      initialData={{
        listings,
        brokers,
        comparisons,
        health: {
          status:
            database.connected && sarvam.glmReachable
              ? "operational"
              : "degraded",
          checkedAt: new Date().toISOString(),
          database,
          sarvam,
          termShieldRuleCount: TERM_SHIELD_RULES.length,
        },
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<StudioSkeleton />}>
      <StudioDataLoader />
    </Suspense>
  );
}
