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
