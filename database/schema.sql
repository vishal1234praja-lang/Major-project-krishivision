-- KrishiVision Normalized Relational Schema (PostgreSQL / Cloud SQL)
-- Managed via Drizzle ORM in src/db/schema.ts

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'farmer',
  phone TEXT DEFAULT '',
  location TEXT DEFAULT 'Nashik, Maharashtra',
  farm_size_acres REAL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS crops (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  scientific_name TEXT DEFAULT '',
  category TEXT NOT NULL,
  season TEXT NOT NULL,
  optimal_temp_min REAL DEFAULT 18,
  optimal_temp_max REAL DEFAULT 30,
  soil_type TEXT DEFAULT 'Well-drained loamy soil',
  water_requirement TEXT DEFAULT 'Moderate',
  description TEXT DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_crops (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE RESTRICT,
  variety TEXT NOT NULL,
  sowing_date TEXT NOT NULL,
  field_size_acres REAL NOT NULL,
  field_location TEXT DEFAULT '',
  health_status TEXT NOT NULL DEFAULT 'Healthy',
  notes TEXT DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diseases (
  id SERIAL PRIMARY KEY,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  scientific_name TEXT DEFAULT '',
  pathogen_type TEXT NOT NULL,
  severity_level TEXT NOT NULL DEFAULT 'Moderate',
  description TEXT NOT NULL,
  symptoms TEXT NOT NULL,
  causes TEXT NOT NULL,
  environmental_conditions TEXT NOT NULL,
  prevention_methods TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS disease_treatments (
  id SERIAL PRIMARY KEY,
  disease_id INTEGER NOT NULL REFERENCES diseases(id) ON DELETE CASCADE,
  treatment_type TEXT NOT NULL,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL,
  irrigation_advice TEXT DEFAULT '',
  soil_health_tip TEXT DEFAULT '',
  is_verified_agronomy BOOLEAN NOT NULL DEFAULT TRUE,
  safety_note TEXT DEFAULT 'Consult a certified local agricultural extension officer before applying commercial treatments.',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS detection_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_crop_id INTEGER REFERENCES user_crops(id) ON DELETE SET NULL,
  crop_id INTEGER REFERENCES crops(id) ON DELETE SET NULL,
  disease_id INTEGER REFERENCES diseases(id) ON DELETE SET NULL,
  crop_name TEXT NOT NULL,
  predicted_disease TEXT NOT NULL,
  is_healthy BOOLEAN NOT NULL DEFAULT FALSE,
  confidence_score REAL NOT NULL,
  severity TEXT NOT NULL DEFAULT 'Moderate',
  image_path TEXT NOT NULL,
  image_quality_note TEXT DEFAULT '',
  ai_summary TEXT NOT NULL,
  visible_symptoms TEXT NOT NULL,
  recommended_treatment TEXT NOT NULL,
  prevention_methods TEXT NOT NULL,
  advisory_source TEXT NOT NULL DEFAULT 'Verified Agronomy Database + AI Vision',
  analysis_mode TEXT NOT NULL DEFAULT 'gemini_vision',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS weather_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  location TEXT NOT NULL,
  temperature_c REAL NOT NULL,
  humidity_pct REAL NOT NULL,
  rain_probability_pct REAL NOT NULL,
  wind_speed_kmh REAL NOT NULL,
  condition TEXT NOT NULL,
  farming_advisory TEXT NOT NULL,
  data_source TEXT NOT NULL DEFAULT 'open_meteo_live',
  recorded_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id SERIAL PRIMARY KEY,
  admin_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
