# KrishiVision — AI-Powered Crop Disease Detection & Smart Farming Advisory Platform

KrishiVision is a full-stack agricultural technology web application built for crop leaf disease screening, verified agronomy advisory, weather-based risk monitoring, plot record management, and administrative analytics.

## Architecture Overview

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Chart.js (`react-chartjs-2`) + `jsPDF` for downloadable pathology reports.
- **Backend**: Node.js + Express REST API (`server.ts`) with Multer upload validation (MIME + binary magic-byte checks + 8 MB size cap) and server-side Firebase Admin ID token verification.
- **Database**: Hosted Cloud SQL for **PostgreSQL** via **Drizzle ORM** (`src/db/schema.ts`, `src/db/repository.ts`), implementing all 8 normalized relational tables:
  1. `users`
  2. `crops`
  3. `user_crops`
  4. `diseases`
  5. `disease_treatments`
  6. `detection_history`
  7. `weather_records`
  8. `admin_activity_logs`
- **AI Leaf Vision Engine**: Server-side `@google/genai` (`gemini-4-hydrogen`) structured multimodal plant pathology analysis paired with client-side Canvas sharpness/brightness/foliage quality inspection and verified PostgreSQL treatment matching.
- **Offline CNN Reference Module (`ml/`)**: Modular TensorFlow/Keras MobileNetV2 training, OpenCV preprocessing, held-out evaluation metrics, and inference scripts (`ml/model.py`, `ml/preprocessing.py`, `ml/train.py`, `ml/predict.py`, `ml/class_names.json`) for academic reference and custom PlantVillage training.

## Key Modules

1. **Authentication & RBAC**: Firebase Google Sign-In with cryptographic server-side token verification and Farmer / Administrator roles.
2. **Farmer Dashboard**: Live scan totals, healthy vs. diseased Chart.js analytics, crop breakdown, recent reports, and daily field checklist.
3. **AI Crop Disease Detection**: Drag-and-drop leaf upload, real-time focus/lighting check, curated reference leaf specimens, confidence scoring, low-confidence warnings, and downloadable PDF reports.
4. **Disease Knowledge Library**: Searchable and filterable verified crop disease encyclopedia with symptoms, causes, prevention, and safe IPM treatments.
5. **Smart Farming Advisory**: Clearly distinguishes verified database agronomy protocols from optional AI-generated seasonal suggestions without unsafe pesticide dosage prescriptions.
6. **Weather Dashboard**: Uses `OPENWEATHER_API_KEY` when configured, falls back to Open-Meteo public weather, or displays a clearly labelled Sample Mode when offline, logging weather checks in PostgreSQL.
7. **My Crops**: Register crop varieties, sowing dates, acreage, and health status linked to leaf scan history.
8. **Admin Console**: Platform-wide Chart.js analytics, full CRUD for crops and diseases, user role/status controls, and audit activity logs.

## Running Locally

1. Install Node.js 20+ and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and populate `GEMINI_API_KEY`, PostgreSQL `SQL_*` variables, and optional `OPENWEATHER_API_KEY`.
3. Push the Drizzle schema to PostgreSQL:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts --force
   ```
4. Start the full-stack server on port 3000:
   ```bash
   npm run dev
   ```
