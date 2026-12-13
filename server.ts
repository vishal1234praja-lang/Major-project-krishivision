import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  createCrop,
  createDiseaseWithTreatment,
  createUserCrop,
  deleteCrop,
  deleteDetectionById,
  deleteDiseaseRecord,
  deleteUserCrop,
  findMatchingDisease,
  getAdminOverview,
  getDetectionById,
  getFarmerDashboardStats,
  getPublicStats,
  listCrops,
  listDiseasesWithDetails,
  listRecentWeather,
  listUserCrops,
  listUserDetections,
  saveDetectionRecord,
  saveWeatherRecord,
  updateDiseaseRecord,
  updateUserAdminStatus,
  updateUserCrop,
  updateUserProfile,
} from './src/db/repository.ts';
import {
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  analyzeCropLeafImage,
  generateSeasonalFarmingAdvisory,
} from './src/services/geminiVision.ts';
import { fetchFarmingWeather } from './src/services/weatherService.ts';

const PORT = 3000;
const app = express();
app.set('trust proxy', 1);

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Curated built-in botanical leaf specimens (strict server-side allowlist)
const SAMPLE_SPECIMENS: Record<
  string,
  { relativePath: string; cropHint: string; label: string; mimeType: string }
> = {
  tomato_blight: {
    relativePath: 'src/assets/images/leaf_tomato_blight_1797140712519.jpg',
    cropHint: 'Tomato',
    label: 'Tomato Leaf — Suspected Blight',
    mimeType: 'image/jpeg',
  },
  healthy_tomato: {
    relativePath: 'src/assets/images/leaf_healthy_crop_1797140710257.jpg',
    cropHint: 'Tomato',
    label: 'Tomato Leaf — Healthy Specimen',
    mimeType: 'image/jpeg',
  },
  rice_blast: {
    relativePath: 'src/assets/images/leaf_rice_blast_1797140712101.jpg',
    cropHint: 'Rice',
    label: 'Rice Leaf — Suspected Blast',
    mimeType: 'image/jpeg',
  },
};

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function detectImageTypeFromMagicBytes(
  buf: Buffer,
): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(
        new Error(
          'Unsupported image format. Please upload a JPEG, PNG, or WebP leaf photo.',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

app.use(express.json({ limit: '2mb' }));

// Security headers for uploaded leaf media
app.get('/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
    res.status(400).json({ error: 'Invalid file identifier.' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=86400');
  res.sendFile(resolved);
});

// ========================
// PUBLIC API ROUTES
// ========================
app.get('/api/public/stats', async (_req, res) => {
  try {
    const stats = await getPublicStats();
    res.json(stats);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load stats';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/crops', async (_req, res) => {
  try {
    const items = await listCrops();
    res.json({ crops: items });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load crops';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/diseases', async (req, res) => {
  try {
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : undefined;
    const cropIdRaw = typeof req.query['cropId'] === 'string' ? Number(req.query['cropId']) : undefined;
    const pathogenType =
      typeof req.query['pathogenType'] === 'string' ? req.query['pathogenType'] : undefined;

    const items = await listDiseasesWithDetails({
      search,
      cropId: cropIdRaw && Number.isFinite(cropIdRaw) ? cropIdRaw : undefined,
      pathogenType,
    });
    res.json({ diseases: items });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load disease catalog';
    res.status(500).json({ error: msg });
  }
});

// ========================
// AUTHENTICATED USER ROUTES
// ========================
app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

app.put('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { fullName, phone, location, farmSizeAcres } = req.body ?? {};
    const parsedAcres =
      farmSizeAcres !== undefined && farmSizeAcres !== ''
        ? Number(farmSizeAcres)
        : undefined;

    if (
      parsedAcres !== undefined &&
      (!Number.isFinite(parsedAcres) || parsedAcres < 0 || parsedAcres > 50000)
    ) {
      res.status(400).json({ error: 'Farm size must be a valid positive number.' });
      return;
    }

    const updated = await updateUserProfile(req.dbUser!.id, {
      fullName: typeof fullName === 'string' && fullName.trim() ? fullName.trim().slice(0, 100) : undefined,
      phone: typeof phone === 'string' ? phone.trim().slice(0, 30) : undefined,
      location: typeof location === 'string' ? location.trim().slice(0, 120) : undefined,
      farmSizeAcres: parsedAcres,
    });
    res.json({ user: updated });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Profile update failed';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/dashboard/farmer', requireAuth, async (req: AuthRequest, res) => {
  try {
    const stats = await getFarmerDashboardStats(req.dbUser!.id);
    res.json(stats);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load farmer dashboard';
    res.status(500).json({ error: msg });
  }
});

// Core AI Leaf Disease Detection Endpoint
app.post(
  '/api/detections/analyze',
  requireAuth,
  (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : 'Invalid image upload. Max size 8 MB (JPEG, PNG, WebP).',
        });
        return;
      }
      next();
    });
  },
  async (req: AuthRequest, res) => {
    try {
      const selectedCrop =
        typeof req.body?.cropName === 'string' ? req.body.cropName.trim() : '';
      const sampleKey =
        typeof req.body?.sampleSpecimen === 'string'
          ? req.body.sampleSpecimen.trim()
          : '';
      const userCropIdRaw = req.body?.userCropId ? Number(req.body.userCropId) : null;
      const clientQualityNote =
        typeof req.body?.qualityNote === 'string'
          ? req.body.qualityNote.trim().slice(0, 240)
          : '';

      let imageBuffer: Buffer;
      let verifiedMime: string;
      let savedImageUrl: string;
      let effectiveCropHint = selectedCrop;

      if (req.file) {
        const magic = detectImageTypeFromMagicBytes(req.file.buffer);
        if (!magic) {
          res.status(400).json({
            error:
              'File signature verification failed. Please upload an authentic JPEG, PNG, or WebP photograph.',
          });
          return;
        }
        imageBuffer = req.file.buffer;
        verifiedMime = magic.mime;

        const safeFileName = `leaf_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${magic.ext}`;
        const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
        if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid upload destination.' });
          return;
        }
        fs.writeFileSync(targetPath, imageBuffer);
        savedImageUrl = `/uploads/${safeFileName}`;
      } else if (sampleKey && SAMPLE_SPECIMENS[sampleKey]) {
        const specimen = SAMPLE_SPECIMENS[sampleKey];
        const assetPath = path.resolve(process.cwd(), specimen.relativePath);
        if (!fs.existsSync(assetPath)) {
          res.status(404).json({ error: 'Sample botanical specimen not found.' });
          return;
        }
        imageBuffer = fs.readFileSync(assetPath);
        verifiedMime = specimen.mimeType;
        savedImageUrl = `/${specimen.relativePath}`;
        if (!effectiveCropHint) effectiveCropHint = specimen.cropHint;
      } else {
        res.status(400).json({
          error: 'Please upload a crop leaf photograph or select a reference specimen.',
        });
        return;
      }

      // Run real Gemini Vision plant pathology screening
      const diagnosis = await analyzeCropLeafImage({
        imageBase64: imageBuffer.toString('base64'),
        mimeType: verifiedMime,
        selectedCropHint: effectiveCropHint || undefined,
      });

      if (!diagnosis.isValidLeafImage) {
        res.status(422).json({
          error:
            diagnosis.imageQualityIssue ||
            'The uploaded image does not clearly show a crop leaf. Please photograph a single leaf in crisp natural daylight.',
          qualityRejected: true,
          diagnosis,
        });
        return;
      }

      // Cross-reference with verified PostgreSQL Crop & Disease Knowledge Base
      const allCrops = await listCrops();
      const matchedCrop = allCrops.find(
        (c) => c.name.toLowerCase() === diagnosis.detectedCrop.toLowerCase(),
      );

      const matchedDisease = !diagnosis.isHealthy
        ? await findMatchingDisease(
            diagnosis.detectedCrop,
            diagnosis.predictedDisease,
          )
        : null;

      let verifiedTreatmentText = '';
      let advisorySource = 'AI Vision Screening (General Guidance)';
      let verifiedProtocols: Array<{
        title: string;
        treatmentType: string;
        instructions: string;
        irrigationAdvice: string | null;
        soilHealthTip: string | null;
        safetyNote: string | null;
      }> = [];

      if (diagnosis.isHealthy) {
        verifiedTreatmentText =
          'No disease treatment required. Continue preventive scouting, morning root-zone irrigation, and balanced soil nutrition.';
        advisorySource = 'Verified Agronomy Preventive Protocol + AI Vision';
      } else if (matchedDisease && matchedDisease.treatments.length > 0) {
        verifiedProtocols = matchedDisease.treatments;
        verifiedTreatmentText = matchedDisease.treatments
          .map((t) => `${t.title} (${t.treatmentType}): ${t.instructions}`)
          .join('\n\n');
        advisorySource = 'Verified KrishiVision Agronomy Database + AI Vision';
      } else {
        verifiedTreatmentText = diagnosis.aiSupplementalAdvice;
        advisorySource = 'AI-Generated Advisory (Verify with Local Agronomist)';
      }

      const lowConfidenceWarning =
        diagnosis.confidenceScore < 60
          ? 'Low visual confidence (<60%): capture a sharper close-up leaf photo in natural daylight and consult your local agricultural extension officer before taking action.'
          : '';

      const combinedQualityNote = [clientQualityNote, diagnosis.imageQualityIssue, lowConfidenceWarning]
        .filter(Boolean)
        .join(' | ');

      const saved = await saveDetectionRecord({
        userId: req.dbUser!.id,
        userCropId:
          userCropIdRaw && Number.isFinite(userCropIdRaw) ? userCropIdRaw : null,
        cropId: matchedCrop?.id ?? null,
        diseaseId: matchedDisease?.id ?? null,
        cropName: matchedCrop?.name ?? diagnosis.detectedCrop,
        predictedDisease: diagnosis.isHealthy
          ? 'Healthy Foliage'
          : matchedDisease?.name ?? diagnosis.predictedDisease,
        isHealthy: diagnosis.isHealthy,
        confidenceScore: diagnosis.confidenceScore,
        severity: diagnosis.severity,
        imagePath: savedImageUrl,
        imageQualityNote: combinedQualityNote,
        aiSummary: diagnosis.shortDescription,
        visibleSymptoms: diagnosis.visibleSymptoms,
        recommendedTreatment: verifiedTreatmentText,
        preventionMethods:
          matchedDisease?.preventionMethods ?? diagnosis.preventionMethods,
        advisorySource,
        analysisMode: 'gemini_vision',
      });

      res.status(201).json({
        detection: saved,
        verifiedDisease: matchedDisease,
        verifiedProtocols,
        aiSupplemental: {
          advice: diagnosis.aiSupplementalAdvice,
          irrigationSuggestion: diagnosis.irrigationSuggestion,
          soilHealthTip: diagnosis.soilHealthTip,
          lowConfidence: diagnosis.confidenceScore < 60,
        },
      });
    } catch (error: unknown) {
      console.error('Leaf analysis failed:', error);
      const msg =
        error instanceof Error
          ? error.message
          : 'Failed to analyze leaf image. Please try again.';
      res.status(500).json({ error: msg });
    }
  },
);

app.get('/api/detections', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await listUserDetections(req.dbUser!.id);
    res.json({ detections: items });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load history';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/detections/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid detection ID.' });
      return;
    }
    const record = await getDetectionById(
      id,
      req.dbUser!.id,
      req.dbUser!.role === 'admin',
    );
    if (!record) {
      res.status(404).json({ error: 'Detection report not found.' });
      return;
    }
    const matchedDisease =
      !record.isHealthy
        ? await findMatchingDisease(record.cropName, record.predictedDisease)
        : null;
    res.json({ detection: record, verifiedDisease: matchedDisease });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load report';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/detections/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid detection ID.' });
      return;
    }
    const deleted = await deleteDetectionById(
      id,
      req.dbUser!.id,
      req.dbUser!.role === 'admin',
    );
    if (!deleted) {
      res.status(404).json({ error: 'Detection report not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to delete report';
    res.status(500).json({ error: msg });
  }
});

// Farmer Crop Management (user_crops)
app.get('/api/user-crops', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await listUserCrops(req.dbUser!.id);
    res.json({ crops: items });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load your crops';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/user-crops', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      cropId,
      variety,
      sowingDate,
      fieldSizeAcres,
      fieldLocation,
      healthStatus,
      notes,
    } = req.body ?? {};
    const parsedCropId = Number(cropId);
    const parsedSize = Number(fieldSizeAcres);
    if (
      !Number.isFinite(parsedCropId) ||
      typeof variety !== 'string' ||
      !variety.trim() ||
      typeof sowingDate !== 'string' ||
      !sowingDate.trim() ||
      !Number.isFinite(parsedSize) ||
      parsedSize <= 0
    ) {
      res.status(400).json({
        error: 'Please enter valid crop, variety, sowing date, and field size.',
      });
      return;
    }

    const created = await createUserCrop(req.dbUser!.id, {
      cropId: parsedCropId,
      variety: variety.slice(0, 100),
      sowingDate: sowingDate.slice(0, 20),
      fieldSizeAcres: parsedSize,
      fieldLocation: typeof fieldLocation === 'string' ? fieldLocation.slice(0, 120) : '',
      healthStatus: typeof healthStatus === 'string' ? healthStatus.slice(0, 30) : 'Healthy',
      notes: typeof notes === 'string' ? notes.slice(0, 500) : '',
    });
    res.status(201).json({ crop: created });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to save crop plot';
    res.status(500).json({ error: msg });
  }
});

app.put('/api/user-crops/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid crop plot ID.' });
      return;
    }
    const { variety, sowingDate, fieldSizeAcres, fieldLocation, healthStatus, notes } =
      req.body ?? {};
    const updated = await updateUserCrop(req.dbUser!.id, id, {
      variety: typeof variety === 'string' ? variety.slice(0, 100) : undefined,
      sowingDate: typeof sowingDate === 'string' ? sowingDate.slice(0, 20) : undefined,
      fieldSizeAcres:
        fieldSizeAcres !== undefined ? Number(fieldSizeAcres) : undefined,
      fieldLocation:
        typeof fieldLocation === 'string' ? fieldLocation.slice(0, 120) : undefined,
      healthStatus:
        typeof healthStatus === 'string' ? healthStatus.slice(0, 30) : undefined,
      notes: typeof notes === 'string' ? notes.slice(0, 500) : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Crop record not found.' });
      return;
    }
    res.json({ crop: updated });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to update crop plot';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/user-crops/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid crop plot ID.' });
      return;
    }
    const deleted = await deleteUserCrop(req.dbUser!.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'Crop record not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to delete crop plot';
    res.status(500).json({ error: msg });
  }
});

// Weather & Farming Advisory
app.get('/api/weather', requireAuth, async (req: AuthRequest, res) => {
  try {
    const location =
      typeof req.query['location'] === 'string' && req.query['location'].trim()
        ? req.query['location'].trim()
        : req.dbUser?.location || 'Nashik, Maharashtra';

    const weather = await fetchFarmingWeather(location);
    await saveWeatherRecord({
      userId: req.dbUser!.id,
      location: weather.location,
      temperatureC: weather.temperatureC,
      humidityPct: weather.humidityPct,
      rainProbabilityPct: weather.rainProbabilityPct,
      windSpeedKmh: weather.windSpeedKmh,
      condition: weather.condition,
      farmingAdvisory: weather.farmingAdvisory,
      dataSource: weather.dataSource,
    });
    const history = await listRecentWeather(req.dbUser!.id);
    res.json({ weather, history });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to retrieve weather';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/advisory/generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { cropName, season, location, diseaseContext } = req.body ?? {};
    if (typeof cropName !== 'string' || !cropName.trim()) {
      res.status(400).json({ error: 'Please choose a crop for advisory.' });
      return;
    }
    const result = await generateSeasonalFarmingAdvisory({
      cropName: cropName.trim().slice(0, 60),
      season: typeof season === 'string' && season.trim() ? season.trim().slice(0, 40) : 'Current',
      location:
        typeof location === 'string' && location.trim()
          ? location.trim().slice(0, 80)
          : req.dbUser?.location || 'India',
      diseaseContext:
        typeof diseaseContext === 'string' ? diseaseContext.trim().slice(0, 120) : undefined,
    });
    res.json({ advisory: result });
  } catch (error: unknown) {
    const msg =
      error instanceof Error ? error.message : 'Could not generate seasonal advisory';
    res.status(500).json({ error: msg });
  }
});

// ========================
// ADMIN ROUTES (RBAC)
// ========================
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to load admin overview';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/admin/crops', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { name, scientificName, category, season, soilType, waterRequirement, description } =
      req.body ?? {};
    if (!name || !category || !season) {
      res.status(400).json({ error: 'Crop name, category, and season are required.' });
      return;
    }
    const created = await createCrop(req.dbUser!.id, {
      name,
      scientificName,
      category,
      season,
      soilType,
      waterRequirement,
      description,
    });
    res.status(201).json({ crop: created });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to create crop';
    res.status(500).json({ error: msg });
  }
});

app.delete(
  '/api/admin/crops/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'Invalid crop ID.' });
        return;
      }
      const deleted = await deleteCrop(req.dbUser!.id, id);
      if (!deleted) {
        res.status(404).json({ error: 'Crop not found.' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete crop';
      res.status(500).json({ error: msg });
    }
  },
);

app.post(
  '/api/admin/diseases',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const cropId = Number(body.cropId);
      if (!Number.isFinite(cropId) || !body.name || !body.description || !body.symptoms) {
        res.status(400).json({
          error: 'Crop, disease name, description, and symptoms are required.',
        });
        return;
      }
      const created = await createDiseaseWithTreatment(req.dbUser!.id, {
        cropId,
        name: String(body.name),
        scientificName: String(body.scientificName ?? ''),
        pathogenType: String(body.pathogenType ?? 'Fungal'),
        severityLevel: String(body.severityLevel ?? 'Moderate'),
        description: String(body.description),
        symptoms: String(body.symptoms),
        causes: String(body.causes ?? 'Pathogen spread under conducive humidity.'),
        environmentalConditions: String(
          body.environmentalConditions ?? 'Warm, humid canopy conditions.',
        ),
        preventionMethods: String(
          body.preventionMethods ?? 'Crop rotation and field sanitation.',
        ),
        treatmentTitle: String(body.treatmentTitle ?? 'Integrated Management'),
        treatmentType: String(body.treatmentType ?? 'Cultural & IPM'),
        treatmentInstructions: String(
          body.treatmentInstructions ??
            'Remove heavily infected leaves and consult local agronomy extension.',
        ),
        irrigationAdvice: String(body.irrigationAdvice ?? ''),
        soilHealthTip: String(body.soilHealthTip ?? ''),
      });
      res.status(201).json({ disease: created });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to create disease';
      res.status(500).json({ error: msg });
    }
  },
);

app.put(
  '/api/admin/diseases/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'Invalid disease ID.' });
        return;
      }
      const updated = await updateDiseaseRecord(req.dbUser!.id, id, req.body ?? {});
      if (!updated) {
        res.status(404).json({ error: 'Disease not found.' });
        return;
      }
      res.json({ disease: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update disease';
      res.status(500).json({ error: msg });
    }
  },
);

app.delete(
  '/api/admin/diseases/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'Invalid disease ID.' });
        return;
      }
      const deleted = await deleteDiseaseRecord(req.dbUser!.id, id);
      if (!deleted) {
        res.status(404).json({ error: 'Disease not found.' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete disease';
      res.status(500).json({ error: msg });
    }
  },
);

app.patch(
  '/api/admin/users/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }
      if (id === req.dbUser!.id && req.body?.isActive === false) {
        res.status(400).json({ error: 'You cannot deactivate your own admin account.' });
        return;
      }
      const role =
        req.body?.role === 'admin' || req.body?.role === 'farmer'
          ? req.body.role
          : undefined;
      const isActive =
        typeof req.body?.isActive === 'boolean' ? req.body.isActive : undefined;

      const updated = await updateUserAdminStatus(req.dbUser!.id, id, {
        role,
        isActive,
      });
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      res.json({ user: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update user';
      res.status(500).json({ error: msg });
    }
  },
);

// ========================
// VITE / STATIC SERVING
// ========================
async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KrishiVision server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
