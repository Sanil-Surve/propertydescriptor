import { Pool, type PoolConfig } from "pg";
import type {
  BrokerRecord,
  EnglishCopy,
  PipelineComparisonRecord,
  PropertyInput,
  SavedListingRecord,
  TargetLanguageCode,
  TranslatedVariant,
} from "./types";

declare global {
  var __pgPool: Pool | undefined;
  var __dbInitPromise: Promise<void> | undefined;
}

function normalizeDatabaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const sslMode = parsed.searchParams.get("sslmode");
    const hasLibpqCompat = parsed.searchParams.has("uselibpqcompat");

    if (!hasLibpqCompat) {
      if (sslMode && ["prefer", "require", "verify-ca"].includes(sslMode)) {
        parsed.searchParams.set("sslmode", "verify-full");
      } else if (!sslMode && parsed.hostname.endsWith(".neon.tech")) {
        parsed.searchParams.set("sslmode", "verify-full");
      }
    }

    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function createPool(): Pool {
  const rawConnectionString = process.env.DATABASE_URL;
  if (!rawConnectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Add a PostgreSQL connection string in .env.local."
    );
  }

  const connectionString = normalizeDatabaseUrl(rawConnectionString);

  const config: PoolConfig = {
    connectionString,
    max: 5,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 30_000,
    keepAlive: true,
  };

  const pool = new Pool(config);
  pool.on("error", (err) => {
    console.error("PostgreSQL pool background error:", err.message);
  });
  return pool;
}

export function getPool(): Pool {
  if (!globalThis.__pgPool) {
    globalThis.__pgPool = createPool();
  }
  return globalThis.__pgPool;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS brokers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  agency_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  rera_id TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Mumbai',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS properties (
  id SERIAL PRIMARY KEY,
  broker_id INTEGER NOT NULL REFERENCES brokers(id) ON DELETE CASCADE,
  ref_code TEXT NOT NULL,
  bhk TEXT NOT NULL,
  property_type TEXT NOT NULL DEFAULT 'Apartment / Flat',
  carpet_area_sqft INTEGER NOT NULL,
  builtup_area_sqft INTEGER,
  locality TEXT NOT NULL,
  society_name TEXT NOT NULL DEFAULT '',
  landmarks JSONB NOT NULL DEFAULT '[]'::jsonb,
  floor_level TEXT NOT NULL DEFAULT '',
  facing TEXT NOT NULL DEFAULT '',
  balcony_view TEXT NOT NULL DEFAULT '',
  building_age TEXT NOT NULL DEFAULT '0 - 2 Years Old',
  possession_status TEXT NOT NULL DEFAULT 'Ready to Move',
  asking_price TEXT NOT NULL,
  pricing_modality TEXT NOT NULL DEFAULT 'All-Inclusive (Tax + Reg)',
  maintenance_monthly TEXT NOT NULL DEFAULT '',
  furnishing_status TEXT NOT NULL DEFAULT 'Semi-Furnished',
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  tone TEXT NOT NULL DEFAULT 'premium',
  target_channels JSONB NOT NULL DEFAULT '["portal","whatsapp","instagram"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS listings (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  broker_id INTEGER NOT NULL REFERENCES brokers(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'published',
  tone TEXT NOT NULL DEFAULT 'premium',
  english_headline TEXT NOT NULL,
  english_short_description TEXT NOT NULL,
  english_long_description TEXT NOT NULL,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  glm_model TEXT NOT NULL DEFAULT 'glm5.3',
  translate_model TEXT NOT NULL DEFAULT 'sarvam-translate:v1',
  glm_latency_ms INTEGER NOT NULL DEFAULT 0,
  translate_latency_ms INTEGER NOT NULL DEFAULT 0,
  total_latency_ms INTEGER NOT NULL DEFAULT 0,
  shortlink_slug TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pipeline_comparisons (
  id SERIAL PRIMARY KEY,
  property_summary TEXT NOT NULL,
  target_language TEXT NOT NULL,
  english_source JSONB NOT NULL,
  glm_direct_output JSONB NOT NULL,
  sarvam_pipeline_output JSONB NOT NULL,
  glm_direct_ms INTEGER NOT NULL DEFAULT 0,
  sarvam_pipeline_ms INTEGER NOT NULL DEFAULT 0,
  preferred_winner TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_created_at ON listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_broker_id ON listings(broker_id);
CREATE INDEX IF NOT EXISTS idx_properties_broker_id ON properties(broker_id);
CREATE INDEX IF NOT EXISTS idx_comparisons_created_at ON pipeline_comparisons(created_at DESC);
`;

async function seedDefaultBrokerIfEmpty(pool: Pool): Promise<void> {
  const { rows } = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM brokers"
  );
  if (Number(rows[0]?.count ?? "0") === 0) {
    await pool.query(
      `INSERT INTO brokers (name, agency_name, phone, rera_id, city)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        "Rajesh Sharma",
        "Sharma Realty, Mumbai",
        "+91 98201 44510",
        "A51800012894",
        "Mumbai",
      ]
    );
  }
}

export async function ensureSchema(): Promise<void> {
  if (!globalThis.__dbInitPromise) {
    globalThis.__dbInitPromise = (async () => {
      const pool = getPool();
      await pool.query(SCHEMA_SQL);
      await seedDefaultBrokerIfEmpty(pool);
    })().catch((err) => {
      globalThis.__dbInitPromise = undefined;
      throw err;
    });
  }
  return globalThis.__dbInitPromise;
}

export async function listBrokers(): Promise<BrokerRecord[]> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<BrokerRecord>(
    `SELECT id, name, agency_name, phone, rera_id, city, created_at::text
     FROM brokers
     ORDER BY id ASC`
  );
  return rows;
}

export async function resolveOrCreateBroker(input: {
  brokerId?: number;
  name: string;
  agencyName: string;
  phone: string;
  reraId: string;
}): Promise<BrokerRecord> {
  await ensureSchema();
  const pool = getPool();

  if (input.brokerId) {
    const existing = await pool.query<BrokerRecord>(
      `UPDATE brokers
       SET name = $1, agency_name = $2, phone = $3, rera_id = $4, updated_at = NOW()
       WHERE id = $5
       RETURNING id, name, agency_name, phone, rera_id, city, created_at::text`,
      [input.name, input.agencyName, input.phone, input.reraId, input.brokerId]
    );
    if (existing.rows[0]) {
      return existing.rows[0];
    }
  }

  const byName = await pool.query<BrokerRecord>(
    `SELECT id, name, agency_name, phone, rera_id, city, created_at::text
     FROM brokers
     WHERE LOWER(name) = LOWER($1) AND LOWER(agency_name) = LOWER($2)
     LIMIT 1`,
    [input.name, input.agencyName]
  );

  if (byName.rows[0]) {
    const updated = await pool.query<BrokerRecord>(
      `UPDATE brokers
       SET phone = $1, rera_id = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, name, agency_name, phone, rera_id, city, created_at::text`,
      [input.phone, input.reraId, byName.rows[0].id]
    );
    return updated.rows[0];
  }

  const inserted = await pool.query<BrokerRecord>(
    `INSERT INTO brokers (name, agency_name, phone, rera_id, city)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, agency_name, phone, rera_id, city, created_at::text`,
    [input.name, input.agencyName, input.phone, input.reraId, "India"]
  );
  return inserted.rows[0];
}

function makeSlug(bhk: string, locality: string, id: number): string {
  const cleanBhk = bhk.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const cleanLoc = locality
    .toLowerCase()
    .split(",")[0]
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 16);
  return `prop.link/${cleanLoc || "india"}-${cleanBhk}-${id}`;
}

export async function saveGeneratedListing(params: {
  input: PropertyInput;
  english: EnglishCopy;
  translations: Partial<Record<TargetLanguageCode, TranslatedVariant>>;
  glmModel: string;
  translateModel: string;
  glmLatencyMs: number;
  translateLatencyMs: number;
  totalLatencyMs: number;
  existingListingId?: number;
}): Promise<SavedListingRecord> {
  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const broker = await resolveOrCreateBroker({
      brokerId: params.input.brokerId,
      name: params.input.brokerName,
      agencyName: params.input.agencyName,
      phone: params.input.brokerPhone,
      reraId: params.input.brokerReraId,
    });

    let propertyId = params.input.propertyId;

    if (propertyId) {
      const updatedProp = await client.query<{ id: number }>(
        `UPDATE properties
         SET broker_id = $1,
             ref_code = $2,
             bhk = $3,
             property_type = $4,
             carpet_area_sqft = $5,
             builtup_area_sqft = $6,
             locality = $7,
             society_name = $8,
             landmarks = $9::jsonb,
             floor_level = $10,
             facing = $11,
             balcony_view = $12,
             building_age = $13,
             possession_status = $14,
             asking_price = $15,
             pricing_modality = $16,
             maintenance_monthly = $17,
             furnishing_status = $18,
             amenities = $19::jsonb,
             tone = $20,
             target_channels = $21::jsonb,
             updated_at = NOW()
         WHERE id = $22
         RETURNING id`,
        [
          broker.id,
          params.input.refCode,
          params.input.bhk,
          params.input.propertyType,
          params.input.carpetAreaSqft,
          params.input.builtupAreaSqft ?? null,
          params.input.locality,
          params.input.societyName,
          JSON.stringify(params.input.landmarks),
          params.input.floorLevel,
          params.input.facing,
          params.input.balconyView,
          params.input.buildingAge,
          params.input.possessionStatus,
          params.input.askingPrice,
          params.input.pricingModality,
          params.input.maintenanceMonthly,
          params.input.furnishingStatus,
          JSON.stringify(params.input.amenities),
          params.input.tone,
          JSON.stringify(params.input.targetChannels),
          propertyId,
        ]
      );
      if (!updatedProp.rows[0]) {
        propertyId = undefined;
      }
    }

    if (!propertyId) {
      const insertedProp = await client.query<{ id: number }>(
        `INSERT INTO properties (
           broker_id, ref_code, bhk, property_type, carpet_area_sqft, builtup_area_sqft,
           locality, society_name, landmarks, floor_level, facing, balcony_view,
           building_age, possession_status, asking_price, pricing_modality,
           maintenance_monthly, furnishing_status, amenities, tone, target_channels
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20,$21::jsonb)
         RETURNING id`,
        [
          broker.id,
          params.input.refCode,
          params.input.bhk,
          params.input.propertyType,
          params.input.carpetAreaSqft,
          params.input.builtupAreaSqft ?? null,
          params.input.locality,
          params.input.societyName,
          JSON.stringify(params.input.landmarks),
          params.input.floorLevel,
          params.input.facing,
          params.input.balconyView,
          params.input.buildingAge,
          params.input.possessionStatus,
          params.input.askingPrice,
          params.input.pricingModality,
          params.input.maintenanceMonthly,
          params.input.furnishingStatus,
          JSON.stringify(params.input.amenities),
          params.input.tone,
          JSON.stringify(params.input.targetChannels),
        ]
      );
      propertyId = insertedProp.rows[0].id;
    }

    let listingId: number;
    if (params.existingListingId) {
      const updated = await client.query<{ id: number }>(
        `UPDATE listings
         SET property_id = $1,
             broker_id = $2,
             tone = $3,
             english_headline = $4,
             english_short_description = $5,
             english_long_description = $6,
             translations = $7::jsonb,
             glm_model = $8,
             translate_model = $9,
             glm_latency_ms = $10,
             translate_latency_ms = $11,
             total_latency_ms = $12,
             version = version + 1,
             updated_at = NOW()
         WHERE id = $13
         RETURNING id`,
        [
          propertyId,
          broker.id,
          params.input.tone,
          params.english.headline,
          params.english.short_description,
          params.english.long_description,
          JSON.stringify(params.translations),
          params.glmModel,
          params.translateModel,
          params.glmLatencyMs,
          params.translateLatencyMs,
          params.totalLatencyMs,
          params.existingListingId,
        ]
      );
      if (updated.rows[0]) {
        listingId = updated.rows[0].id;
      } else {
        listingId = (
          await client.query<{ id: number }>(
            `INSERT INTO listings (
               property_id, broker_id, status, tone,
               english_headline, english_short_description, english_long_description,
               translations, glm_model, translate_model,
               glm_latency_ms, translate_latency_ms, total_latency_ms, shortlink_slug
             )
             VALUES ($1,$2,'published',$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,'')
             RETURNING id`,
            [
              propertyId,
              broker.id,
              params.input.tone,
              params.english.headline,
              params.english.short_description,
              params.english.long_description,
              JSON.stringify(params.translations),
              params.glmModel,
              params.translateModel,
              params.glmLatencyMs,
              params.translateLatencyMs,
              params.totalLatencyMs,
            ]
          )
        ).rows[0].id;
      }
    } else {
      listingId = (
        await client.query<{ id: number }>(
          `INSERT INTO listings (
             property_id, broker_id, status, tone,
             english_headline, english_short_description, english_long_description,
             translations, glm_model, translate_model,
             glm_latency_ms, translate_latency_ms, total_latency_ms, shortlink_slug
           )
           VALUES ($1,$2,'published',$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,'')
           RETURNING id`,
          [
            propertyId,
            broker.id,
            params.input.tone,
            params.english.headline,
            params.english.short_description,
            params.english.long_description,
            JSON.stringify(params.translations),
            params.glmModel,
            params.translateModel,
            params.glmLatencyMs,
            params.translateLatencyMs,
            params.totalLatencyMs,
          ]
        )
      ).rows[0].id;
    }

    const slug = makeSlug(params.input.bhk, params.input.locality, listingId);
    await client.query(
      `UPDATE listings SET shortlink_slug = $1 WHERE id = $2`,
      [slug, listingId]
    );

    await client.query("COMMIT");

    const saved = await getListingById(listingId);
    if (!saved) {
      throw new Error("Failed to read back saved listing from PostgreSQL.");
    }
    return saved;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

const LISTING_SELECT_SQL = `
  SELECT
    l.id,
    l.property_id,
    l.broker_id,
    b.name AS broker_name,
    b.agency_name,
    b.phone AS broker_phone,
    b.rera_id AS broker_rera_id,
    p.ref_code,
    p.bhk,
    p.property_type,
    p.carpet_area_sqft,
    p.builtup_area_sqft,
    p.locality,
    p.society_name,
    p.landmarks,
    p.floor_level,
    p.facing,
    p.balcony_view,
    p.building_age,
    p.possession_status,
    p.asking_price,
    p.pricing_modality,
    p.maintenance_monthly,
    p.furnishing_status,
    p.amenities,
    l.tone,
    p.target_channels,
    l.status,
    l.english_headline,
    l.english_short_description,
    l.english_long_description,
    l.translations,
    l.glm_model,
    l.translate_model,
    l.glm_latency_ms,
    l.translate_latency_ms,
    l.total_latency_ms,
    l.shortlink_slug,
    l.version,
    l.created_at::text,
    l.updated_at::text
  FROM listings l
  JOIN properties p ON p.id = l.property_id
  JOIN brokers b ON b.id = l.broker_id
`;

export async function getListingsWithDetails(opts?: {
  search?: string;
  limit?: number;
}): Promise<SavedListingRecord[]> {
  await ensureSchema();
  const pool = getPool();
  const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 200);
  const search = opts?.search?.trim();

  if (search) {
    const q = `%${search}%`;
    const { rows } = await pool.query<SavedListingRecord>(
      `${LISTING_SELECT_SQL}
       WHERE p.locality ILIKE $1
          OR p.society_name ILIKE $1
          OR p.bhk ILIKE $1
          OR p.ref_code ILIKE $1
          OR b.name ILIKE $1
          OR b.rera_id ILIKE $1
          OR l.english_headline ILIKE $1
       ORDER BY l.updated_at DESC
       LIMIT $2`,
      [q, limit]
    );
    return rows;
  }

  const { rows } = await pool.query<SavedListingRecord>(
    `${LISTING_SELECT_SQL}
     ORDER BY l.updated_at DESC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function getListingById(
  id: number
): Promise<SavedListingRecord | null> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<SavedListingRecord>(
    `${LISTING_SELECT_SQL} WHERE l.id = $1 LIMIT 1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function updateListingCopy(
  id: number,
  patch: {
    english_headline?: string;
    english_short_description?: string;
    english_long_description?: string;
    translations?: Partial<Record<TargetLanguageCode, TranslatedVariant>>;
    status?: string;
  }
): Promise<SavedListingRecord | null> {
  await ensureSchema();
  const pool = getPool();
  const existing = await getListingById(id);
  if (!existing) return null;

  const mergedTranslations = patch.translations
    ? { ...existing.translations, ...patch.translations }
    : existing.translations;

  await pool.query(
    `UPDATE listings
     SET english_headline = $1,
         english_short_description = $2,
         english_long_description = $3,
         translations = $4::jsonb,
         status = $5,
         version = version + 1,
         updated_at = NOW()
     WHERE id = $6`,
    [
      patch.english_headline ?? existing.english_headline,
      patch.english_short_description ?? existing.english_short_description,
      patch.english_long_description ?? existing.english_long_description,
      JSON.stringify(mergedTranslations),
      patch.status ?? existing.status,
      id,
    ]
  );

  return getListingById(id);
}

export async function deleteListing(id: number): Promise<boolean> {
  await ensureSchema();
  const pool = getPool();
  const res = await pool.query(`DELETE FROM listings WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function savePipelineComparison(params: {
  propertySummary: string;
  targetLanguage: TargetLanguageCode;
  englishSource: EnglishCopy;
  glmDirectOutput: EnglishCopy;
  sarvamPipelineOutput: EnglishCopy & { applied_overrides?: unknown[] };
  glmDirectMs: number;
  sarvamPipelineMs: number;
  notes?: string;
}): Promise<PipelineComparisonRecord> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<PipelineComparisonRecord>(
    `INSERT INTO pipeline_comparisons (
       property_summary, target_language, english_source,
       glm_direct_output, sarvam_pipeline_output,
       glm_direct_ms, sarvam_pipeline_ms, notes
     )
     VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6, $7, $8)
     RETURNING id, property_summary, target_language, english_source,
       glm_direct_output, sarvam_pipeline_output,
       glm_direct_ms, sarvam_pipeline_ms, preferred_winner, notes, created_at::text`,
    [
      params.propertySummary,
      params.targetLanguage,
      JSON.stringify(params.englishSource),
      JSON.stringify(params.glmDirectOutput),
      JSON.stringify(params.sarvamPipelineOutput),
      params.glmDirectMs,
      params.sarvamPipelineMs,
      params.notes ?? "",
    ]
  );
  return rows[0];
}

export async function listPipelineComparisons(
  limit = 20
): Promise<PipelineComparisonRecord[]> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<PipelineComparisonRecord>(
    `SELECT id, property_summary, target_language, english_source,
            glm_direct_output, sarvam_pipeline_output,
            glm_direct_ms, sarvam_pipeline_ms, preferred_winner, notes, created_at::text
     FROM pipeline_comparisons
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function updateComparisonWinner(
  id: number,
  winner: "glm_direct" | "sarvam_pipeline",
  notes?: string
): Promise<PipelineComparisonRecord | null> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<PipelineComparisonRecord>(
    `UPDATE pipeline_comparisons
     SET preferred_winner = $1,
         notes = COALESCE($2, notes)
     WHERE id = $3
     RETURNING id, property_summary, target_language, english_source,
       glm_direct_output, sarvam_pipeline_output,
       glm_direct_ms, sarvam_pipeline_ms, preferred_winner, notes, created_at::text`,
    [winner, notes ?? null, id]
  );
  return rows[0] ?? null;
}

export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  database: string;
  listingCount: number;
  brokerCount: number;
  comparisonCount: number;
  error?: string;
}> {
  try {
    await ensureSchema();
    const pool = getPool();
    const dbRes = await pool.query<{ db: string }>(
      "SELECT current_database() AS db"
    );
    const countsRes = await pool.query<{
      listings: string;
      brokers: string;
      comparisons: string;
    }>(`
      SELECT
        (SELECT COUNT(*)::text FROM listings) AS listings,
        (SELECT COUNT(*)::text FROM brokers) AS brokers,
        (SELECT COUNT(*)::text FROM pipeline_comparisons) AS comparisons
    `);
    return {
      connected: true,
      database: dbRes.rows[0]?.db ?? "unknown",
      listingCount: Number(countsRes.rows[0]?.listings ?? "0"),
      brokerCount: Number(countsRes.rows[0]?.brokers ?? "0"),
      comparisonCount: Number(countsRes.rows[0]?.comparisons ?? "0"),
    };
  } catch (err) {
    return {
      connected: false,
      database: "unavailable",
      listingCount: 0,
      brokerCount: 0,
      comparisonCount: 0,
      error: err instanceof Error ? err.message : "Database connection failed",
    };
  }
}
